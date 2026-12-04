import { describe, expect, it } from "vitest";
import { buildIcs, escapeIcsText, parseEventDate, parseTimeRange } from "../ics";

describe("parseEventDate", () => {
  it("parses common formats", () => {
    expect(parseEventDate("2026-12-11")).toEqual({ y: 2026, m: 12, d: 11 });
    expect(parseEventDate("11 Dec 2026")).toEqual({ y: 2026, m: 12, d: 11 });
    expect(parseEventDate("December 11th 2026")).toEqual({ y: 2026, m: 12, d: 11 });
    expect(parseEventDate("Fri, Dec 11")).toEqual({ y: 2026, m: 12, d: 11 });
  });
  it("rejects junk", () => {
    expect(parseEventDate("TBA")).toBeNull();
    expect(parseEventDate("")).toBeNull();
    expect(parseEventDate("2026-02-31")).toBeNull();
  });
});

describe("parseTimeRange", () => {
  it("parses ranges", () => {
    expect(parseTimeRange("2:00 PM - 5:00 PM")).toEqual({ start: 840, end: 1020 });
    expect(parseTimeRange("2 - 5 PM")).toEqual({ start: 840, end: 1020 });
    expect(parseTimeRange("11 - 1 PM")).toEqual({ start: 660, end: 780 });
    expect(parseTimeRange("14:00-17:00")).toEqual({ start: 840, end: 1020 });
    expect(parseTimeRange("10:30 AM")).toEqual({ start: 630, end: 690 });
  });
  it("returns null for unparseable", () => {
    expect(parseTimeRange("TBA")).toBeNull();
    expect(parseTimeRange("")).toBeNull();
    expect(parseTimeRange("Day 2")).toBeNull();
  });
});

describe("buildIcs", () => {
  const now = new Date(Date.UTC(2026, 11, 4, 10, 0, 0));
  it("builds a timed IST event", () => {
    const ics = buildIcs({ uid: "r1", title: "A, B; C", date: "2026-12-11", time: "2:00 PM - 5:00 PM", location: "Hall", now })!;
    expect(ics).toContain("DTSTART;TZID=Asia/Kolkata:20261211T140000");
    expect(ics).toContain("DTEND;TZID=Asia/Kolkata:20261211T170000");
    expect(ics).toContain("SUMMARY:A\\, B\; C");
    expect(ics).toContain("DTSTAMP:20261204T100000Z");
    expect(ics.endsWith("\r\n")).toBe(true);
  });
  it("falls back to all-day", () => {
    const ics = buildIcs({ uid: "r1", title: "T", date: "2026-12-31", time: "TBA", now })!;
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
  });
  it("returns null without a date", () => {
    expect(buildIcs({ uid: "x", title: "T", date: "", now })).toBeNull();
  });
  it("escapes newlines and backslashes", () => {
    expect(escapeIcsText("a\\b\nc")).toBe("a\\\\b\\nc");
  });
});
