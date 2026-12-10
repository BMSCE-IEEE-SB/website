-- Migration: close the DELETE+INSERT bypass of profile immutability.
--
-- The invariant "once saved, a profile only changes via an admin-approved
-- correction" was enforced by triggers on UPDATE (block_member_profile_self_edit,
-- 20261207090000) and INSERT (guard_profile_insert, 20261207110000) — but not
-- on DELETE. A member with no orders yet (the orders.user_id FK only blocks
-- deletes for users who already have orders) could delete their own profile
-- row and insert a fresh one with arbitrary program/USN/phone/IEEE ID,
-- skipping the correction workflow entirely — including picking UG pricing
-- as a PG student. The pre-existing "members manage own profile" FOR ALL
-- policy (schema.sql:279) permits this whenever the DELETE privilege exists.
--
-- Fixes, defense in depth:
--   1. BEFORE DELETE trigger blocking member-initiated deletes
--      (service_role and privileged admins exempt).
--   2. Replace the FOR ALL policy with per-command policies:
--      SELECT own, INSERT own (first fill; guarded by trigger), UPDATE own
--      (edits still blocked by the UPDATE trigger). No DELETE policy.
--   3. Explicitly revoke DELETE from authenticated (belt: the remediation
--      migration never granted it, but make the intent durable) and confirm
--      the remaining grants.
--
-- Admin lanes are untouched: "admins read profiles" / "admins update
-- profiles" (20261019160000) keep working; service_role bypasses RLS and is
-- exempt from both triggers.
--
-- FILE ONLY — apply in Supabase after 20261207090000, 20261207100000 and
-- 20261207110000, together with the rest of the md-2.0 batch.

-- ---------------------------------------------------------------------------
-- 1. DELETE guard
-- ---------------------------------------------------------------------------

create or replace function public.block_member_profile_delete() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- service_role (API routes / admin tooling) and privileged admins are allowed.
  if (select auth.role()) = 'service_role' then
    return old;
  end if;
  if public.is_privileged_admin() then
    return old;
  end if;

  raise exception 'Your profile cannot be deleted. Contact the branch team if you need it removed.'
    using errcode = '42501';
end;
$$;

revoke all on function public.block_member_profile_delete() from public, anon, authenticated;

drop trigger if exists profiles_block_delete on public.profiles;
create trigger profiles_block_delete
  before delete on public.profiles
  for each row execute function public.block_member_profile_delete();

-- ---------------------------------------------------------------------------
-- 2. Per-command member policies (replaces the FOR ALL policy)
-- ---------------------------------------------------------------------------

drop policy if exists "members manage own profile" on public.profiles;

drop policy if exists "members read own profile" on public.profiles;
create policy "members read own profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "members insert own profile" on public.profiles;
create policy "members insert own profile" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists "members update own profile" on public.profiles;
create policy "members update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- No DELETE policy for members: combined with the trigger above and the
-- missing DELETE privilege below, self-deletion is impossible via PostgREST.

-- ---------------------------------------------------------------------------
-- 3. Privileges: confirm the intended set, revoke DELETE explicitly
-- ---------------------------------------------------------------------------

revoke delete on public.profiles from authenticated;
grant select, insert, update on public.profiles to authenticated;
