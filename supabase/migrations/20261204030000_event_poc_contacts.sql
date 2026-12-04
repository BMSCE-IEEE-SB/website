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
  {"name":"Shreeja Samridhi","phone":"","role":"Event coordinator"},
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
  {"name":"Deeptanshu Sarangi","phone":"","role":"Event coordinator"},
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
