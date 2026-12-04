import { isSupabaseConfigured } from '@/lib/supabase';
import { getAdminServiceClient, jsonError } from '@/lib/server/supabase-admin';

export const dynamic = 'force-dynamic';

const EVENT_COLUMNS =
  'id, title, category, chapter, date, time, venue, image, description, registration_cost, ieee_registration_cost, upi_id, team_size_min, team_size_max, is_ieee_week, is_featured, coordinators';

// Added by 20261204030000_event_poc_contacts.sql. Asked for separately so the events list still loads
// if the site ships before that SQL has been run.
const POC_COLUMN = 'poc_contacts';

const IS_HACKER_TOWN = (title?: string | null) => /hacker\s*town/i.test(String(title ?? ''));

const HACKER_TOWN_EVENT = {
  id: 'iw-hacker-town',
  title: 'Hacker Town',
  category: 'hackathon',
  chapter: '',
  date: '',
  time: '',
  venue: '',
  image: '',
  description: '',
  registration_cost: 0,
  ieee_registration_cost: 0,
  upi_id: '',
  team_size_min: 1,
  team_size_max: 4,
  is_ieee_week: true,
  is_featured: true,
  coordinators: [] as string[],
};

function withHackerTownFirst<T extends { title?: string | null; image?: string | null }>(list: T[]): Array<T | typeof HACKER_TOWN_EVENT> {
  const idx = list.findIndex((ev) => IS_HACKER_TOWN(ev.title));
  if (idx === -1) {
    return [HACKER_TOWN_EVENT, ...list];
  }
  const existing = list[idx];
  const normalized = !String(existing.image ?? '').trim()
    ? {
        ...existing,
        title: 'Hacker Town',
        chapter: '',
        date: '',
        time: '',
        venue: '',
        image: '',
        description: '',
        coordinators: [],
      }
    : existing;
  const rest = list.filter((_, i) => i !== idx);
  return [normalized, ...rest];
}

export async function GET() {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json(
      {
        events: [HACKER_TOWN_EVENT],
        paymentConfig: {
          payee_vpa: 'neharamiah2006-1@oksbi',
          payee_name: 'Neha Ramiah',
          treasurer_phone: '6385525264',
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const client = getAdminServiceClient();
    type EventRow = { title?: string | null; image?: string | null; is_ieee_week?: boolean | null } & Record<string, unknown>;
    const fetchEvents = async (columns: string) => {
      const res = await client
        .from('events')
        .select(columns)
        .order('date', { ascending: true })
        .order('created_at', { ascending: true });
      return { data: res.data as unknown as EventRow[] | null, error: res.error };
    };

    const [withPoc, { data: paymentRow }] = await Promise.all([
      fetchEvents(`${EVENT_COLUMNS}, ${POC_COLUMN}`),
      client
        .from('membership_config')
        .select('payee_vpa, payee_name, treasurer_phone')
        .eq('id', 1)
        .maybeSingle(),
    ]);

    let { data, error } = withPoc;
    if (error && String(error.message ?? '').includes(POC_COLUMN)) {
      ({ data, error } = await fetchEvents(EVENT_COLUMNS));
    }

    if (error) {
      console.error('Failed to fetch IEEE Week events:', error);
      return jsonError('Could not load events.', 500);
    }

    const allEvents = data ?? [];
    const ieeeWeekEvents = allEvents.filter((event) => Boolean(event.is_ieee_week));
    const events = withHackerTownFirst(ieeeWeekEvents.length > 0 ? ieeeWeekEvents : allEvents);

    const paymentConfig = {
      payee_vpa: paymentRow?.payee_vpa || 'neharamiah2006-1@oksbi',
      payee_name: paymentRow?.payee_name || 'Neha Ramiah',
      treasurer_phone: paymentRow?.treasurer_phone || '6385525264',
    };

    return Response.json({ events, paymentConfig }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('Unexpected error fetching IEEE Week events:', err);
    return jsonError('Could not load events.', 500);
  }
}
