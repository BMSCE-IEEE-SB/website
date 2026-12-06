-- Event coordinators (club leaders) get the Events tab only.
-- 1. Keep them out of membership / IEEEXtreme data they could otherwise read directly with their own login.
-- 2. Remove their direct insert/delete on events (the API already blocks it).
-- 3. Public bucket for event posters (the existing public-assets bucket is private: it holds payment proofs).

create or replace function public.is_staff_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins
    where id = (select auth.uid())
      and lower(coalesce(role, 'admin')) <> 'event-coordinator'
  );
$$;
revoke all on function public.is_staff_admin() from public, anon;
grant execute on function public.is_staff_admin() to authenticated;

drop policy if exists "admins read orders" on public.orders;
create policy "admins read orders" on public.orders for select to authenticated using (public.is_staff_admin());

drop policy if exists "admins read order items" on public.order_items;
create policy "admins read order items" on public.order_items for select to authenticated using (public.is_staff_admin());

drop policy if exists "admins read whitelist" on public.admin_whitelist;
create policy "admins read whitelist" on public.admin_whitelist for select to authenticated using (public.is_staff_admin());

drop policy if exists "admins read all proofs" on storage.objects;
create policy "admins read all proofs" on storage.objects for select to authenticated
  using (bucket_id = 'public-assets' and public.is_staff_admin());

drop policy if exists "admins read all xtreme teams" on public.xtreme_teams;
create policy "admins read all xtreme teams" on public.xtreme_teams for select to authenticated using (public.is_staff_admin());

drop policy if exists "admins read all xtreme members" on public.xtreme_members;
create policy "admins read all xtreme members" on public.xtreme_members for select to authenticated using (public.is_staff_admin());

drop policy if exists "admins read all known members" on public.ieee_member_2026;
create policy "admins read all known members" on public.ieee_member_2026 for select to authenticated using (public.is_staff_admin());

drop policy if exists "admins manage xtreme proctors" on public.xtreme_proctors;
create policy "admins manage xtreme proctors" on public.xtreme_proctors for all to authenticated using (public.is_staff_admin());

drop policy if exists "admins manage xtreme teams" on public.xtreme_teams;
create policy "admins manage xtreme teams" on public.xtreme_teams for all to authenticated using (public.is_staff_admin());

drop policy if exists "admins manage xtreme members" on public.xtreme_members;
create policy "admins manage xtreme members" on public.xtreme_members for all to authenticated using (public.is_staff_admin());

drop policy if exists "coordinators insert own events" on public.events;
drop policy if exists "coordinators delete own events" on public.events;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-posters', 'event-posters', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];
