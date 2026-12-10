import { canModifyMembership, getAdminServiceClient, jsonError, requireAdmin } from '@/lib/server/supabase-admin';
import { isUuid } from '@/lib/server/input';
import { appendRegistrationToSheet } from '@/lib/server/google-sheets';

export const runtime = 'nodejs';

type RegistrationOrder = {
  order_reference: string;
  total_amount: number | string;
  tshirt_size: string | null;
  program: string;
  drive_tag: string | null;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    usn: string | null;
    email: string | null;
    phone: string | null;
    department: string | null;
    year_of_study: string | null;
  } | null;
  order_items: Array<{ chapters: { name: string } | null }> | null;
};

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(request);
  if (!admin) return jsonError('Administrator sign-in is required.', 401);
  if (!canModifyMembership(admin)) return jsonError('SAC role does not have permission to verify or reject applications.', 403);

  const { id } = await context.params;
  if (!isUuid(id)) return jsonError('Order was not found.', 404);
  const body = await request.json().catch(() => null);
  if (!['verified', 'rejected'].includes(body?.status)) return jsonError('Choose a valid order status.');
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 1000) : null;
  try {
    const { error } = await getAdminServiceClient().rpc('set_order_status', {
      p_order_id: id,
      p_actor_id: admin.id,
      p_actor_email: admin.email,
      p_status: body.status,
      p_reason: reason,
    });
    if (error) return jsonError('The order could not be updated.', 409);

    if (body.status === 'verified') {
      const client = getAdminServiceClient();
      const { data, error: orderError } = await client
        .from('orders')
        .select(`
          order_reference,
          total_amount,
          tshirt_size,
          program,
          drive_tag,
          profiles(first_name, last_name, usn, email, phone, department, year_of_study),
          order_items(chapters(name))
        `)
        .eq('id', id)
        .single();
      const orderData = data as RegistrationOrder | null;

      if (!orderError && orderData && orderData.profiles) {
        const profile = orderData.profiles;
        const chapters = (orderData.order_items ?? [])
          .map((item) => item.chapters?.name)
          .filter((name): name is string => Boolean(name))
          .join(', ');

        // Await to ensure the sync finishes before the serverless function exits
        await appendRegistrationToSheet({
          firstName: profile.first_name ?? '',
          lastName: profile.last_name ?? '',
          email: profile.email ?? '',
          phone: profile.phone ?? '',
          usn: profile.usn ?? '',
          department: profile.department ?? '',
          year: profile.year_of_study ?? '',
          orderReference: orderData.order_reference,
          amount: Number(orderData.total_amount),
          tshirtSize: orderData.tshirt_size,
          program: orderData.program ?? '',
          driveTag: orderData.drive_tag ?? null,
          chapters,
        });
      }
    }

    return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return jsonError('The order could not be updated.', 503);
  }
}
