-- Add IEEE member pricing to events and IEEE membership tracking to event_registrations

alter table public.events
  add column if not exists ieee_registration_cost numeric not null default 0 check (ieee_registration_cost >= 0);

alter table public.event_registrations
  add column if not exists is_ieee_member boolean not null default false,
  add column if not exists ieee_member_id text;

update public.events
set ieee_registration_cost = case id
  when 'iw-ai-arena' then 70
  when 'iw-terrascale' then 70
  when 'iw-protospark' then 70
  when 'iw-electrocute' then 90
  when 'iw-takeoff-to-tech' then 120
  when 'iw-kinetix' then 70
  when 'iw-regen' then 70
  when 'iw-et-tu-debate' then 45
  when 'iw-derive-or-doom' then 70
  when 'iw-bid-wars' then 70
  when 'iw-breach-and-extract' then 70
  when 'iw-root-to-revenue' then 70
  when 'iw-rappelling' then 60
  when 'iw-cybersmart' then 0
  else coalesce(registration_cost, 0)
end
where is_ieee_week = true;
