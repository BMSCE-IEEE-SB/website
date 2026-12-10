import { jsonError } from '@/lib/server/supabase-admin';

export const runtime = 'nodejs';

// IEEEXtreme 20.0 registration is closed. This endpoint used to create teams;
// it now rejects everything so no client (old cached pages, scripts) can
// register a new team. Existing team data is untouched. The original
// implementation is in git history if the event ever reopens.
export async function POST() {
  return jsonError('IEEEXtreme 20.0 registrations are closed.', 403);
}
