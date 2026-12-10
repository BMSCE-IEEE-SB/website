import { jsonError, getAdminServiceClient, requireUser } from '@/lib/server/supabase-admin';
import { isUuid } from '@/lib/server/input';
import { programOf } from '@/lib/pricing';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return jsonError('Sign in to start checkout.', 401);
  const body = await request.json().catch(() => null);
  const rawChapterIds = body?.chapterIds;
  if (!Array.isArray(rawChapterIds) || rawChapterIds.some((id: unknown) => !isUuid(id))) {
    return jsonError('Choose valid chapters to continue.');
  }
  const chapterIds = Array.from(new Set(rawChapterIds as string[]));
  if (chapterIds.length > 6) {
    return jsonError('Choose valid chapters to continue.');
  }
  const isAddon = Boolean(body?.isAddon);
  try {
    const client = getAdminServiceClient();
    // Sensors Council (SC) is seeded by migration 20260928063000 at price=0.
    // It must not be reactivated/repriced by user checkout — removed the old
    // upsert that let any member force it back to active at ₹0.
    // The program comes from the saved profile, never the client, so a
    // postgraduate cannot check out at undergraduate prices.
    const { data: profile } = await client.from('profiles').select('program, department, year_of_study').eq('id', user.id).maybeSingle();
    const typed = profile as { program?: string; department?: string; year_of_study?: string } | null;
    if (!typed?.department || !typed?.year_of_study) return jsonError('Complete your profile before checkout.', 409);
    const program = programOf(typed?.program);
    const { data, error } = await client.rpc('create_checkout_intent', {
      p_user_id: user.id,
      p_chapter_ids: chapterIds,
      p_program: program,
      p_is_addon: isAddon,
    });
    if (error) {
      console.error('create_checkout_intent error:', error);
      return jsonError(error.message || 'Checkout pricing is unavailable. Refresh and try again.', 409);
    }
    if (!data) return jsonError('Checkout pricing is unavailable. Refresh and try again.', 409);
    return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return jsonError('Checkout is temporarily unavailable.', 503);
  }
}

