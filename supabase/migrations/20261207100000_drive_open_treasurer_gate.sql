-- Migration: only the Treasurer or Branch Chair may OPEN the membership drive.
--
-- The settings API (PUT /api/admin/settings) already rejects a closed→open
-- transition from other roles, but it writes with the service_role key, and
-- privileged admins could bypass the API by writing directly with a Supabase
-- client (the membership_config RLS policy allows any privileged admin).
-- This trigger closes that hole for direct JWT writes while exempting
-- service_role (the vetted API path).
--
-- Deliberately a trigger, not an RLS WITH CHECK: RLS sees only the new row,
-- so a policy would also block unrelated settings saves (fees, payee) by
-- non-treasurers while the drive is open. The trigger blocks exactly one
-- transition: is_drive_open false → true.
--
-- Closing the drive (true → false) and all other settings edits are
-- unaffected, for every privileged admin.
--
-- NOTE: apply this in the Supabase SQL editor when the md-2.0 branch ships.
-- Before it is applied, also assign a real user the 'treasurer' role
-- (Admin → Team access) — currently only a 'chair' exists, who is also
-- allowed, so opening remains possible either way.

create or replace function public.is_treasurer_or_chair_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.admins
    where id = (select auth.uid())
      and lower(coalesce(role, 'admin')) in ('treasurer', 'chair')
  );
$$;
revoke all on function public.is_treasurer_or_chair_admin() from public, anon;
grant execute on function public.is_treasurer_or_chair_admin() to authenticated;

create or replace function public.guard_drive_open() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- service_role (the /api/* routes) already passed the API role check.
  if (select auth.role()) = 'service_role' then
    return new;
  end if;

  if old.is_drive_open = false and new.is_drive_open = true
     and not public.is_treasurer_or_chair_admin() then
    raise exception 'Only the Treasurer or Branch Chair can open the membership drive.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;
revoke all on function public.guard_drive_open() from public, anon, authenticated;

drop trigger if exists membership_config_guard_drive_open on public.membership_config;
create trigger membership_config_guard_drive_open
  before update of is_drive_open on public.membership_config
  for each row execute function public.guard_drive_open();
