-- Extra event details shown in the IEEE Week registration drawer.
-- All optional: an event without them simply doesn't show the section.
alter table public.events
  add column if not exists registration_deadline timestamptz,
  add column if not exists capacity integer check (capacity is null or capacity > 0),
  add column if not exists eligibility text not null default '',
  add column if not exists prerequisites text not null default '',
  add column if not exists rules text not null default '';
