-- BB-21: members tick "I agree to the VIN check terms" on the VIN confirm screen.
-- Do not apply until Joe's package push.
-- Apply order at push time: this migration, then the site, then create-checkout and ppsr-vin-search.
--
-- Permanent record of each agreement. Written only by the Edge Functions (service role) when an
-- order is created, so a member cannot forge or edit a row. Only admins can read it.

create table if not exists public.vin_terms_acceptances (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique references public.vin_check_orders(id) on delete set null,
  user_id uuid not null,
  email text not null,
  vin text not null,
  listing_id uuid,
  terms_version text not null,
  terms_sha256 text not null check (terms_sha256 ~ '^[0-9a-f]{64}$'),
  checkbox_text text not null,
  source text not null check (source in ('checkout', 'admin_free')),
  ip text,
  user_agent text,
  accepted_at timestamptz not null default now()
);

comment on table public.vin_terms_acceptances is
  'Permanent record that a member ticked the VIN check terms before an order was created. Service role writes, admins read.';
comment on column public.vin_terms_acceptances.terms_sha256 is
  'SHA-256 (hex) of checkbox_text + two newlines + the PPSR VIN check terms text in supabase/functions/_shared/vin-terms.ts for terms_version.';

create index if not exists vin_terms_acceptances_user_idx on public.vin_terms_acceptances (user_id, accepted_at desc);
create index if not exists vin_terms_acceptances_vin_idx on public.vin_terms_acceptances (vin);

alter table public.vin_terms_acceptances enable row level security;

revoke all on public.vin_terms_acceptances from public, anon, authenticated;
grant select on public.vin_terms_acceptances to authenticated;

drop policy if exists vin_terms_acceptances_select_admin on public.vin_terms_acceptances;
create policy vin_terms_acceptances_select_admin
  on public.vin_terms_acceptances
  for select
  to authenticated
  using (public.is_admin());

-- No insert, update or delete policy for members: the service role (which bypasses RLS) is the only writer.
-- Rows are kept as written: block edits for everyone, including the service role.
create or replace function public.protect_vin_terms_acceptance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'vin_terms_acceptances rows cannot be changed';
end;
$$;

drop trigger if exists vin_terms_acceptances_no_update on public.vin_terms_acceptances;
create trigger vin_terms_acceptances_no_update
  before update on public.vin_terms_acceptances
  for each row
  execute function public.protect_vin_terms_acceptance();

-- Quick look on the order row itself (the table above is the full record).
alter table public.vin_check_orders
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_version text;

comment on column public.vin_check_orders.terms_accepted_at is
  'When the member ticked the VIN check terms for this order. Full record in vin_terms_acceptances.';
