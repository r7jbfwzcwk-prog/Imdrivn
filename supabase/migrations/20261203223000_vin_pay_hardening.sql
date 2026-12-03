-- VIN pay hardening. Do not apply until Joe says to go live.
-- Persists Stripe payment fields already present on vin_check_orders,
-- records Stripe event ids, tracks whether the PPSR prepaid balance was
-- billed, and supports an automatic Stripe refund only when it was not.
-- If the PPSR fee is charged or unclear, the order is marked needs_review
-- and Joe is emailed via private.notify_vin_order_review.

create table if not exists public.stripe_events (
  id text primary key,
  type text,
  received_at timestamptz not null default now()
);

alter table public.stripe_events enable row level security;
revoke all on table public.stripe_events from public, anon, authenticated;
grant all on table public.stripe_events to service_role;

comment on table public.stripe_events is
  'Stripe webhook event ids already received. Used to audit delivery; VIN fulfilment is also idempotent via order status.';

alter table public.vin_check_orders
  add column if not exists ppsr_fee_status text,
  add column if not exists ppsr_search_requested_at timestamptz,
  add column if not exists stripe_refund_id text,
  add column if not exists stripe_refund_idempotency_key text,
  add column if not exists refunded_at timestamptz,
  add column if not exists review_status text,
  add column if not exists review_reason text,
  add column if not exists review_alerted_at timestamptz;

alter table public.vin_check_orders drop constraint if exists vin_check_orders_ppsr_fee_status_check;
alter table public.vin_check_orders
  add constraint vin_check_orders_ppsr_fee_status_check
  check (ppsr_fee_status is null or ppsr_fee_status = any (array[
    'not_charged'::text,
    'charged'::text,
    'unclear'::text
  ]));

alter table public.vin_check_orders drop constraint if exists vin_check_orders_review_status_check;
alter table public.vin_check_orders
  add constraint vin_check_orders_review_status_check
  check (review_status is null or review_status = any (array[
    'needs_review'::text,
    'refunded'::text,
    'cleared'::text
  ]));

alter table public.vin_check_orders drop constraint if exists vin_check_orders_status_check;
alter table public.vin_check_orders
  add constraint vin_check_orders_status_check
  check (status = any (array[
    'pending_payment'::text,
    'paid'::text,
    'searching'::text,
    'complete'::text,
    'failed'::text,
    'expired'::text,
    'outage'::text,
    'refunded'::text,
    'needs_review'::text
  ]));

comment on column public.vin_check_orders.ppsr_fee_status is
  'Whether IM DRIVN PPSR prepaid balance was billed. not_charged: SearchBySerialNumber was never accepted. charged: a SearchNumber or SearchExecutedDateTime was present. unclear: a request may have been processed. Unclear is treated as charged for refunds.';

comment on column public.vin_check_orders.ppsr_search_requested_at is
  'When SearchBySerialNumber was actually sent to the relay. Null means the request was never sent.';

comment on column public.vin_check_orders.stripe_refund_idempotency_key is
  'Stripe Idempotency-Key for a refund of this order, set before the refund call. Format vin-order-refund:{order_id}.';

comment on column public.vin_check_orders.review_status is
  'needs_review: do not auto-refund (PPSR fee charged or unclear, or a refund could not be issued). refunded: a Stripe refund was recorded. cleared: handled manually.';

create index if not exists vin_check_orders_review_status_idx
  on public.vin_check_orders (review_status, updated_at desc)
  where review_status = 'needs_review';

create or replace function private.notify_vin_order_review(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = private, public
as $$
declare
  o public.vin_check_orders%rowtype;
  v_admin text := private.email_cfg('admin_email', 'ohhey@imdrivn.com.au');
  v_site text := private.email_cfg('site_url', 'https://imdrivn.com.au');
  v_locked uuid;
  v_req bigint;
  v_html text;
  v_text text;
  v_fee text;
  v_amount text;
begin
  if p_order_id is null then
    raise exception 'order id required';
  end if;

  update public.vin_check_orders
     set review_alerted_at = now(),
         updated_at = now()
   where id = p_order_id
     and review_alerted_at is null
  returning id into v_locked;

  select * into o from public.vin_check_orders where id = p_order_id;
  if not found then
    raise exception 'order not found';
  end if;
  if v_locked is null then
    return jsonb_build_object('ok', true, 'duplicate', true, 'id', o.id);
  end if;

  insert into public.admin_actions (actor_id, action, target_table, target_id, reason)
  values (
    null,
    'vin_needs_review',
    'vin_check_orders',
    o.id,
    left(coalesce(o.review_reason, o.error, 'VIN search needs manual review'), 500)
  );

  v_fee := coalesce(o.ppsr_fee_status, 'unclear');
  v_amount := case
    when o.amount_cents is null then 'Not recorded'
    else '$' || to_char(o.amount_cents / 100.0, 'FM999990.00') || ' ' || upper(coalesce(o.currency, 'aud'))
  end;

  v_html := '<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">'
    || '<h2 style="margin:0 0 8px">VIN search needs review</h2>'
    || '<p>A paid VIN check could not be completed automatically. The PPSR prepaid balance may have been billed, or it is unclear, so no Stripe refund was issued. Look up this order before refunding or retrying.</p>'
    || '<table cellpadding="4" style="border-collapse:collapse">'
    || private.html_row('Order id', o.id::text)
    || private.html_row('Order status', o.status)
    || private.html_row('PPSR fee', v_fee)
    || private.html_row('Review', coalesce(o.review_status, 'needs_review'))
    || private.html_row('Amount', v_amount)
    || private.html_row('Search number', nullif(btrim(coalesce(o.search_number, '')), ''))
    || private.html_row('Stripe payment', o.stripe_payment_intent_id)
    || private.html_row('Checkout session', o.stripe_checkout_session_id)
    || private.html_row('Error', o.error)
    || private.html_row('Reason', o.review_reason)
    || private.html_row('Listing', case when o.listing_id is null then null else v_site || '/#/car/' || o.listing_id::text end)
    || '</table>'
    || '<p style="margin:16px 0 0">Look up this row in public.vin_check_orders by the order id above.</p>'
    || private.email_brand_footer('light')
    || '</div>';

  v_text := 'VIN search needs review' || E'\n\n'
    || 'A paid VIN check could not be completed automatically. No Stripe refund was issued because the PPSR prepaid balance may have been billed, or it is unclear.' || E'\n\n'
    || 'Order id: ' || o.id::text || E'\n'
    || 'Order status: ' || coalesce(o.status, '') || E'\n'
    || 'PPSR fee: ' || v_fee || E'\n'
    || 'Amount: ' || v_amount || E'\n'
    || 'Search number: ' || coalesce(o.search_number, 'Not stated') || E'\n'
    || 'Stripe payment: ' || coalesce(o.stripe_payment_intent_id, 'Not recorded') || E'\n'
    || 'Error: ' || coalesce(o.error, 'Not stated') || E'\n'
    || 'Reason: ' || coalesce(o.review_reason, 'Not stated') || E'\n\n'
    || 'Drive safe,' || E'\n' || 'IM DRIVN' || E'\n\n'
    || private.email_brand_footer_text();

  v_req := private.send_email(
    v_admin,
    'VIN search needs review: ' || o.id::text,
    v_html,
    v_text
  );

  return jsonb_build_object('ok', true, 'id', o.id, 'email_request', v_req, 'admin', v_admin);
exception when others then
  raise warning 'notify_vin_order_review failed: %', sqlerrm;
  return jsonb_build_object('ok', false, 'error', sqlerrm);
end;
$$;

revoke all on function private.notify_vin_order_review(uuid) from public, anon, authenticated;
grant execute on function private.notify_vin_order_review(uuid) to service_role;

create or replace function public.notify_vin_order_review(p_order_id uuid)
returns jsonb
language sql
security definer
set search_path = private, public
as $$
  select private.notify_vin_order_review(p_order_id);
$$;

revoke all on function public.notify_vin_order_review(uuid) from public, anon, authenticated;
grant execute on function public.notify_vin_order_review(uuid) to service_role;
