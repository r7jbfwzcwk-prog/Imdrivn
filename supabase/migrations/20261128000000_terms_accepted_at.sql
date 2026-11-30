-- Do not apply until Joe's package push.
-- Records when a member agreed to the IM DRIVN Terms and Conditions,
-- including the PPSR VIN check terms, and the Privacy Policy.
-- Existing members stay null and will see the in-app agreement modal
-- after this migration and the site package are live.

alter table public.profiles
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_version text;

comment on column public.profiles.terms_accepted_at is
  'When the member agreed to the IM DRIVN Terms and Conditions, including the PPSR VIN check terms, at sign-up or in the agreement modal.';
comment on column public.profiles.terms_version is
  'Version of the terms agreed to, e.g. 2026-11-27.';

-- profiles_update_own already lets a signed-in member update their own
-- row (auth.uid() = id, with check). These columns are on that row, so
-- a member can set them. Once set, do not allow them to be cleared or
-- changed from the client.

create or replace function public.protect_terms_accepted()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if old.terms_accepted_at is not null
       and new.terms_accepted_at is distinct from old.terms_accepted_at then
      new.terms_accepted_at := old.terms_accepted_at;
    end if;
    if old.terms_version is not null
       and new.terms_version is distinct from old.terms_version then
      new.terms_version := old.terms_version;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_terms_accepted on public.profiles;
create trigger profiles_protect_terms_accepted
  before update on public.profiles
  for each row
  execute function public.protect_terms_accepted();
