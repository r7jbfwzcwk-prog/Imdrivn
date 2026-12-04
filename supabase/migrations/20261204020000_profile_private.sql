-- BB-42 profile-private. Do not apply until Joe approves this package.
-- Replaces 20261203220000_profiles_full_name_and_state.sql (never run).
--
-- A member's real name and state are private. They are NOT columns on
-- public.profiles (that table is readable by anyone through profiles_read
-- USING (true)). They live in public.profile_private, one row per member,
-- and only the member can read or write their own row. Only the username
-- is public. The site uses this row only to pre-fill the member's own
-- forms (finance, list a car, wholesale valuation, contact, partner).
--
-- Run this BEFORE the frontend ships. Safe to run more than once.

create table if not exists public.profile_private (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  full_name  text,
  state      text,
  updated_at timestamptz not null default now(),
  constraint profile_private_full_name_len
    check (full_name is null or char_length(full_name) between 2 and 120),
  constraint profile_private_state_au
    check (state is null or state in ('QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'NT', 'ACT'))
);

comment on table public.profile_private is
  'Private member details (real name, Australian state). Owner-only by RLS. Never shown to other members; used only to pre-fill the member''s own forms. Only profiles.username is public.';
comment on column public.profile_private.full_name is
  'Member''s real name. Private. Trimmed, inner spaces collapsed, 2 to 120 characters.';
comment on column public.profile_private.state is
  'Australian state or territory code: QLD, NSW, VIC, SA, WA, TAS, NT or ACT. Private.';

-- Tidy values before the check constraints run: trim, collapse spaces,
-- blank to null, state to upper case, stamp updated_at. user_id can never
-- be changed after insert.
create or replace function public.profile_private_tidy()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.full_name is not null then
    new.full_name := pg_catalog.regexp_replace(pg_catalog.btrim(new.full_name), '\s+', ' ', 'g');
    if new.full_name = '' then
      new.full_name := null;
    end if;
  end if;
  if new.state is not null then
    new.state := pg_catalog.upper(pg_catalog.btrim(new.state));
    if new.state = '' then
      new.state := null;
    end if;
  end if;
  if tg_op = 'UPDATE' and new.user_id is distinct from old.user_id then
    raise exception 'user_id cannot be changed' using errcode = '42501';
  end if;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
revoke all on function public.profile_private_tidy() from public, anon, authenticated;

drop trigger if exists profile_private_tidy on public.profile_private;
create trigger profile_private_tidy
  before insert or update on public.profile_private
  for each row
  execute function public.profile_private_tidy();

-- Row level security: owner only. No anon access. No delete.
alter table public.profile_private enable row level security;
alter table public.profile_private force row level security;

-- The project's default privileges grant ALL on new public tables to anon
-- and authenticated. Take everything back, then give authenticated only
-- SELECT, INSERT, UPDATE. RLS below limits those to the member's own row.
revoke all on table public.profile_private from public, anon, authenticated;
grant select, insert, update on table public.profile_private to authenticated;

drop policy if exists profile_private_select_own on public.profile_private;
create policy profile_private_select_own
  on public.profile_private
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists profile_private_insert_own on public.profile_private;
create policy profile_private_insert_own
  on public.profile_private
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists profile_private_update_own on public.profile_private;
create policy profile_private_update_own
  on public.profile_private
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Backstop in case the replaced 20261203220000 migration was ever run by
-- mistake: move any values into the private table, then remove the public
-- columns and their trigger. On the live project today these columns do
-- not exist (checked 4 Dec 2026), so this block does nothing.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'full_name'
  ) and exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'state'
  ) then
    execute $copy$
      insert into public.profile_private (user_id, full_name, state)
      select p.id,
             case when char_length(btrim(p.full_name)) between 2 and 120 then btrim(p.full_name) end,
             case when upper(btrim(p.state)) in ('QLD','NSW','VIC','SA','WA','TAS','NT','ACT') then upper(btrim(p.state)) end
      from public.profiles p
      join auth.users u on u.id = p.id
      where coalesce(btrim(p.full_name), '') <> '' or coalesce(btrim(p.state), '') <> ''
      on conflict (user_id) do nothing
    $copy$;
  end if;
end;
$$;
drop trigger if exists profiles_protect_profile_details on public.profiles;
drop function if exists public.protect_profile_details();
alter table public.profiles drop constraint if exists profiles_state_au;
alter table public.profiles drop column if exists full_name;
alter table public.profiles drop column if exists state;
