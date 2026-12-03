-- Seed Hacker Town teaser event for IEEE Week 2026

insert into public.events (
  id, title, category, chapter, date, time, venue, image, description,
  registration_url, is_featured, registration_cost, ieee_registration_cost, upi_id, team_size_min, team_size_max, is_ieee_week
)
values (
  'iw-hacker-town',
  'Hacker Town',
  'hackathon',
  '',
  '2026-12-10',
  '',
  '',
  '',
  '',
  '/register-week/iw-hacker-town',
  true,
  0,
  0,
  '',
  1,
  4,
  true
)
on conflict (id) do update set
  title = excluded.title,
  is_featured = true,
  is_ieee_week = true;
