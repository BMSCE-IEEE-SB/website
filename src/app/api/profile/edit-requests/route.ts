import { getAdminServiceClient, jsonError, requireUser } from '@/lib/server/supabase-admin';
import { validateFieldValue, type EditableProfileField } from '@/lib/profile-edit';

export const runtime = 'nodejs';

/** The member's own correction requests (for the account page status list). */
export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return jsonError('Sign in to view your correction requests.', 401);
  try {
    const client = getAdminServiceClient();
    const { data, error } = await client
      .from('profile_edit_requests')
      .select('id, field, current_value, requested_value, reason, status, admin_note, created_at, decided_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) return jsonError('Your correction requests could not be loaded.', 500);
    return Response.json({ requests: data ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return jsonError('Correction requests are temporarily unavailable.', 503);
  }
}

/** Submit one correction request. Members never edit their profile directly;
 *  an admin applies approved changes server-side (see /api/admin/edit-requests). */
export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return jsonError('Sign in to request a correction.', 401);
  const body = await request.json().catch(() => null);
  const field = typeof body?.field === 'string' ? body.field : '';
  const validated = validateFieldValue(field, body?.requestedValue);
  if (!validated.ok) return jsonError(validated.error);
  const reason = typeof body?.reason === 'string' ? body.reason.trim().slice(0, 1000) : '';
  if (!reason) return jsonError('Tell us briefly why this correction is needed.');

  try {
    const client = getAdminServiceClient();
    const { data: profile } = await client
      .from('profiles')
      .select('first_name, last_name, usn, department, year_of_study, phone, ieee_member_id')
      .eq('id', user.id)
      .maybeSingle();
    if (!profile) return jsonError('Complete your profile before requesting a correction.', 409);

    const current = profile[field as EditableProfileField];
    const currentValue = typeof current === 'string' ? current : null;
    if (currentValue === validated.value) {
      return jsonError('Your details already show that value — nothing to correct.');
    }

    // One open request per field: a second pending request would race the first.
    const { data: pending } = await client
      .from('profile_edit_requests')
      .select('id')
      .eq('user_id', user.id)
      .eq('field', field)
      .eq('status', 'pending')
      .maybeSingle();
    if (pending) return jsonError('You already have a pending request for this field. Wait for the admin to review it first.', 409);

    const { data, error } = await client
      .from('profile_edit_requests')
      .insert({
        user_id: user.id,
        field,
        current_value: currentValue,
        requested_value: validated.value,
        reason,
      })
      .select('id, field, current_value, requested_value, reason, status, created_at')
      .single();
    if (error) {
      if (error.code === '23505') {
        return jsonError('You already have a pending request for this field. Wait for the admin to review it first.', 409);
      }
      return jsonError('Your correction request could not be saved. Please try again.', 500);
    }
    return Response.json({ request: data }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return jsonError('Correction requests are temporarily unavailable.', 503);
  }
}
