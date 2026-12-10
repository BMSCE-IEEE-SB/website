import { canModifyMembership, getAdminServiceClient, jsonError, requireAdmin } from '@/lib/server/supabase-admin';
import { isUuid } from '@/lib/server/input';

export const runtime = 'nodejs';

async function guard(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return { error: jsonError('Administrator sign-in is required.', 401) };
  if (!canModifyMembership(admin)) return { error: jsonError('SAC role does not have permission to review correction requests.', 403) };
  return { admin };
}

/** All correction requests (newest first) for the admin portal. */
export async function GET(request: Request) {
  const { admin, error } = await guard(request);
  if (error) return error;
  void admin;
  try {
    const client = getAdminServiceClient();
    const { data, error: dbError } = await client
      .from('profile_edit_requests')
      .select('id, user_id, field, current_value, requested_value, reason, status, admin_note, decided_by_email, decided_at, created_at, profiles(first_name, last_name, email, usn)')
      .order('created_at', { ascending: false });
    if (dbError) return jsonError('Correction requests could not be loaded.', 500);
    return Response.json({ requests: data ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return jsonError('Correction requests are temporarily unavailable.', 503);
  }
}

/** Approve (applies the change to the profile) or reject (with a note) one request. */
export async function POST(request: Request) {
  const { admin, error } = await guard(request);
  if (error || !admin) return error;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === 'string' ? body.id : '';
  if (!isUuid(id)) return jsonError('Correction request was not found.', 404);
  const action = body?.action;
  if (action !== 'approve' && action !== 'reject') return jsonError('Choose whether to approve or reject this request.');
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 1000) : null;
  if (action === 'reject' && !note) return jsonError('Add a short note explaining the rejection so the member knows why.');

  try {
    const client = getAdminServiceClient();
    const { data, error: decideError } = await client.rpc('decide_profile_edit_request', {
      p_request_id: id,
      p_action: action,
      p_note: note,
      p_actor_id: admin.id,
      p_actor_email: admin.email,
    });
    if (decideError) {
      if (decideError.message.includes('not found')) return jsonError('Correction request was not found.', 404);
      if (decideError.message.includes('already been decided')) return jsonError('This request has already been decided.', 409);
      if (decideError.message.includes('invalid')) return jsonError(decideError.message, 400);
      return jsonError('The correction decision could not be saved.', 500);
    }
    const status = data?.status as 'approved' | 'rejected';
    return Response.json({ ok: true, status }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return jsonError('Correction requests are temporarily unavailable.', 503);
  }
}
