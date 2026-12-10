/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getAdminServiceClient: vi.fn(),
}));

vi.mock('@/lib/server/supabase-admin', async () => {
  const actual = await vi.importActual<typeof import('@/lib/server/supabase-admin')>('@/lib/server/supabase-admin');
  return {
    ...actual,
    requireUser: mocks.requireUser,
    getAdminServiceClient: mocks.getAdminServiceClient,
  };
});

import * as intentRoute from '../intent/route';
import * as submitRoute from '../submit/route';

const USER = { id: '11111111-1111-4111-8111-111111111111', email: 'test@bmsce.ac.in' };
const CHAPTER_ID = '22222222-2222-4222-8222-222222222222';
const INTENT_ID = '33333333-3333-4333-8333-333333333333';

describe('Add-on chapters checkout APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue(USER);
  });

  it('POST /api/checkout/intent forwards p_is_addon=true to create_checkout_intent', async () => {
    const rpc = vi.fn(async () => ({
      data: { id: INTENT_ID, base_fee: 0, total_amount: 370, order_reference: 'BMSCE-ADDON1' },
      error: null,
    }));
    mocks.getAdminServiceClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: { program: 'UG', department: 'CSE', year_of_study: '2' }, error: null }),
          }),
        }),
      }),
      rpc,
    } as any);

    const res = await intentRoute.POST(
      new Request('http://localhost/api/checkout/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterIds: [CHAPTER_ID], isAddon: true }),
      }),
    );

    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith('create_checkout_intent', {
      p_user_id: USER.id,
      p_chapter_ids: [CHAPTER_ID],
      p_program: 'UG',
      p_is_addon: true,
    });
  });

  it('POST /api/checkout/submit allows null tshirtSize when intent base_fee is 0 (add-on)', async () => {
    const rpc = vi.fn(async () => ({ data: '44444444-4444-4444-8444-444444444444', error: null }));
    mocks.getAdminServiceClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  order_reference: 'BMSCE-ADDON1',
                  base_fee: 0,
                  expires_at: new Date(Date.now() + 60_000).toISOString(),
                  submitted_order_id: null,
                },
                error: null,
              }),
            }),
          }),
        }),
      }),
      rpc,
    } as any);

    const res = await submitRoute.POST(
      new Request('http://localhost/api/checkout/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intentId: INTENT_ID, paymentMethod: 'CASH', tshirtSize: null }),
      }),
    );

    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith('submit_checkout_intent', {
      p_user_id: USER.id,
      p_intent_id: INTENT_ID,
      p_proof_path: null,
      p_utr: null,
      p_tshirt_size: null,
      p_payment_method: 'CASH',
    });
  });

  it('POST /api/checkout/submit rejects null tshirtSize when intent base_fee > 0', async () => {
    const rpc = vi.fn();
    mocks.getAdminServiceClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  order_reference: 'BMSCE-BASE01',
                  base_fee: 1850,
                  expires_at: new Date(Date.now() + 60_000).toISOString(),
                  submitted_order_id: null,
                },
                error: null,
              }),
            }),
          }),
        }),
      }),
      rpc,
    } as any);

    const res = await submitRoute.POST(
      new Request('http://localhost/api/checkout/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intentId: INTENT_ID, paymentMethod: 'CASH', tshirtSize: null }),
      }),
    );

    expect(res.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
});
