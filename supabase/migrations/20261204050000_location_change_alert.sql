-- BB-47 location-change alert. Do not apply until Joe approves this package.
--
-- Joe: members can change their location, but more than 2 location changes
-- inside a rolling 6 months must alert the IM DRIVN Admin bot. Flag only. The
-- member is never blocked and never shown anything.
--
-- What "location" is: the member's own saved suburb, state and postcode in
-- private.member_locations (written only by set_my_location / clear_my_location,
-- from Edit my details, the join step and sign-up). It is NOT
-- public.profile_private.state (a form pre-fill that finance, list a car and
-- valuation write) and it is NOT a listing's suburb.
--
-- Rules:
--   * A change is a saved suburb, state or postcode that differs from the one
--     before. Saving the same place again, or a lat/lng-only difference, logs
--     nothing. The very first time a member sets a location is not a change.
--   * Clear then set a different place counts as one change (clear itself is
--     logged as a "clear" row and not counted), so clear-then-set cannot be
--     used to dodge the count. Clear then set the same place counts nothing.
--   * Threshold: 3 or more counted changes with changed_at later than
--     now() minus 6 months, checked every time a change is logged.
--   * At the threshold one open row is written to public.admin_actions
--     (action location_changes_review, status open). While it is open, further
--     changes refresh its payload instead of adding rows. Once the Admin bot
--     marks it resolved or dismissed, the next change (if the member is still
--     at 3 or more in the window) raises a new open flag.
--   * Nothing here can fail a member's save: the logging and flagging step
--     catches its own errors and only raises a warning.
--
-- Safe to run more than once. Run BEFORE any frontend change (there is none).

create schema if not exists private;

-- 1. admin_actions: add the open/resolved state and a JSON payload ------------
-- Existing rows keep status and payload null. Existing inserts name their
-- columns, so they are unaffected.
alter table public.admin_actions add column if not exists status text;
alter table public.admin_actions add column if not exists payload jsonb;
alter table public.admin_actions add column if not exists resolved_at timestamptz;

alter table public.admin_actions drop constraint if exists admin_actions_status_check;
alter table public.admin_actions
  add constraint admin_actions_status_check
  check (status is null or status in ('open', 'resolved', 'dismissed'));

comment on column public.admin_actions.status is
  'Flag state for rows the Admin bot should act on: open, resolved or dismissed. Null for ordinary audit rows.';
comment on column public.admin_actions.payload is
  'Structured detail for a flag row. For location_changes_review: member_id, username, change_count, window_months, threshold, window_start, latest_change_at, last_changes.';
comment on column public.admin_actions.resolved_at is
  'When an open flag was resolved or dismissed. Set it together with status.';

-- One open location flag per member, enforced by the database.
create unique index if not exists admin_actions_location_review_open_uidx
  on public.admin_actions (target_id)
  where action = 'location_changes_review' and status = 'open';

create index if not exists admin_actions_open_flags_idx
  on public.admin_actions (created_at desc)
  where status = 'open';

-- 2. The log ---------------------------------------------------------------
-- Readable by admins only (same pattern as admin_actions). Members have no
-- grant on insert, update or delete, and the select policy is admin-only, so a
-- member sees no rows, not even their own. The triggers below write it as the
-- table owner.
create table if not exists public.member_location_changes (
  id         bigint generated always as identity primary key,
  member_id  uuid not null references auth.users (id) on delete cascade,
  kind       text not null default 'change',
  old_value  jsonb,
  new_value  jsonb,
  changed_at timestamptz not null default now(),
  constraint member_location_changes_kind_check check (kind in ('change', 'clear'))
);

comment on table public.member_location_changes is
  'Log of member location changes (private.member_locations). kind change counts toward the 6 month alert; kind clear only remembers what was cleared. Admin and service role only. Never exposed to members.';

create index if not exists member_location_changes_member_idx
  on public.member_location_changes (member_id, changed_at desc);

alter table public.member_location_changes enable row level security;
revoke all on table public.member_location_changes from public, anon, authenticated;
grant select on table public.member_location_changes to authenticated;
grant all on table public.member_location_changes to service_role;

drop policy if exists member_location_changes_admin_read on public.member_location_changes;
create policy member_location_changes_admin_read
  on public.member_location_changes
  for select
  to authenticated
  using (public.is_admin());

-- 3. Threshold check and flag -------------------------------------------------
-- p_now is only there so the logic can be tested with a fixed clock.
create or replace function private.location_changes_evaluate(
  p_member uuid,
  p_now timestamptz default now()
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_threshold constant int := 3;
  c_window    constant interval := interval '6 months';
  v_count     int;
  v_first     timestamptz;
  v_latest    timestamptz;
  v_last      jsonb;
  v_user      text;
  v_payload   jsonb;
  v_reason    text;
  v_latest_row public.member_location_changes%rowtype;
  v_label_old text;
  v_label_new text;
begin
  select count(*), min(changed_at), max(changed_at)
    into v_count, v_first, v_latest
    from public.member_location_changes
   where member_id = p_member
     and kind = 'change'
     and changed_at > p_now - c_window
     and changed_at <= p_now;

  if v_count < c_threshold then
    return;
  end if;

  select coalesce(jsonb_agg(x.j order by x.changed_at desc), '[]'::jsonb)
    into v_last
    from (
      select changed_at,
             jsonb_build_object('changed_at', changed_at, 'from', old_value, 'to', new_value) as j
        from public.member_location_changes
       where member_id = p_member
         and kind = 'change'
         and changed_at > p_now - c_window
         and changed_at <= p_now
       order by changed_at desc
       limit 5
    ) x;

  select * into v_latest_row
    from public.member_location_changes
   where member_id = p_member and kind = 'change' and changed_at <= p_now
   order by changed_at desc, id desc
   limit 1;

  select p.username into v_user from public.profiles p where p.id = p_member;

  v_payload := jsonb_build_object(
    'member_id', p_member,
    'username', v_user,
    'change_count', v_count,
    'window_months', 6,
    'threshold', c_threshold,
    'window_start', p_now - c_window,
    'first_change_in_window_at', v_first,
    'latest_change_at', v_latest,
    'last_changes', v_last
  );

  v_label_old := nullif(btrim(concat_ws(' ', v_latest_row.old_value ->> 'suburb', v_latest_row.old_value ->> 'state', v_latest_row.old_value ->> 'postcode')), '');
  v_label_new := nullif(btrim(concat_ws(' ', v_latest_row.new_value ->> 'suburb', v_latest_row.new_value ->> 'state', v_latest_row.new_value ->> 'postcode')), '');
  v_reason := left(
    'Member ' || coalesce('@' || v_user, p_member::text)
    || ' changed their saved location ' || v_count::text
    || ' times in the last 6 months. Latest: '
    || coalesce(v_label_old, 'not set') || ' to ' || coalesce(v_label_new, 'not set') || '.',
    500);

  -- One open flag per member. The partial unique index makes a second open
  -- row impossible, even for two saves at the same moment.
  insert into public.admin_actions (actor_id, action, target_table, target_id, reason, status, payload)
  values (null, 'location_changes_review', 'profiles', p_member, v_reason, 'open', v_payload)
  on conflict (target_id) where action = 'location_changes_review' and status = 'open'
  do update set reason = excluded.reason, payload = excluded.payload;
end;
$$;

revoke all on function private.location_changes_evaluate(uuid, timestamptz) from public, anon, authenticated;

-- 4. Trigger on private.member_locations -------------------------------------
-- member_locations is the member-editable location: suburb, state, postcode.
-- Every writer goes through it (set_my_location, clear_my_location).
create or replace function private.member_locations_log_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_prev public.member_location_changes%rowtype;
begin
  begin
    if tg_op = 'UPDATE' then
      -- Same place saved again (or only lat/lng moved): nothing to log.
      if lower(btrim(new.suburb)) = lower(btrim(old.suburb))
         and upper(btrim(new.state)) = upper(btrim(old.state))
         and btrim(new.postcode) = btrim(old.postcode) then
        return new;
      end if;
      v_old := jsonb_build_object('suburb', old.suburb, 'state', old.state, 'postcode', old.postcode);
      v_new := jsonb_build_object('suburb', new.suburb, 'state', new.state, 'postcode', new.postcode);
      insert into public.member_location_changes (member_id, kind, old_value, new_value)
      values (new.user_id, 'change', v_old, v_new);
      perform private.location_changes_evaluate(new.user_id);
      return new;

    elsif tg_op = 'DELETE' then
      -- The member's account is being deleted: the log cascades away with it.
      if not exists (select 1 from auth.users u where u.id = old.user_id) then
        return old;
      end if;
      insert into public.member_location_changes (member_id, kind, old_value, new_value)
      values (old.user_id, 'clear',
              jsonb_build_object('suburb', old.suburb, 'state', old.state, 'postcode', old.postcode),
              null);
      return old;

    elsif tg_op = 'INSERT' then
      -- First ever save is not a change. A save after a clear is a change only
      -- when it is a different place from the one that was cleared.
      select * into v_prev
        from public.member_location_changes
       where member_id = new.user_id
       order by changed_at desc, id desc
       limit 1;
      if found and v_prev.kind = 'clear' and v_prev.old_value is not null
         and not (
           lower(btrim(v_prev.old_value ->> 'suburb')) = lower(btrim(new.suburb))
           and upper(btrim(v_prev.old_value ->> 'state')) = upper(btrim(new.state))
           and btrim(v_prev.old_value ->> 'postcode') = btrim(new.postcode)
         ) then
        insert into public.member_location_changes (member_id, kind, old_value, new_value)
        values (new.user_id, 'change', v_prev.old_value,
                jsonb_build_object('suburb', new.suburb, 'state', new.state, 'postcode', new.postcode));
        perform private.location_changes_evaluate(new.user_id);
      end if;
      return new;
    end if;
  exception when others then
    -- Never block the member's save because the alert step failed.
    raise warning 'location change log failed for %: %', coalesce(new.user_id, old.user_id), sqlerrm;
  end;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function private.member_locations_log_change() from public, anon, authenticated;

drop trigger if exists member_locations_log_change on private.member_locations;
create trigger member_locations_log_change
  after insert or update or delete on private.member_locations
  for each row
  execute function private.member_locations_log_change();
