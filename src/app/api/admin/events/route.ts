import {
  getAdminServiceClient,
  isEventCoordinator,
  jsonError,
  recordAdminAudit,
  requireAdmin,
} from '@/lib/server/supabase-admin';
import { isSafeLink } from '@/lib/server/input';

export const runtime = 'nodejs';
const categories = ['workshop', 'hackathon', 'ideathon', 'summit', 'talk', 'non-technical'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_RE = /^[a-z0-9-]+$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function slugifyId(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 68);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'event'}-${suffix}`.slice(0, 80);
}

function hasCoordinator(coordinators: unknown, email: string): boolean {
  if (!Array.isArray(coordinators)) return false;
  const target = email.toLowerCase();
  return coordinators.some((c) => typeof c === 'string' && c.toLowerCase() === target);
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request, { allowCoordinator: true });
  if (!admin) return jsonError('Administrator sign-in is required.', 401);

  const { data, error } = await getAdminServiceClient()
    .from('events')
    .select('*')
    .order('date', { ascending: false });
  if (error) return jsonError('Events could not be loaded.', 503);

  const events = isEventCoordinator(admin)
    ? (data ?? []).filter((ev) => hasCoordinator(ev.coordinators, admin.email))
    : (data ?? []);

  return Response.json({ events }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(request: Request) {
  const admin = await requireAdmin(request, { allowCoordinator: true });
  if (!admin) return jsonError('Administrator sign-in is required.', 401);

  const e = await request.json().catch(() => null);
  if (!e || typeof e !== 'object') return jsonError('Invalid event payload.');

  const rawId = typeof e.id === 'string' ? e.id.trim() : '';
  const title = typeof e.title === 'string' ? e.title.trim() : '';
  const id = rawId || (title ? slugifyId(title) : '');

  const fields = ['title', 'category', 'chapter', 'date', 'time', 'venue', 'image', 'description'] as const;
  if (
    !id ||
    id.length > 80 ||
    !ID_RE.test(id) ||
    fields.some((key) => typeof e[key] !== 'string')
  ) {
    return jsonError('Invalid event details.');
  }

  const chapter = e.chapter.trim();
  const date = e.date.trim();
  const time = e.time.trim();
  const venue = e.venue.trim();
  const image = e.image.trim();
  const description = e.description.trim();
  const hasRegistrationUrl = e.registration_url !== undefined && e.registration_url !== null;
  if (hasRegistrationUrl && typeof e.registration_url !== 'string') {
    return jsonError('Invalid event details.');
  }
  const registrationUrl = hasRegistrationUrl ? e.registration_url.trim() : '';

  if (
    !title ||
    !chapter ||
    !time ||
    !venue ||
    !isValidCalendarDate(date) ||
    !categories.includes(e.category) ||
    title.length > 160 ||
    venue.length > 180 ||
    description.length > 5000 ||
    !isSafeLink(image) ||
    (registrationUrl && !isSafeLink(registrationUrl)) ||
    typeof e.is_featured !== 'boolean'
  ) {
    return jsonError('Invalid event details.');
  }

  // Validate new IEEE Week & registration fields
  const rawCoordinators: unknown[] = Array.isArray(e.coordinators) ? e.coordinators : [];
  const coordinatorSet = new Set<string>();
  for (const item of rawCoordinators) {
    if (typeof item !== 'string') return jsonError('Coordinator emails must be strings.');
    const clean = item.trim().toLowerCase();
    if (!clean) continue;
    if (clean.length > 254 || !EMAIL_RE.test(clean)) {
      return jsonError(`Invalid coordinator email: ${clean}`);
    }
    coordinatorSet.add(clean);
  }

  let registrationCost = e.registration_cost === undefined ? 0 : Number(e.registration_cost);
  if (!Number.isFinite(registrationCost) || registrationCost < 0) {
    return jsonError('Registration cost must be 0 or greater.');
  }

  const rawIeeeCost = e.ieee_registration_cost;
  let ieeeRegistrationCost =
    rawIeeeCost === undefined ||
    rawIeeeCost === null ||
    (typeof rawIeeeCost === 'string' && rawIeeeCost.trim() === '')
      ? registrationCost
      : Number(rawIeeeCost);
  if (!Number.isFinite(ieeeRegistrationCost) || ieeeRegistrationCost < 0) {
    return jsonError('IEEE registration cost must be 0 or greater.');
  }

  let upiId =
    typeof e.upi_id === 'string' && e.upi_id.trim() ? e.upi_id.trim().slice(0, 100) : null;

  const teamSizeMin = e.team_size_min === undefined ? 1 : Number(e.team_size_min);
  const teamSizeMax = e.team_size_max === undefined ? 4 : Number(e.team_size_max);
  if (
    !Number.isInteger(teamSizeMin) ||
    teamSizeMin < 1 ||
    teamSizeMin > 10 ||
    !Number.isInteger(teamSizeMax) ||
    teamSizeMax < 1 ||
    teamSizeMax > 10 ||
    teamSizeMax < teamSizeMin
  ) {
    return jsonError('Team size min and max must be between 1 and 10, with max >= min.');
  }

  const text = (v: unknown, max: number): string | null =>
    v === undefined || v === null ? '' : typeof v === 'string' && v.length <= max ? v.trim() : null;
  const eligibility = text(e.eligibility, 2000);
  const prerequisites = text(e.prerequisites, 2000);
  const rules = text(e.rules, 5000);
  if (eligibility === null || prerequisites === null || rules === null) {
    return jsonError('Eligibility, prerequisites or rules are too long.');
  }

  let registrationDeadline: string | null = null;
  if (e.registration_deadline !== undefined && e.registration_deadline !== null && e.registration_deadline !== '') {
    const ms = typeof e.registration_deadline === 'string' ? Date.parse(e.registration_deadline) : NaN;
    if (!Number.isFinite(ms)) return jsonError('Registration deadline is not a valid date.');
    registrationDeadline = new Date(ms).toISOString();
  }

  let capacity: number | null = null;
  if (e.capacity !== undefined && e.capacity !== null && e.capacity !== '') {
    capacity = Number(e.capacity);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000) {
      return jsonError('Capacity must be a whole number of 1 or more.');
    }
  }

  let pocContacts: { name: string; phone: string; role: string }[] | undefined;
  if (e.poc_contacts !== undefined) {
    if (!Array.isArray(e.poc_contacts) || e.poc_contacts.length > 8) return jsonError('Invalid contact people.');
    pocContacts = [];
    for (const p of e.poc_contacts) {
      const name = typeof p?.name === 'string' ? p.name.trim() : '';
      if (!name) continue;
      pocContacts.push({
        name: name.slice(0, 100),
        phone: typeof p?.phone === 'string' ? p.phone.trim().slice(0, 20) : '',
        role: typeof p?.role === 'string' ? p.role.trim().slice(0, 40) : '',
      });
    }
  }

  let isIeeeWeek = typeof e.is_ieee_week === 'boolean' ? e.is_ieee_week : false;
  let isFeatured: boolean = e.is_featured;
  let finalRegistrationUrl: string | null = registrationUrl || null;

  const client = getAdminServiceClient();
  let finalCoordinators = Array.from(coordinatorSet);

  if (isEventCoordinator(admin)) {
    // Coordinators edit existing events only, and never the link, coordinator list,
    // visibility flags, or payment details (UPI ID and registration costs).
    const { data: existing, error: fetchError } = await client
      .from('events')
      .select('id, coordinators, registration_url, is_featured, is_ieee_week, upi_id, registration_cost, ieee_registration_cost')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) return jsonError('Could not verify event ownership.', 503);
    if (!existing) return jsonError('Event coordinators cannot create events.', 403);
    if (!hasCoordinator(existing.coordinators, admin.email)) {
      return jsonError('You can only modify events assigned to you.', 403);
    }
    finalCoordinators = Array.isArray(existing.coordinators)
      ? existing.coordinators
          .filter((c): c is string => typeof c === 'string')
          .map((c) => c.trim().toLowerCase())
          .filter(Boolean)
      : [admin.email.toLowerCase()];
    finalRegistrationUrl = existing.registration_url ?? null;
    isFeatured = Boolean(existing.is_featured);
    isIeeeWeek = Boolean(existing.is_ieee_week);
    // Preserve payment details — coordinators cannot redirect payments to their own UPI.
    upiId = typeof existing.upi_id === 'string' ? existing.upi_id : null;
    registrationCost = typeof existing.registration_cost === 'number' ? existing.registration_cost : 0;
    ieeeRegistrationCost = typeof existing.ieee_registration_cost === 'number' ? existing.ieee_registration_cost : registrationCost;
  }

  const row = {
    id,
    title,
    category: e.category,
    chapter: chapter.slice(0, 40),
    date,
    time: time.slice(0, 30),
    venue,
    image,
    description,
    registration_url: finalRegistrationUrl,
    is_featured: isFeatured,
    coordinators: finalCoordinators,
    registration_cost: registrationCost,
    ieee_registration_cost: ieeeRegistrationCost,
    upi_id: upiId,
    team_size_min: teamSizeMin,
    team_size_max: teamSizeMax,
    is_ieee_week: isIeeeWeek,
    ...(pocContacts ? { poc_contacts: pocContacts } : {}),
    registration_deadline: registrationDeadline,
    capacity,
    eligibility,
    prerequisites,
    rules,
  };

  const { error } = await client.from('events').upsert(row);
  if (error) return jsonError('Event could not be saved.', 409);

  await recordAdminAudit(admin, 'event.saved', 'event', id, { title: row.title });
  return Response.json({ success: true, id }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin(request, { allowCoordinator: true });
  if (!admin) return jsonError('Administrator sign-in is required.', 401);

  if (isEventCoordinator(admin)) return jsonError('Event coordinators cannot delete events.', 403);

  const id = new URL(request.url).searchParams.get('id')?.trim() || '';
  if (!id || id.length > 80 || !ID_RE.test(id)) return jsonError('Event was not found.', 404);

  const client = getAdminServiceClient();

  const { data: existing, error: fetchError } = await client
    .from('events')
    .select('id, coordinators')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) return jsonError('Could not verify event ownership.', 503);
  if (!existing) return jsonError('Event was not found.', 404);

  if (isEventCoordinator(admin) && !hasCoordinator(existing.coordinators, admin.email)) {
    return jsonError('You can only delete events assigned to you.', 403);
  }

  const { error } = await client.from('events').delete().eq('id', id);
  if (error) return jsonError('Event could not be deleted.', 409);

  await recordAdminAudit(admin, 'event.deleted', 'event', id);
  return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
}
