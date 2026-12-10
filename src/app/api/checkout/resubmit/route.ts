import { getAdminServiceClient, jsonError, requireUser } from '@/lib/server/supabase-admin';
import { isUuid } from '@/lib/server/input';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return jsonError('Sign in to resubmit your proof.', 401);
  const body = await request.json().catch(() => null);
  if (!isUuid(body?.orderId) || typeof body?.proofPath !== 'string') return jsonError('Resubmission details are incomplete.');
  const proof = body.proofPath;
  const utr = (typeof body?.utr === 'string' && /^\d{12}$/.test(body.utr.replace(/\s/g, '')))
    ? body.utr.replace(/\s/g, '')
    : null;
  if (!proof.startsWith(`${user.id}/`) || !/-R[A-F0-9]{10}\.(png|jpg|webp)$/.test(proof)) return jsonError('Payment proof is invalid.');
  const client = getAdminServiceClient();
  const { data: order, error: orderError } = await client.from('orders').select('order_reference').eq('id', body.orderId).eq('user_id', user.id).eq('status', 'rejected').maybeSingle();
  if (orderError || !order || !proof.startsWith(`${user.id}/${order.order_reference}-R`)) return jsonError('This application cannot accept a new proof.', 409);
  const { data: signed, error: signedError } = await client.storage.from('public-assets').createSignedUrl(proof, 30);
  if (signedError || !signed?.signedUrl) return jsonError('Payment proof could not be found. Upload it again.', 400);
  // Reject UTRs already attached to another live application.
  if (utr) {
    const { data: dup } = await client.from('orders')
      .select('id')
      .eq('utr_reference', utr)
      .neq('id', body.orderId)
      .in('status', ['pending', 'verified'])
      .limit(1);
    if (dup && dup.length > 0) {
      return jsonError('This UPI reference has already been used for another application.', 409);
    }
  }
  const { error } = await client.rpc('resubmit_rejected_order', {
    p_user_id: user.id,
    p_order_id: body.orderId,
    p_proof_path: proof,
    p_utr: utr,
  });
  if (error) {
    if ((error as { code?: string }).code === '23505' || /already been used/i.test(error.message ?? '')) {
      return jsonError('This UPI reference has already been used for another application.', 409);
    }
    return jsonError('Your proof could not be resubmitted. Please try again.', 409);
  }
  return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
}
