-- Migration: IEEE Week event metadata, event registrations, and event-coordinator RLS

-- 1. Extend public.events with IEEE Week & coordinator fields
alter table public.events
  add column if not exists coordinators text[] not null default '{}',
  add column if not exists registration_cost numeric not null default 0,
  add column if not exists upi_id text,
  add column if not exists team_size_min int not null default 1,
  add column if not exists team_size_max int not null default 4,
  add column if not exists is_ieee_week boolean not null default false;

alter table public.events
  drop constraint if exists events_registration_cost_check,
  add constraint events_registration_cost_check check (registration_cost >= 0),
  drop constraint if exists events_team_size_min_check,
  add constraint events_team_size_min_check check (team_size_min >= 1),
  drop constraint if exists events_team_size_max_check,
  add constraint events_team_size_max_check check (team_size_max >= team_size_min);

create or replace function public.normalize_event_coordinators() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.coordinators := coalesce(
    (
      select array_agg(distinct clean)
      from (
        select nullif(lower(btrim(c)), '') as clean
        from unnest(coalesce(new.coordinators, '{}'::text[])) as c
      ) s
      where clean is not null
    ),
    '{}'::text[]
  );
  return new;
end;
$$;

drop trigger if exists trg_normalize_event_coordinators on public.events;
create trigger trg_normalize_event_coordinators
  before insert or update on public.events
  for each row
  execute function public.normalize_event_coordinators();

-- 2. Create public.event_registrations table
create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.events(id) on delete cascade,
  event_title text not null,
  registration_reference text unique not null,
  full_name text not null,
  email text not null,
  usn text not null,
  phone text not null,
  team_size int not null default 1 check (team_size >= 1),
  team_members jsonb not null default '[]'::jsonb,
  amount_paid numeric not null default 0 check (amount_paid >= 0),
  payment_screenshot_path text,
  created_at timestamptz not null default now()
);

-- 3. Indexes
create index if not exists idx_event_registrations_event_created
  on public.event_registrations (event_id, created_at desc);

create index if not exists idx_events_coordinators_gin
  on public.events using gin (coordinators);

-- 4. Update is_privileged_admin() to exclude both 'sac' and 'event-coordinator'
create or replace function public.is_privileged_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins
    where id = (select auth.uid())
      and lower(coalesce(role, 'admin')) not in ('sac', 'event-coordinator')
  );
$$;
revoke all on function public.is_privileged_admin() from public, anon;
grant execute on function public.is_privileged_admin() to authenticated, service_role;

-- 5. Update public.events grants & RLS policies (preserving "events are public" SELECT policy)
grant insert, update, delete on public.events to authenticated;

drop policy if exists "admins manage events" on public.events;
create policy "admins manage events" on public.events
  for all to authenticated
  using (is_privileged_admin())
  with check (is_privileged_admin());

drop policy if exists "coordinators insert own events" on public.events;
create policy "coordinators insert own events" on public.events
  for insert to authenticated
  with check (
    is_admin()
    and nullif(lower(coalesce(auth.jwt() ->> 'email', '')), '') = any(coordinators)
  );

drop policy if exists "coordinators update own events" on public.events;
create policy "coordinators update own events" on public.events
  for update to authenticated
  using (
    is_admin()
    and nullif(lower(coalesce(auth.jwt() ->> 'email', '')), '') = any(coordinators)
  )
  with check (
    is_admin()
    and nullif(lower(coalesce(auth.jwt() ->> 'email', '')), '') = any(coordinators)
  );

drop policy if exists "coordinators delete own events" on public.events;
create policy "coordinators delete own events" on public.events
  for delete to authenticated
  using (
    is_admin()
    and nullif(lower(coalesce(auth.jwt() ->> 'email', '')), '') = any(coordinators)
  );

-- 6. Enable RLS and configure grants/policies on public.event_registrations
alter table public.event_registrations enable row level security;

revoke all on public.event_registrations from public, anon, authenticated;
grant all on public.event_registrations to service_role;
grant select on public.event_registrations to authenticated;

drop policy if exists "privileged admins read all event registrations" on public.event_registrations;
create policy "privileged admins read all event registrations" on public.event_registrations
  for select to authenticated
  using (is_privileged_admin());

drop policy if exists "coordinators read assigned event registrations" on public.event_registrations;
create policy "coordinators read assigned event registrations" on public.event_registrations
  for select to authenticated
  using (
    is_admin()
    and exists (
      select 1 from public.events e
      where e.id = event_registrations.event_id
        and nullif(lower(coalesce(auth.jwt() ->> 'email', '')), '') = any(e.coordinators)
    )
  );
