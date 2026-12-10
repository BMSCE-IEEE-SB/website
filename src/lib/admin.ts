import { chapterCode } from '@/data/site';
import { getLocalOrders, writeLocalOrders, type Order } from './auth';
import { DEMO_SETTINGS_KEY, loadPayee, loadPricing, programChapterPrice, readDemoSettings, type DemoSettings, type Pricing } from './pricing';
import { isDemoMode, supabase } from './supabase';
import { adminFetch } from './admin-api';

export type AdminIdentity = { id: string; email: string; role?: string };

export function canModifyMembership(admin?: AdminIdentity | null): boolean {
  if (!admin) return false;
  const role = (admin.role ?? 'admin').toLowerCase();
  return role !== 'sac' && role !== 'event-coordinator';
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

type Row = Order & {
  profiles?: { first_name?: string; last_name?: string; usn?: string; email?: string; department?: string; year_of_study?: string; phone?: string; ieee_member_id?: string; program?: string } | null;
  order_items?: { price_at_purchase: number; chapters: { name: string } | null }[];
};

/** Every application with student details, newest first. */
export async function fetchOrders(): Promise<Order[]> {
  if (isDemoMode()) return getLocalOrders();
  const { data, error } = await supabase
    .from('orders')
    .select('*, profiles:user_id (first_name, last_name, usn, email, department, year_of_study, phone, ieee_member_id, program), order_items(price_at_purchase, chapters(name))')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load applications: ${error.message}`);
  return ((data ?? []) as Row[]).map((o) => ({
    ...o,
    student_name: [o.profiles?.first_name, o.profiles?.last_name].filter(Boolean).join(' ').trim(),
    usn: o.profiles?.usn,
    email: o.profiles?.email,
    department: o.profiles?.department,
    year_of_study: o.profiles?.year_of_study,
    phone: o.profiles?.phone,
    ieee_member_id: o.profiles?.ieee_member_id,
    chapters: (o.order_items ?? []).map((i) => i.chapters?.name).filter((n): n is string => Boolean(n)),
    items_total: (o.order_items ?? []).reduce((s, i) => s + Number(i.price_at_purchase ?? 0), 0),
  }));
}

function patchDemo(ids: string[], patch: (o: Order) => Order) {
  const set = new Set(ids);
  writeLocalOrders(getLocalOrders().map((o) => (set.has(o.id) ? patch(o) : o)));
}

const labelFor = (list: Order[]) => (list.length === 1 ? `${list[0].order_reference}${list[0].student_name ? ` (${list[0].student_name})` : ''}` : `${list.length} applications`);

export async function verifyOrders(list: Order[], admin: AdminIdentity) {
  if (!canModifyMembership(admin)) {
    throw new Error('SAC administrators do not have permission to verify membership applications.');
  }
  const ids = list.map((o) => o.id);
  const now = new Date().toISOString();
  if (isDemoMode()) {
    patchDemo(ids, (o) => ({ ...o, status: 'verified', verified_at: now, rejection_reason: undefined }));
  } else {
    for (const o of list) {
      const res = await adminFetch(`/api/admin/orders/${o.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'verified' }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to verify order ${o.order_reference}`);
      }
    }
  }
  await logActivity(admin, 'verified', labelFor(list));
}

export async function rejectOrders(list: Order[], reason: string, admin: AdminIdentity) {
  if (!canModifyMembership(admin)) {
    throw new Error('SAC administrators do not have permission to reject membership applications.');
  }
  const ids = list.map((o) => o.id);
  if (isDemoMode()) {
    patchDemo(ids, (o) => ({ ...o, status: 'rejected', verified_at: undefined, rejection_reason: reason }));
  } else {
    for (const o of list) {
      const res = await adminFetch(`/api/admin/orders/${o.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'rejected', reason }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to reject order ${o.order_reference}`);
      }
    }
  }
  await logActivity(admin, 'rejected', labelFor(list), reason);
}

export async function saveNote(order: Order, note: string, admin: AdminIdentity) {
  if (!canModifyMembership(admin)) {
    throw new Error('SAC administrators do not have permission to edit application notes.');
  }
  const id = order.id;
  if (isDemoMode()) {
    patchDemo([id], (o) => ({ ...o, admin_note: note || undefined }));
    await logActivity(admin, 'added a note to', labelFor([order]), note.slice(0, 120));
  } else {
    const res = await adminFetch(`/api/admin/orders/${id}/note`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: note || null }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to save note for ${order.order_reference}`);
    }
  }
}

export async function markCredentialsSent(list: Order[], sent: boolean, admin: AdminIdentity) {
  if (!canModifyMembership(admin)) {
    throw new Error('SAC administrators do not have permission to modify credential status.');
  }
  const ids = list.map((o) => o.id);
  const value = sent ? new Date().toISOString() : null;
  if (isDemoMode()) {
    patchDemo(ids, (o) => ({ ...o, credentials_sent_at: value ?? undefined }));
    await logActivity(admin, sent ? 'marked IEEE credentials sent for' : 'unmarked credentials for', list.length === 1 ? labelFor(list) : `${list.length} members`);
  } else {
    const res = await adminFetch(`/api/admin/orders/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderIds: ids, sent }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to update credentials status.`);
    }
  }
}

export async function saveIeeeId(order: Order, ieeeId: string, admin: AdminIdentity) {
  if (!canModifyMembership(admin)) {
    throw new Error('SAC administrators do not have permission to update IEEE member IDs.');
  }
  if (isDemoMode()) {
    patchDemo([order.id], (o) => ({ ...o, ieee_member_id: ieeeId || undefined }));
    await logActivity(admin, 'set the IEEE member ID for', labelFor([order]), ieeeId || 'cleared');
  } else {
    const res = await adminFetch(`/api/admin/orders/${order.id}/ieee-id`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ieeeId: ieeeId || null }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to save IEEE ID for ${order.order_reference}`);
    }
  }
}

/** Asks the server to generate and email the official PDF receipt. */
export async function sendReceipt(order: Order) {
  if (isDemoMode()) return false;
  const res = await adminFetch('/api/send-receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: order.id }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to send receipt');
  }
  return true;
}

// ---------------------------------------------------------------------------
// Review flags: things a treasurer should double-check before verifying
// ---------------------------------------------------------------------------

export type Flag = { kind: 'duplicate-utr' | 'amount' | 'repeat-student'; text: string };

export function computeFlags(orders: Order[], pricing: Pricing | null): Map<string, Flag[]> {
  const flags = new Map<string, Flag[]>();
  const add = (id: string, f: Flag) => flags.set(id, [...(flags.get(id) ?? []), f]);

  const byUtr = new Map<string, Order[]>();
  const byUsn = new Map<string, Order[]>();
  for (const o of orders) {
    if (o.utr_reference) byUtr.set(o.utr_reference, [...(byUtr.get(o.utr_reference) ?? []), o]);
    if (o.usn && o.status !== 'rejected' && Number(o.base_fee) > 0) {
      byUsn.set(o.usn.toUpperCase(), [...(byUsn.get(o.usn.toUpperCase()) ?? []), o]);
    }
  }
  for (const [utr, list] of byUtr) {
    if (list.length < 2) continue;
    for (const o of list) {
      const others = list.filter((x) => x.id !== o.id).map((x) => x.order_reference).join(', ');
      add(o.id, { kind: 'duplicate-utr', text: `UTR ${utr} is also used on ${others}.` });
    }
  }
  for (const list of byUsn.values()) {
    if (list.length < 2) continue;
    for (const o of list) add(o.id, { kind: 'repeat-student', text: `This USN has ${list.length} active applications.` });
  }
  const priceByCode = pricing ? new Map(pricing.chapters.map((c) => [c.code, c])) : null;
  for (const o of orders) {
    let expected: number | null = null;
    if (typeof o.items_total === 'number') {
      expected = Number(o.base_fee) + o.items_total;
    } else if (priceByCode) {
      // Demo-mode fallback where order_items snapshots aren't stored.
      expected = Number(o.base_fee) + (o.chapters ?? []).reduce((s, n) => {
        const c = priceByCode.get(chapterCode(n));
        return s + (c ? programChapterPrice(c, o.program) : 0);
      }, 0);
    }
    if (expected !== null && Math.round(expected) !== Math.round(Number(o.total_amount))) {
      add(o.id, { kind: 'amount', text: `Paid ₹${o.total_amount}, but base fee plus chapters comes to ₹${expected}.` });
    }
  }
  return flags;
}

// ---------------------------------------------------------------------------
// Activity log
// ---------------------------------------------------------------------------

export type Activity = { id: string; admin_email: string; action: string; target: string; details?: string; created_at: string };
const ACTIVITY_KEY = 'bmsce_demo_activity';

export async function logActivity(admin: AdminIdentity, action: string, target: string, details?: string) {
  const entry = { admin_email: admin.email, action, target, details, created_at: new Date().toISOString() };
  if (isDemoMode()) {
    try {
      const list: Activity[] = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || '[]');
      localStorage.setItem(ACTIVITY_KEY, JSON.stringify([{ id: crypto.randomUUID(), ...entry }, ...list].slice(0, 300)));
    } catch {}
    return;
  }
  // Logging must never block the actual action.
  await supabase.from('admin_activity').insert({ admin_id: admin.id, ...entry }).then(() => {}, () => {});
}

export async function fetchActivity(limit = 100): Promise<Activity[]> {
  if (isDemoMode()) {
    try {
      return (JSON.parse(localStorage.getItem(ACTIVITY_KEY) || '[]') as Activity[]).slice(0, limit);
    } catch {
      return [];
    }
  }
  const { data } = await supabase.from('admin_activity').select('*').order('created_at', { ascending: false }).limit(limit);
  return (data ?? []) as Activity[];
}

// ---------------------------------------------------------------------------
// Settings: fees and payment details
// ---------------------------------------------------------------------------

export type Settings = {
  baseFee: number;
  pgBaseFee: number;
  vpa: string;
  payeeName: string;
  driveYear?: number;
  driveTag?: string;
  isDriveOpen?: boolean;
  treasurerName?: string;
  treasurerRole?: string;
  treasurerPhone?: string;
  signatureUrl?: string;
  chapters: { id: string; code: string; name: string; price: number; pgPrice: number; is_active?: boolean }[];
};

export async function loadSettings(): Promise<Settings> {
  if (isDemoMode()) {
    const [pricing, payee] = await Promise.all([loadPricing(), loadPayee()]);
    const demo = readDemoSettings();
    return {
      baseFee: pricing.baseFee,
      pgBaseFee: pricing.pgBaseFee,
      vpa: payee.vpa,
      payeeName: payee.name,
      driveYear: demo?.driveYear ?? pricing.driveYear ?? new Date().getFullYear(),
      driveTag: demo?.driveTag ?? 'md-2',
      isDriveOpen: demo?.isDriveOpen ?? pricing.isDriveOpen ?? false,
      treasurerName: 'Branch Treasurer',
      treasurerRole: 'Treasurer',
      treasurerPhone: demo?.treasurerPhone ?? payee.phone ?? '+91 98765 43210',
      chapters: pricing.chapters.map((c) => ({ id: c.id, code: c.code, name: c.name, price: c.price, pgPrice: c.pgPrice })),
    };
  }
  const res = await adminFetch('/api/admin/settings');
  const result = await res.json().catch(() => null);
  if (!res.ok) throw new Error(result?.error || 'Could not load membership settings.');
  const { settings, chapters } = result ?? {};
  if (!settings || !Array.isArray(chapters)) throw new Error('Membership settings are incomplete.');
  return {
    baseFee: Number(settings.base_fee),
    pgBaseFee: Number(settings.pg_base_fee ?? settings.base_fee),
    vpa: settings.payee_vpa ?? '',
    payeeName: settings.payee_name ?? '',
    driveYear: Number(settings.drive_year ?? new Date().getFullYear()),
    driveTag: settings.drive_tag ?? 'md-2',
    isDriveOpen: settings.is_drive_open ?? false,
    treasurerName: settings.treasurer_name ?? 'Branch Treasurer',
    treasurerRole: settings.treasurer_role ?? 'Treasurer',
    treasurerPhone: settings.treasurer_phone ?? '',
    signatureUrl: settings.signature_url ?? '',
    chapters: chapters.map((c: { id: string; code: string; name: string; price: number | string; pg_price?: number | string; is_active?: boolean }) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      price: Number(c.price),
      pgPrice: Number(c.pg_price ?? c.price),
      is_active: c.is_active ?? true,
    })),
  };
}

export async function saveSettings(next: Settings, admin: AdminIdentity) {
  if (!canModifyMembership(admin)) {
    throw new Error('SAC administrators do not have permission to modify membership settings.');
  }
  if (isDemoMode()) {
    const demo: DemoSettings = {
      baseFee: next.baseFee,
      pgBaseFee: next.pgBaseFee,
      vpa: next.vpa,
      payeeName: next.payeeName,
      treasurerPhone: next.treasurerPhone,
      driveYear: next.driveYear,
      driveTag: next.driveTag,
      isDriveOpen: next.isDriveOpen ?? false,
      prices: Object.fromEntries(next.chapters.map((c) => [c.id, c.price])),
      pgPrices: Object.fromEntries(next.chapters.map((c) => [c.id, c.pgPrice])),
    };
    localStorage.setItem(DEMO_SETTINGS_KEY, JSON.stringify(demo));
  } else {
    const res = await adminFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: {
          base_fee: next.baseFee,
          pg_base_fee: next.pgBaseFee,
          payee_vpa: next.vpa,
          payee_name: next.payeeName,
          drive_year: next.driveYear ?? new Date().getFullYear(),
          drive_tag: (next.driveTag ?? 'md-2').trim(),
          is_drive_open: next.isDriveOpen ?? false,
          treasurer_name: next.treasurerName || 'Treasurer',
          treasurer_role: next.treasurerRole || 'Branch Treasurer',
          treasurer_phone: next.treasurerPhone || '',
        },
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save settings.');
    }
    for (const c of next.chapters) {
      const chRes = await adminFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapter: {
            id: c.id,
            name: c.name,
            price: c.price,
            pg_price: c.pgPrice,
            is_active: c.is_active ?? true,
          },
        }),
      });
      if (!chRes.ok) {
        const err = await chRes.json().catch(() => ({}));
        throw new Error(err.error || `Failed to save chapter ${c.name}.`);
      }
    }
  }
  await logActivity(admin, 'updated settings', 'fees & payment', `Base ₹${next.baseFee}, UPI ${next.vpa}`);
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

const csvCell = (v: unknown) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formulas
  return `"${s.replace(/"/g, '""')}"`;
};

export function downloadCsv(filename: string, header: string[], rows: unknown[][]) {
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
