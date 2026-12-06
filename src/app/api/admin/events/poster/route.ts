import { getAdminServiceClient, isEventCoordinator, jsonError, requireAdmin } from '@/lib/server/supabase-admin';
import { imageTypeFromBytes } from '@/lib/server/input';

export const runtime = 'nodejs';
const MAX_BYTES = 5 * 1024 * 1024;
const BUCKET = 'event-posters';
const ID_RE = /^[a-z0-9-]+$/i;

export async function POST(request: Request) {
  const admin = await requireAdmin(request, { allowCoordinator: true });
  if (!admin) return jsonError('Administrator sign-in is required.', 401);
  if ((admin.role ?? '').toLowerCase() === 'sac') return jsonError('SAC role cannot modify events.', 403);

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  const eventId = String(form?.get('eventId') ?? '').trim();
  if (!eventId || eventId.length > 80 || !ID_RE.test(eventId)) return jsonError('Save the event before uploading a poster.');
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) return jsonError('Choose an image no larger than 5 MB.');

  const client = getAdminServiceClient();
  const { data: ev, error: evError } = await client.from('events').select('id, coordinators').eq('id', eventId).maybeSingle();
  if (evError) return jsonError('Could not verify event ownership.', 503);
  if (!ev) return jsonError('Event was not found.', 404);
  if (isEventCoordinator(admin)) {
    const mine = Array.isArray(ev.coordinators) && ev.coordinators.some((c: unknown) => typeof c === 'string' && c.toLowerCase() === admin.email.toLowerCase());
    if (!mine) return jsonError('You can only modify events assigned to you.', 403);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageTypeFromBytes(bytes);
  if (!type) return jsonError('The poster must be a valid PNG, JPEG, or WebP image.');

  // A fresh path per upload so browsers and CDNs never serve a stale poster.
  const path = `${eventId}/${Date.now()}.${type.extension}`;
  const { error } = await client.storage.from(BUCKET).upload(path, bytes, { contentType: type.mime, cacheControl: '31536000' });
  if (error) {
    console.error('Poster upload error:', error);
    return jsonError('The poster could not be stored. Has the event-posters bucket been created?', 503);
  }
  const { data } = client.storage.from(BUCKET).getPublicUrl(path);
  return Response.json({ url: data.publicUrl }, { headers: { 'Cache-Control': 'no-store' } });
}
