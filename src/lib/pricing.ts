import { FALLBACK_BASE_FEE, FALLBACK_CART_CHAPTERS, FALLBACK_PG_BASE_FEE } from '@/data/site';
import type { CartChapter } from './cart';
import { isDemoMode, supabase } from './supabase';

export type ChapterPricing = CartChapter & { pgPrice: number };
export type Pricing = { baseFee: number; pgBaseFee: number; isDriveOpen?: boolean; driveYear?: number; chapters: ChapterPricing[] };
export type Payee = { vpa: string; name: string; phone?: string };

/** Registration program. Each program has its own base fee and chapter prices, set in admin settings. */
export type Program = 'UG' | 'PG';
export const PROGRAM_LABELS: Record<Program, string> = { UG: 'Undergraduate', PG: 'Postgraduate' };

export function programOf(value?: string | null): Program {
  return value === 'PG' ? 'PG' : 'UG';
}

/** Base fee for the given program. */
export function programBaseFee(pricing: Pricing, program?: string | null): number {
  return program === 'PG' ? pricing.pgBaseFee : pricing.baseFee;
}

/** Chapter price for the given program. */
export function programChapterPrice(chapter: { price: number; pgPrice?: number | null }, program?: string | null): number {
  if (program === 'PG' && Number.isFinite(Number(chapter.pgPrice))) return Number(chapter.pgPrice);
  return chapter.price;
}

/** Pricing with the given program's fees resolved into plain cart chapters. */
export function resolveProgramPricing(pricing: Pricing, program?: string | null): { baseFee: number; chapters: CartChapter[] } {
  return {
    baseFee: programBaseFee(pricing, program),
    chapters: pricing.chapters.map((c) => ({ id: c.id, name: c.name, code: c.code, price: programChapterPrice(c, program) })),
  };
}

export const FALLBACK_PAYEE: Payee = { vpa: 'neharamiah2006@oksbi', name: 'Neha R', phone: '6385525264' };

/** Demo-mode settings saved from /admin/settings. */
export type DemoSettings = {
  baseFee: number;
  pgBaseFee: number;
  vpa: string;
  payeeName: string;
  treasurerPhone?: string;
  driveYear?: number;
  driveTag?: string;
  isDriveOpen?: boolean;
  prices: Record<string, number>;
  pgPrices: Record<string, number>;
};
export const DEMO_SETTINGS_KEY = 'bmsce_demo_settings';

export function readDemoSettings(): DemoSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(DEMO_SETTINGS_KEY);
    return raw ? (JSON.parse(raw) as DemoSettings) : null;
  } catch {
    return null;
  }
}

/**
 * Check whether the membership drive is currently open.
 * The database row (`membership_config.is_drive_open`, toggled in
 * Admin → Fees & settings) is the single source of truth; demo mode uses the
 * demo setting instead. Fails closed (false) on any error or missing row.
 */
export async function loadDriveStatus(): Promise<boolean> {
  if (isDemoMode()) {
    const demo = readDemoSettings();
    return demo?.isDriveOpen ?? false;
  }
  try {
    const { data, error } = await supabase
      .from('membership_config')
      .select('is_drive_open')
      .eq('id', 1)
      .maybeSingle();
    if (error || !data) return false;
    return Boolean(data.is_drive_open);
  } catch {
    return false;
  }
}

/** Drive year shown in "drive has ended" copy. Single source: the admin
 *  settings field (`membership_config.drive_year`); demo uses the demo
 *  setting. Falls back to the current calendar year on any error. */
export async function loadDriveYear(): Promise<number> {
  if (isDemoMode()) {
    const demo = readDemoSettings();
    return demo?.driveYear ?? new Date().getFullYear();
  }
  try {
    const { data, error } = await supabase
      .from('membership_config')
      .select('drive_year')
      .eq('id', 1)
      .maybeSingle();
    if (error || !data?.drive_year) return new Date().getFullYear();
    return Number(data.drive_year);
  } catch {
    return new Date().getFullYear();
  }
}

export const SENSORS_COUNCIL_UUID = '00000000-0000-0000-0000-00000000005c';
export const SENSORS_COUNCIL_CHAPTER: ChapterPricing = {
  id: SENSORS_COUNCIL_UUID,
  name: 'IEEE Sensors Council',
  code: 'SC',
  price: 0,
  pgPrice: 0,
};

/** Base fee and chapter prices per program: from Supabase in live mode, sample (or admin-edited) prices in demo mode. */
export async function loadPricing(): Promise<Pricing> {
  if (isDemoMode()) {
    const o = readDemoSettings();
    return {
      baseFee: o?.baseFee ?? FALLBACK_BASE_FEE,
      pgBaseFee: o?.pgBaseFee ?? FALLBACK_PG_BASE_FEE,
      isDriveOpen: o?.isDriveOpen ?? false,
      driveYear: o?.driveYear ?? new Date().getFullYear(),
      chapters: FALLBACK_CART_CHAPTERS.map((c) => ({
        ...c,
        price: o?.prices[c.id] ?? c.price,
        pgPrice: o?.pgPrices?.[c.id] ?? c.pgPrice,
      })),
    };
  }
  const [chaptersRes, configRes] = await Promise.all([
    supabase.from('chapters').select('id, name, code, price, pg_price').eq('is_active', true).order('display_order'),
    supabase.from('membership_config').select('base_fee, pg_base_fee, is_drive_open, drive_year').eq('id', 1).maybeSingle(),
  ]);
  if (chaptersRes.error || configRes.error || !configRes.data) {
    throw new Error('Membership pricing is not available right now. Please try again later or contact the branch.');
  }
  const list: ChapterPricing[] = (chaptersRes.data ?? []).map((c) => ({ id: c.id, name: c.name, code: c.code, price: Number(c.price), pgPrice: Number(c.pg_price ?? c.price) }));
  if (!list.some((c) => c.code === 'SC')) {
    const ssitIndex = list.findIndex((c) => c.code === 'SSIT');
    if (ssitIndex >= 0) {
      list.splice(ssitIndex, 0, SENSORS_COUNCIL_CHAPTER);
    } else {
      list.push(SENSORS_COUNCIL_CHAPTER);
    }
  }
  return {
    baseFee: Number(configRes.data.base_fee),
    pgBaseFee: Number(configRes.data.pg_base_fee ?? configRes.data.base_fee),
    isDriveOpen: Boolean(configRes.data.is_drive_open),
    driveYear: configRes.data.drive_year ? Number(configRes.data.drive_year) : new Date().getFullYear(),
    chapters: list,
  };
}

/** Who students pay: the UPI ID, payee name, and treasurer contact phone shown at checkout. */
export async function loadPayee(): Promise<Payee> {
  if (isDemoMode()) {
    const o = readDemoSettings();
    return { vpa: o?.vpa || FALLBACK_PAYEE.vpa, name: o?.payeeName || FALLBACK_PAYEE.name, phone: o?.treasurerPhone || FALLBACK_PAYEE.phone };
  }
  const { data } = await supabase.from('membership_config').select('payee_vpa, payee_name, treasurer_phone').eq('id', 1).maybeSingle();
  return { vpa: data?.payee_vpa || FALLBACK_PAYEE.vpa, name: data?.payee_name || FALLBACK_PAYEE.name, phone: data?.treasurer_phone || FALLBACK_PAYEE.phone };
}
