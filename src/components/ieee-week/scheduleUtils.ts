import type { RegisterableEvent } from "./RegistrationDrawer";

export type WeekEvent = RegisterableEvent & {
  category?: string;
  time?: string;
  description?: string;
};

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};
const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export interface ParsedDay {
  /** sortable key, e.g. 20261211 */
  key: number;
  /** "Dec 11" */
  label: string;
  /** "Fri" */
  weekday: string;
  /** "Friday" */
  weekdayLong: string;
  /** Day of month, e.g. 11 */
  date: number;
  /** "Dec" */
  month: string;
}

/** Defensive date parse: handles 2026-12-11, 11 Dec 2026, Dec 11, December 11th 2026. */
export function parseDay(raw?: string | null): ParsedDay | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  let y = 2026;
  let m = 0;
  let d = 0;
  let r: RegExpMatchArray | null;
  if ((r = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) {
    y = +r[1]; m = +r[2]; d = +r[3];
  } else if ((r = s.match(/(\d{1,2})(?:st|nd|rd|th)?[\s,-]+([A-Za-z]{3,})\.?(?:[\s,-]+(\d{4}))?/))) {
    m = MONTHS[r[2].slice(0, 3).toLowerCase()] ?? 0; d = +r[1]; if (r[3]) y = +r[3];
  } else if ((r = s.match(/([A-Za-z]{3,})\.?[\s,-]+(\d{1,2})(?:st|nd|rd|th)?(?:[\s,-]+(\d{4}))?/))) {
    m = MONTHS[r[1].slice(0, 3).toLowerCase()] ?? 0; d = +r[2]; if (r[3]) y = +r[3];
  }
  if (!m || !d || d > 31) return null;
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return {
    key: y * 10000 + m * 100 + d,
    label: `${MONTH_LABELS[m - 1]} ${d}`,
    weekday: WEEKDAYS[wd],
    weekdayLong: WEEKDAYS_LONG[wd],
    date: d,
    month: MONTH_LABELS[m - 1],
  };
}

/** Minutes from midnight for the first time in strings like "2:00 PM - 5:00 PM"; unknown sorts last. */
export function timeMinutes(raw?: string | null): number {
  const r = String(raw ?? "").match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!r) return 24 * 60;
  let h = +r[1];
  const min = r[2] ? +r[2] : 0;
  const ap = r[3]?.toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  return h * 60 + min;
}

export interface DayGroup {
  id: string;
  day: ParsedDay | null;
  events: WeekEvent[];
}

export function groupByDay(events: WeekEvent[]): DayGroup[] {
  const map = new Map<number, DayGroup>();
  const tba: DayGroup = { id: "tba", day: null, events: [] };
  for (const ev of events) {
    const day = parseDay(ev.date);
    if (!day) {
      tba.events.push(ev);
      continue;
    }
    let g = map.get(day.key);
    if (!g) {
      g = { id: String(day.key), day, events: [] };
      map.set(day.key, g);
    }
    g.events.push(ev);
  }
  const groups = [...map.values()].sort((a, b) => a.day!.key - b.day!.key);
  for (const g of groups) g.events.sort((a, b) => timeMinutes(a.time) - timeMinutes(b.time));
  if (tba.events.length) groups.push(tba);
  return groups;
}

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export interface PriceInfo {
  main: string;
  ieee: string | null;
  free: boolean;
}

export function priceInfo(ev: WeekEvent): PriceInfo {
  const cost = num(ev.registration_cost);
  const ieee = num(ev.ieee_registration_cost);
  if (cost === null && ieee === null) return { main: "TBA", ieee: null, free: false };
  const main = cost ?? ieee ?? 0;
  const fmt = (n: number) => (n === 0 ? "Free" : `₹${n}`);
  return {
    main: fmt(main),
    ieee: ieee !== null && cost !== null && ieee !== cost ? `IEEE ${fmt(ieee)}` : null,
    free: main === 0,
  };
}

/** Teaser entries with no date and no venue (e.g. Hacker Town) cannot be registered yet. */
export const isRegisterable = (ev: WeekEvent) => Boolean(parseDay(ev.date) || ev.venue?.trim());

/** "Thursday, Dec 10" ("Thu, Dec 10" when short), as the schedule shows it; text it cannot read is shown as entered. */
export function dateLabel(raw?: string | null, short = false): string {
  const d = parseDay(raw);
  return d ? `${short ? d.weekday : d.weekdayLong}, ${d.month} ${d.date}` : String(raw ?? "").trim();
}

/** Registration deadline in India time, e.g. "9 Dec, 6:00 pm"; empty when missing or unreadable. */
export function deadlineLabel(iso?: string | null): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "";
  return new Date(t).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

/** Drops the "(Fee: …)" note some descriptions carry; the fee has its own field (the schedule drops it too). */
export function cleanDescription(raw?: string | null): string {
  return String(raw ?? "").replace(/\s*\(Fee:[^)]*\)/gi, "").trim();
}
