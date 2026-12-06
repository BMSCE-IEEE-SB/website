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
-- Seed IEEE Week 2026 events from All event details - Sheet1.csv

insert into public.events (
  id, title, category, chapter, date, time, venue, image, description,
  registration_url, is_featured, registration_cost, upi_id, team_size_min, team_size_max, is_ieee_week
)
values
  (
    'iw-ai-arena',
    'AI ARENA',
    'hackathon',
    'IEEE Computer Society',
    '2026-12-11',
    '2:00 PM - 5:00 PM',
    'ECE Seminar Hall',
    '',
    'Flagship AI challenge hosted by IEEE Computer Society during BMSCE IEEE Week 2026. (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-ai-arena',
    false,
    100,
    'bmsceieee@okicici',
    2,
    3,
    true
  ),
  (
    'iw-terrascale',
    'TerraScale',
    'hackathon',
    'IEEE WIE',
    '2026-12-11',
    '10:00 AM - 1:00 PM',
    'ECE Seminar Hall',
    '/posters/ieee-week/terrascale.png',
    'A two-stage sustainability sprint where teams first teardown bad engineering anti-patterns, then audit real campus infrastructure to pitch data-backed fixes. (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-terrascale',
    false,
    100,
    'bmsceieee@okicici',
    2,
    3,
    true
  ),
  (
    'iw-protospark',
    'ProtoSpark: Build for Good',
    'workshop',
    'IEEE SSIT',
    '2026-12-12',
    '10:00 AM - 1:00 PM',
    'ECE Seminar Hall',
    '',
    'A beginner friendly event where students learn circuit design scratch from TinkerCad and build a simple prototype based on given SDGs. (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-protospark',
    false,
    100,
    'bmsceieee@okicici',
    2,
    3,
    true
  ),
  (
    'iw-electrocute',
    'ELECTROCUTE - Sparks meets Smarts',
    'hackathon',
    'IEEE PES & SC',
    '2026-12-10',
    '2:00 PM - 5:00 PM',
    'AIML Seminar Hall',
    '',
    'ELECTROCUTE is a two-round electronics challenge where teams decode circuit riddles, build interactive prototypes, and compete through hands-on problem-solving and creativity. (Fee: ₹120 Non-IEEE / ₹90 IEEE)',
    '/register-week/iw-electrocute',
    false,
    120,
    'bmsceieee@okicici',
    3,
    3,
    true
  ),
  (
    'iw-takeoff-to-tech',
    'TAKEOFF TO TECH',
    'hackathon',
    'IEEE COMSOC',
    '2026-12-11',
    '10:00 AM - 5:00 PM',
    'Mel CR-1 and 2',
    '/posters/ieee-week/takeoff-to-tech-v2.webp',
    'Decode strategies from an expert, Develop a prototype in a 3-hour sprint, and Deliver your pitch to evaluators. (Fee: ₹150 Non-IEEE / ₹120 IEEE)',
    '/register-week/iw-takeoff-to-tech',
    false,
    150,
    'bmsceieee@okicici',
    1,
    4,
    true
  ),
  (
    'iw-kinetix',
    'Kinetix',
    'workshop',
    'IEEE PELS & IES',
    '2026-12-10',
    '10:00 AM - 1:00 PM',
    'ECE Seminar Hall',
    '/posters/ieee-week/kinetix.png',
    'Hands-on power electronics and industrial systems challenge by IEEE PELS & IES. (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-kinetix',
    false,
    100,
    'bmsceieee@okicici',
    2,
    3,
    true
  ),
  (
    'iw-regen',
    'Regen : Rethink Med, Regenerate Tomorrow',
    'hackathon',
    'IEEE EMBS',
    '2026-12-10',
    '2:00 PM - 5:00 PM',
    'BSN Hall',
    '/posters/ieee-week/regen.jpg',
    'An engaging event combining a knowledge-based quiz, a hospital-themed memory challenge, and an AI-assisted ideation round focused on developing innovative solutions to real-world challenges. (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-regen',
    false,
    100,
    'bmsceieee@okicici',
    2,
    3,
    true
  ),
  (
    'iw-et-tu-debate',
    'Et Tu: The Ultimate Debate',
    'summit',
    'Inksanity',
    '2026-12-11',
    '2:00 PM - 5:00 PM',
    'BSN Hall',
    '/posters/ieee-week/et-tu-debate.png',
    'Et Tu is a high-stakes debate tournament where you’ll need to out-argue your opponents as a team, with a special twist at the very end (hint: the name of the event). (Fee: ₹70 Non-IEEE / ₹45 IEEE)',
    '/register-week/iw-et-tu-debate',
    false,
    70,
    'bmsceieee@okicici',
    1,
    1,
    true
  ),
  (
    'iw-derive-or-doom',
    'Derive or Doom',
    'hackathon',
    'PENTAGRAM - The Mathematical Society',
    '2026-12-11',
    '2:00 PM - 5:00 PM',
    'TBD',
    '',
    'A 3 round event which drives the participants into the world of Mathlantis, where the logical reasoning and decision making of participants are evaluated along with a blend of mystery and suspense. (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-derive-or-doom',
    false,
    100,
    'bmsceieee@okicici',
    2,
    2,
    true
  ),
  (
    'iw-bid-wars',
    'BID WARS',
    'hackathon',
    'CorTechs',
    '2026-12-11',
    '2:00 PM - 5:00 PM',
    'AIML Seminar Hall',
    '/posters/ieee-week/bid-wars.png',
    'Bet on your brain, stack credits, then outbid rivals for real products. Bid smart, win big! (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-bid-wars',
    false,
    100,
    'bmsceieee@okicici',
    2,
    2,
    true
  ),
  (
    'iw-breach-and-extract',
    'Breach & Extract',
    'hackathon',
    'PROTOCOL',
    '2026-12-11',
    '2:00 PM - 5:00 PM',
    'CR-504',
    '/posters/ieee-week/breach-and-extract-v2.webp',
    'A three-round elimination-based cybersecurity challenge where teams tackle rounds of general cybersecurity questions, a CTF-based breach investigation, and interrogate suspects to uncover the truth behind the attack on The Agency. (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-breach-and-extract',
    false,
    100,
    'bmsceieee@okicici',
    2,
    2,
    true
  ),
  (
    'iw-root-to-revenue',
    'Scaleup',
    'hackathon',
    '<CodeIO/>',
    '2026-12-10',
    '10:00 AM - 12:00 PM',
    'AIML Seminar Hall',
    '',
    'Product engineering and business strategy sprint by <CodeIO/>. (Fee: ₹100 Non-IEEE / ₹70 IEEE)',
    '/register-week/iw-root-to-revenue',
    false,
    100,
    'bmsceieee@okicici',
    1,
    1,
    true
  ),
  (
    'iw-rappelling',
    'Rappelling',
    'workshop',
    'Mountaineering Club',
    '2026-12-12',
    '11:00 AM - 5:00 PM',
    'Law College',
    '',
    'Outdoor rappelling adventure session conducted by the Mountaineering Club. (Fee: ₹80 Non-IEEE / ₹60 IEEE)',
    '/register-week/iw-rappelling',
    false,
    80,
    'bmsceieee@okicici',
    1,
    1,
    true
  ),
  (
    'iw-cybersmart',
    'CyberSmart- Think before you click!',
    'talk',
    'Rotaract Club',
    '2026-12-11',
    '2:00 PM - 4:00 PM',
    'In a highschool',
    '/posters/ieee-week/cybersmart.png',
    'CYBER SMART is a cyber awareness programme for high school students, conducted at their school, where children learn about cyber frauds through interactive games.',
    '/register-week/iw-cybersmart',
    false,
    0,
    'bmsceieee@okicici',
    1,
    1,
    true
  )
on conflict (id) do update set
  title = excluded.title,
  category = excluded.category,
  chapter = excluded.chapter,
  date = excluded.date,
  time = excluded.time,
  venue = excluded.venue,
  image = excluded.image,
  description = excluded.description,
  registration_url = excluded.registration_url,
  registration_cost = excluded.registration_cost,
  upi_id = excluded.upi_id,
  team_size_min = excluded.team_size_min,
  team_size_max = excluded.team_size_max,
  is_ieee_week = excluded.is_ieee_week;


-- =====================================================================
-- Event point-of-contact names and numbers (20261204030000_event_poc_contacts.sql)
-- =====================================================================
-- Point-of-contact people shown on each IEEE Week event page.
-- Kept separate from events.coordinators, which holds login emails that control who can edit an event.
-- Shape: [{"name": "...", "phone": "..." (blank until known), "role": "Event coordinator" | "Lead"}]
alter table public.events
  add column if not exists poc_contacts jsonb not null default '[]'::jsonb;

update public.events set poc_contacts = '[
  {"name":"Aditya VK","phone":"7204157481","role":"Event coordinator"},
  {"name":"Sahana","phone":"7204524602","role":"Lead"}
]'::jsonb where id = 'iw-et-tu-debate';

update public.events set poc_contacts = '[
  {"name":"Kishan","phone":"","role":"Event coordinator"},
  {"name":"Sahana","phone":"7204524602","role":"Lead"}
]'::jsonb where id = 'iw-rappelling';

update public.events set poc_contacts = '[
  {"name":"Mohit","phone":"7892544057","role":"Event coordinator"},
  {"name":"Sahana","phone":"7204524602","role":"Lead"}
]'::jsonb where id = 'iw-ai-arena';

-- Rotaract Club of BMSCE (no-op if iw-cybersmart is not in the events table)
update public.events set poc_contacts = '[
  {"name":"Rtr. Vaishnavi S","phone":"7899306865","role":"Event coordinator"},
  {"name":"Neha","phone":"6385525264","role":"Lead"}
]'::jsonb where id = 'iw-cybersmart';

update public.events set poc_contacts = '[
  {"name":"Rithin Kumar T","phone":"9035292767","role":"Event coordinator"},
  {"name":"Neha","phone":"6385525264","role":"Lead"}
]'::jsonb where id = 'iw-regen';

update public.events set poc_contacts = '[
  {"name":"Sailesh Goel","phone":"9972567848","role":"Event coordinator"},
  {"name":"Nithyaneshwar","phone":"9943556666","role":"Lead"}
]'::jsonb where id = 'iw-derive-or-doom';

update public.events set poc_contacts = '[
  {"name":"Shreeja Samridhi","phone":"7033694164","role":"Event coordinator"},
  {"name":"Nithyaneshwar","phone":"9943556666","role":"Lead"}
]'::jsonb where id = 'iw-protospark';

update public.events set poc_contacts = '[
  {"name":"Anadi Jain","phone":"9754528734","role":"Event coordinator"},
  {"name":"Nithyaneshwar","phone":"9943556666","role":"Lead"}
]'::jsonb where id = 'iw-bid-wars';

update public.events set poc_contacts = '[
  {"name":"Sadhan H Shinde","phone":"6361174069","role":"Event coordinator"},
  {"name":"Ratik","phone":"7999180075","role":"Lead"}
]'::jsonb where id = 'iw-electrocute';

update public.events set poc_contacts = '[
  {"name":"Teja M","phone":"","role":"Event coordinator"},
  {"name":"Ratik","phone":"7999180075","role":"Lead"}
]'::jsonb where id = 'iw-kinetix';

update public.events set poc_contacts = '[
  {"name":"Shraddha Agarwal","phone":"","role":"Event coordinator"},
  {"name":"Ratik","phone":"7999180075","role":"Lead"}
]'::jsonb where id = 'iw-takeoff-to-tech';

update public.events set poc_contacts = '[
  {"name":"Kavyadeep","phone":"8798536297","role":"Event coordinator"},
  {"name":"Shashwat","phone":"6395024768","role":"Lead"}
]'::jsonb where id = 'iw-breach-and-extract';

update public.events set poc_contacts = '[
  {"name":"Aditi Thakur","phone":"9973452309","role":"Event coordinator"},
  {"name":"Shashwat","phone":"6395024768","role":"Lead"}
]'::jsonb where id = 'iw-root-to-revenue';

update public.events set poc_contacts = '[
  {"name":"Aadhya Shenoy","phone":"8123815663","role":"Event coordinator"},
  {"name":"Shashwat","phone":"6395024768","role":"Lead"}
]'::jsonb where id = 'iw-terrascale';

-- Event details: deadline, capacity, eligibility, prerequisites, rules (20261206020000_event_details_fields.sql)
alter table public.events
  add column if not exists registration_deadline timestamptz,
  add column if not exists capacity integer check (capacity is null or capacity > 0),
  add column if not exists eligibility text not null default '',
  add column if not exists prerequisites text not null default '',
  add column if not exists rules text not null default '';
