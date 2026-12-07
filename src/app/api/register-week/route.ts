import { isSupabaseConfigured } from '@/lib/supabase';
import { getAdminServiceClient, jsonError } from '@/lib/server/supabase-admin';
import { imageTypeFromBytes } from '@/lib/server/input';

export const runtime = 'nodejs';

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type TeamMemberInput = {
  name: string;
  email: string;
  usn: string;
  isIeeeMember: boolean;
  ieeeMemberId: string;
};

function readText(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function parseTeamMembers(raw: string, teamSize: number): TeamMemberInput[] | null {
  if (teamSize === 1) {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length === 0 ? [] : null;
    } catch {
      return null;
    }
  }

  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length !== teamSize - 1) return null;

  const members: TeamMemberInput[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') return null;
    const record = item as Record<string, unknown>;
    const name = typeof record.name === 'string' ? record.name.trim() : '';
    const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
    const usn = typeof record.usn === 'string' ? record.usn.trim().toUpperCase() : '';
    const isIeeeMember = Boolean(record.isIeeeMember);
    const ieeeMemberId = typeof record.ieeeMemberId === 'string' ? record.ieeeMemberId.trim() : '';
    if (name.length < 2 || !EMAIL_RE.test(email) || !usn) return null;
    if (isIeeeMember && !ieeeMemberId) return null;
    members.push({ name, email, usn, isIeeeMember, ieeeMemberId });
  }
  return members;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return jsonError('Registration service is not configured.', 503);
  }

  const form = await request.formData().catch(() => null);
  if (!form) return jsonError('Invalid registration form submission.');

  const eventId = readText(form, 'eventId');
  const fullName = readText(form, 'fullName');
  const email = readText(form, 'email').toLowerCase();
  const usn = readText(form, 'usn').toUpperCase();
  const phone = readText(form, 'phone');
  const isIeeeMember = readText(form, 'isIeeeMember') === 'true';
  const ieeeMemberId = readText(form, 'ieeeMemberId');
  const teamSizeRaw = readText(form, 'teamSize');
  const teamMembersRaw = readText(form, 'teamMembers');
  const teamName = readText(form, 'teamName').slice(0, 80);
  const proofEntry = form.get('paymentProof');

  if (!eventId) return jsonError('Please select an event.');
  if (fullName.length < 2) return jsonError('Full name must be at least 2 characters.');
  if (!EMAIL_RE.test(email)) return jsonError('Please enter a valid email address.');
  if (!usn) return jsonError('Please enter your USN.');
  if (!phone) return jsonError('Please enter your phone number.');
  if (isIeeeMember && !ieeeMemberId) return jsonError('Please enter your IEEE Membership ID.');

  const teamSize = teamSizeRaw ? Number(teamSizeRaw) : 1;
  if (!Number.isInteger(teamSize) || teamSize < 1) {
    return jsonError('Team size must be a valid whole number.');
  }

  if (teamSize > 1 && teamName.length < 2) return jsonError('Please enter your team name.');

  const client = getAdminServiceClient();
  const { data: event, error: eventError } = await client
    .from('events')
    .select('id, title, registration_cost, ieee_registration_cost, team_size_min, team_size_max')
    .eq('id', eventId)
    .maybeSingle();

  if (eventError) {
    console.error('Event lookup failed:', eventError);
    return jsonError('Could not verify the selected event.', 500);
  }
  if (!event) {
    return jsonError('Selected event was not found.', 404);
  }

  // Deadline / capacity (columns may not exist until 20261206020000_event_details_fields.sql is run).
  const { data: limits } = await client
    .from('events')
    .select('registration_deadline, capacity')
    .eq('id', event.id)
    .maybeSingle();
  if (limits?.registration_deadline && Date.parse(limits.registration_deadline) < Date.now()) {
    return jsonError('Registration for this event is closed.', 403);
  }
  if (typeof limits?.capacity === 'number' && limits.capacity > 0) {
    const { count } = await client
      .from('event_registrations')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', event.id);
    if ((count ?? 0) >= limits.capacity) {
      return jsonError('This event is fully booked.', 409);
    }
  }

  const minTeamSize = typeof event.team_size_min === 'number' && event.team_size_min >= 1 ? event.team_size_min : 1;
  const maxTeamSize =
    typeof event.team_size_max === 'number' && event.team_size_max >= minTeamSize ? event.team_size_max : 4;

  if (teamSize < minTeamSize || teamSize > maxTeamSize) {
    return jsonError(`Team size for this event must be between ${minTeamSize} and ${maxTeamSize}.`);
  }

  const teamMembers = parseTeamMembers(teamMembersRaw, teamSize);
  if (!teamMembers) {
    return jsonError('Please provide valid name, email, USN, and IEEE Membership ID (if applicable) for every additional team member.');
  }

  const firstIeeeTeammate = teamMembers.find((m) => m.isIeeeMember && m.ieeeMemberId);
  const teamQualifiesIeee = (isIeeeMember && Boolean(ieeeMemberId)) || Boolean(firstIeeeTeammate);
  const resolvedIeeeMemberId = ieeeMemberId || firstIeeeTeammate?.ieeeMemberId || null;

  const nonIeeeCost = Number(event.registration_cost ?? 0);
  const ieeeCost = Number(event.ieee_registration_cost ?? nonIeeeCost);
  const registrationCost = teamQualifiesIeee ? ieeeCost : nonIeeeCost;
  const hasProofFile = proofEntry instanceof File && proofEntry.size > 0;

  if (registrationCost > 0 && !hasProofFile) {
    return jsonError('Payment proof screenshot is required for paid events.');
  }

  let paymentScreenshotPath: string | null = null;
  if (hasProofFile) {
    if (proofEntry.size > MAX_PROOF_BYTES) {
      return jsonError('Payment proof image must be no larger than 5 MB.');
    }
    const bytes = new Uint8Array(await proofEntry.arrayBuffer());
    const type = imageTypeFromBytes(bytes);
    if (!type) {
      return jsonError('Payment proof must be a valid PNG, JPEG, or WebP image.');
    }

    const path = `event-registrations/${event.id}/${crypto.randomUUID()}.${type.extension}`;
    const { error: uploadError } = await client.storage.from('public-assets').upload(path, bytes, {
      contentType: type.mime,
      upsert: false,
    });
    if (uploadError) {
      console.error('Event registration proof upload error:', uploadError);
      return jsonError('Could not upload payment proof. Please try again.', 503);
    }
    paymentScreenshotPath = path;
  }

  const reference = `IW-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const { data: inserted, error: insertError } = await client
    .from('event_registrations')
    .insert({
      event_id: event.id,
      event_title: event.title,
      registration_reference: reference,
      full_name: fullName,
      email,
      usn,
      phone,
      team_size: teamSize,
      team_name: teamSize > 1 ? teamName : null,
      team_members: teamMembers,
      is_ieee_member: teamQualifiesIeee,
      ieee_member_id: resolvedIeeeMemberId,
      amount_paid: registrationCost,
      payment_screenshot_path: paymentScreenshotPath,
    })
    .select('id, registration_reference')
    .single();

  if (insertError || !inserted) {
    console.error('Event registration insert error:', insertError);
    return jsonError('Could not save your registration. Please try again.', 500);
  }

  return Response.json(
    {
      success: true,
      registrationId: inserted.id,
      reference: inserted.registration_reference,
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}
