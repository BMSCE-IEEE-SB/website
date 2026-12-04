-- Rappelling is a paid event: Rs 80 non-IEEE / Rs 60 IEEE members (no free entry).
update public.events
set registration_cost = 80,
    ieee_registration_cost = 60,
    description = 'Outdoor rappelling adventure session conducted by the Mountaineering Club. (Fee: ₹80 Non-IEEE / ₹60 IEEE)'
where id = 'iw-rappelling';

-- CodeIO x SB event: keeps its title (ROOT TO REVENUE), moved to Dec 10, 10 AM - 12 PM,
-- Rs 100 non-IEEE / Rs 70 IEEE. The id is kept so existing links and registrations keep working.
update public.events
set date = '2026-12-10',
    time = '10:00 AM - 12:00 PM',
    registration_cost = 100,
    ieee_registration_cost = 70,
    description = 'Product engineering and business strategy sprint by <CodeIO/>. (Fee: ₹100 Non-IEEE / ₹70 IEEE)'
where id = 'iw-root-to-revenue';
