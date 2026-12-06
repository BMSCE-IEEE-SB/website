import {
  getAdminServiceClient,
  isEventCoordinator,
  jsonError,
  requireAdmin,
} from '@/lib/server/supabase-admin';

export const runtime = 'nodejs';

function hasCoordinator(coordinators: unknown, email: string): boolean {
  if (!Array.isArray(coordinators)) return false;
  const target = email.toLowerCase();
  return coordinators.some((c) => typeof c === 'string' && c.toLowerCase() === target);
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request, { allowCoordinator: true });
  if (!admin) return jsonError('Administrator sign-in is required.', 401);

  const eventId = new URL(request.url).searchParams.get('eventId')?.trim() || '';
  if (eventId.length > 80) return jsonError('Invalid event ID.', 400);

  const client = getAdminServiceClient();
  const coordinator = isEventCoordinator(admin);
  let assignedEventIds: string[] = [];

  if (coordinator) {
    if (eventId) {
      const { data: ev, error: evError } = await client
        .from('events')
        .select('id, coordinators')
        .eq('id', eventId)
        .maybeSingle();

      if (evError) return jsonError('Could not verify event permissions.', 503);
      if (!ev || !hasCoordinator(ev.coordinators, admin.email)) {
        return jsonError('You can only view registrations for events assigned to you.', 403);
      }
    } else {
      const { data: events, error: eventsError } = await client
        .from('events')
        .select('id, coordinators');

      if (eventsError) return jsonError('Could not load assigned events.', 503);
      assignedEventIds = (events ?? [])
        .filter((ev) => hasCoordinator(ev.coordinators, admin.email))
        .map((ev) => ev.id);

      if (assignedEventIds.length === 0) {
        return Response.json({ registrations: [] }, { headers: { 'Cache-Control': 'no-store' } });
      }
    }
  }

  let query = client
    .from('event_registrations')
    .select('*')
    .order('created_at', { ascending: false });

  if (eventId) {
    query = query.eq('event_id', eventId);
  } else if (coordinator) {
    query = query.in('event_id', assignedEventIds);
  }

  const { data, error } = await query;
  if (error) return jsonError('Event registrations could not be loaded.', 503);

  const registrations = await Promise.all(
    (data ?? []).map(async (reg) => {
      if (!reg.payment_screenshot_path) {
        return { ...reg, payment_screenshot_url: null };
      }
      const { data: signed } = await client.storage
        .from('public-assets')
        .createSignedUrl(reg.payment_screenshot_path, 3600);
      return {
        ...reg,
        payment_screenshot_url: signed?.signedUrl ?? null,
      };
    }),
  );

  return Response.json({ registrations }, { headers: { 'Cache-Control': 'no-store' } });
}
