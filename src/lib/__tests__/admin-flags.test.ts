import { describe, expect, it } from 'vitest';
import { computeFlags } from '@/lib/admin';
import type { Order } from '@/lib/auth';
import type { Pricing } from '@/lib/pricing';

const PRICING: Pricing = {
  baseFee: 1850,
  pgBaseFee: 3400,
  chapters: [
    { id: 'cs-id', name: 'IEEE Computer Society', code: 'CS', price: 490, pgPrice: 965 },
    { id: 'pes-id', name: 'IEEE Power & Energy Society', code: 'PES', price: 65, pgPrice: 125 },
  ],
};

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'ord-1',
    user_id: 'usr-1',
    program: 'UG',
    base_fee: 1850,
    total_amount: 1850,
    order_reference: 'BMSCE-TEST1',
    status: 'verified',
    created_at: '2026-10-18T10:00:00Z',
    chapters: ['IEEE Computer Society'],
    usn: '1BM25CS001',
    ...overrides,
  };
}

describe('computeFlags', () => {
  it('uses snapshotted items_total so historical orders are not flagged when chapter prices change', () => {
    const order = makeOrder({ total_amount: 1850, items_total: 0 });
    const flags = computeFlags([order], PRICING);
    expect(flags.get(order.id)).toBeUndefined();
  });

  it('flags genuine amount mismatches against snapshotted items_total', () => {
    const order = makeOrder({ total_amount: 1850, items_total: 65 });
    const flags = computeFlags([order], PRICING);
    expect(flags.get(order.id)).toEqual([
      { kind: 'amount', text: 'Paid ₹1850, but base fee plus chapters comes to ₹1915.' },
    ]);
  });

  it('falls back to live pricing.chapters in demo mode when items_total is absent', () => {
    const order = makeOrder({ total_amount: 1850, items_total: undefined });
    const flags = computeFlags([order], PRICING);
    expect(flags.get(order.id)).toEqual([
      { kind: 'amount', text: 'Paid ₹1850, but base fee plus chapters comes to ₹2340.' },
    ]);
  });

  it('does not flag base_fee=0 add-on orders as repeat-student', () => {
    const base = makeOrder({ id: 'ord-base', base_fee: 1850, total_amount: 1850, items_total: 0 });
    const addon = makeOrder({
      id: 'ord-addon',
      base_fee: 0,
      total_amount: 65,
      items_total: 65,
      chapters: ['IEEE Power & Energy Society'],
    });
    const flags = computeFlags([base, addon], PRICING);
    expect(flags.get(base.id)).toBeUndefined();
    expect(flags.get(addon.id)).toBeUndefined();
  });
});
