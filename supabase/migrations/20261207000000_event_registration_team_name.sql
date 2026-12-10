-- Team name for team registrations (IEEE Week). Null for solo entries.
alter table public.event_registrations
  add column if not exists team_name text;
