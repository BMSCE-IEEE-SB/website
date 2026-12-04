/** Defensive date/time parsing and iCalendar (.ics) generation for IEEE Week tickets. */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DEFAULT_YEAR = 2026;

export interface YMD {
  y: number;
  m: number;
  d: number;
}

/** Handles 2026-12-11, 11 Dec 2026, Dec 11, December 11th 2026, Fri, Dec 11. Year defaults to 2026. */
export function parseEventDate(raw?: string | null): YMD | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  let y: number, m: number, d: number;
  const iso = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    y = +iso[1];
    m = +iso[2];
    d = +iso[3];
  } else {
    const monthIdx = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase());
    const dm = s.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]{3,9})\.?,?\s*(\d{4})?/);
    const md = s.match(/([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?/);
    if (dm && monthIdx(dm[2]) >= 0) {
      d = +dm[1];
      m = monthIdx(dm[2]) + 1;
      y = dm[3] ? +dm[3] : DEFAULT_YEAR;
    } else if (md && monthIdx(md[1]) >= 0) {
      m = monthIdx(md[1]) + 1;
      d = +md[2];
      y = md[3] ? +md[3] : DEFAULT_YEAR;
    } else {
      return null;
    }
  }
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCMonth() !== m - 1) return null;
  return { y, m, d };
}

/** "2:00 PM - 5:00 PM", "2 - 5 PM", "14:00-17:00" => minutes from midnight. A single time gets a 60 min length. */
export function parseTimeRange(raw?: string | null): { start: number; end: number } | null {
  const s = String(raw ?? "");
  const loose = /(\d{1,2})(?::(\d{2}))?(?:\s*([ap])\.?m\.?)?/gi;
  const tokens: Array<{ h: number; min: number; ap: string | null; colon: boolean }> = [];
  let t: RegExpExecArray | null;
  while ((t = loose.exec(s)) && tokens.length < 2) {
    tokens.push({ h: +t[1], min: t[2] ? +t[2] : 0, ap: t[3] ? t[3].toLowerCase() : null, colon: Boolean(t[2]) });
  }
  if (!tokens.length) return null;
  const [a, b] = tokens;
  const to24 = (h: number, ap: string | null) => (ap === "p" && h < 12 ? h + 12 : ap === "a" && h === 12 ? 0 : h);
  const valid = (x: { h: number; min: number }) => x.min < 60 && x.h <= 24;
  if (!valid(a) || (b && !valid(b))) return null;
  const hasMarker = (x: { ap: string | null; colon: boolean }) => x.colon || x.ap !== null;
  if (!hasMarker(a) && !(b && b.ap)) return null;
  let start: number;
  let end: number;
  if (b) {
    const endMin = to24(b.h, b.ap) * 60 + b.min;
    const aAp = a.ap ?? b.ap;
    let startMin = to24(a.h, aAp) * 60 + a.min;
    if (!a.ap && b.ap && startMin > endMin) startMin = to24(a.h, b.ap === "p" ? "a" : "p") * 60 + a.min;
    start = startMin;
    end = endMin;
  } else {
    start = to24(a.h, a.ap) * 60 + a.min;
    end = start + 60;
  }
  if (start >= 24 * 60) return null;
  if (end <= start) end = start + 60;
  return { start, end: Math.min(end, 24 * 60 - 1) };
}

export function escapeIcsText(v: string): string {
  return v.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function foldLine(line: string): string {
  if (line.length <= 73) return line;
  const parts: string[] = [];
  let i = 0;
  while (i < line.length) {
    const size = i === 0 ? 73 : 72;
    parts.push(line.slice(i, i + size));
    i += size;
  }
  return parts.join("\r\n ");
}

const p2 = (n: number) => String(n).padStart(2, "0");
const ymd = (x: YMD) => `${x.y}${p2(x.m)}${p2(x.d)}`;
const hm = (min: number) => `${p2(Math.floor(min / 60))}${p2(min % 60)}00`;

export interface IcsInput {
  uid: string;
  title: string;
  description?: string;
  location?: string;
  date?: string | null;
  time?: string | null;
  now?: Date;
}

/** Returns null when the date cannot be parsed (no sensible event to create). */
export function buildIcs(input: IcsInput): string | null {
  const day = parseEventDate(input.date);
  if (!day) return null;
  const range = parseTimeRange(input.time);
  const now = input.now ?? new Date();
  const stamp = `${now.getUTCFullYear()}${p2(now.getUTCMonth() + 1)}${p2(now.getUTCDate())}T${p2(now.getUTCHours())}${p2(now.getUTCMinutes())}${p2(now.getUTCSeconds())}Z`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BMSCE IEEE//IEEE Week 2026//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  if (range) {
    lines.push(
      "BEGIN:VTIMEZONE",
      "TZID:Asia/Kolkata",
      "BEGIN:STANDARD",
      "DTSTART:19700101T000000",
      "TZOFFSETFROM:+0530",
      "TZOFFSETTO:+0530",
      "TZNAME:IST",
      "END:STANDARD",
      "END:VTIMEZONE"
    );
  }
  lines.push("BEGIN:VEVENT", `UID:${escapeIcsText(input.uid)}@bmsceieee.com`, `DTSTAMP:${stamp}`);
  if (range) {
    lines.push(
      `DTSTART;TZID=Asia/Kolkata:${ymd(day)}T${hm(range.start)}`,
      `DTEND;TZID=Asia/Kolkata:${ymd(day)}T${hm(range.end)}`
    );
  } else {
    const next = new Date(Date.UTC(day.y, day.m - 1, day.d + 1));
    lines.push(
      `DTSTART;VALUE=DATE:${ymd(day)}`,
      `DTEND;VALUE=DATE:${next.getUTCFullYear()}${p2(next.getUTCMonth() + 1)}${p2(next.getUTCDate())}`
    );
  }
  lines.push(`SUMMARY:${escapeIcsText(input.title)}`);
  if (input.location) lines.push(`LOCATION:${escapeIcsText(input.location)}`);
  if (input.description) lines.push(`DESCRIPTION:${escapeIcsText(input.description)}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
