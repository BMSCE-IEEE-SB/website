import { getAdminServiceClient, isEventCoordinator, jsonError, requireAdmin } from '@/lib/server/supabase-admin';

export const runtime = 'nodejs';

function hasCoordinator(coordinators: unknown, email: string): boolean {
  if (!Array.isArray(coordinators)) return false;
  const target = email.toLowerCase();
  return coordinators.some((c) => typeof c === 'string' && c.toLowerCase() === target);
}

/** Registration totals per event (no personal data). Coordinators only get their own events. */
export async function GET(request: Request) {
  const admin = await requireAdmin(request, { allowCoordinator: true });
  if (!admin) return jsonError('Administrator sign-in is required.', 401);

  const client = getAdminServiceClient();
  const [{ data: events, error: evError }, { data: regs, error: regError }] = await Promise.all([
    client.from('events').select('id, title, chapter, date, capacity, coordinators, is_ieee_week').order('date', { ascending: true }),
    client.from('event_registrations').select('event_id, team_size, amount_paid'),
  ]);
  if (evError || regError) return jsonError('Registration overview could not be loaded.', 503);

  const visible = isEventCoordinator(admin) ? (events ?? []).filter((e) => hasCoordinator(e.coordinators, admin.email)) : (events ?? []);
  const totals = new Map<string, { registrations: number; participants: number; collected: number }>();
  for (const r of regs ?? []) {
    const t = totals.get(r.event_id) ?? { registrations: 0, participants: 0, collected: 0 };
    t.registrations += 1;
    t.participants += Number(r.team_size) || 1;
    t.collected += Number(r.amount_paid) || 0;
    totals.set(r.event_id, t);
  }

  const rows = visible.map((e) => ({
    id: e.id,
    title: e.title,
    chapter: e.chapter,
    date: e.date,
    capacity: e.capacity ?? null,
    is_ieee_week: Boolean(e.is_ieee_week),
    ...(totals.get(e.id) ?? { registrations: 0, participants: 0, collected: 0 }),
  }));
  return Response.json({ events: rows }, { headers: { 'Cache-Control': 'no-store' } });
}
