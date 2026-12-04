"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarPlus, Check, Copy, Download } from "lucide-react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { confetti } from "@/lib/confetti";
import { buildIcs, parseEventDate } from "@/lib/ics";
import { haptic, prefersReducedMotion } from "./motion";
import "./motion.css";
import "./TicketConfirmation.css";

export interface TicketEvent {
  id: string;
  title: string;
  chapter: string;
  date: string;
  time: string;
  venue: string;
}

interface Props {
  event: TicketEvent;
  reference: string;
  attendee: string;
  teamSize: string;
  isPaid: boolean;
}

const QR_PX = 300;

function formatDate(raw: string): string {
  const d = parseEventDate(raw);
  if (!d) return raw.trim() || "To be announced";
  return new Date(Date.UTC(d.y, d.m - 1, d.d)).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "event";

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth || !cur) cur = test;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}...`).width > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last}...`;
    return kept;
  }
  return lines;
}

function renderTicketPng(
  qr: HTMLCanvasElement | null,
  p: { event: TicketEvent; reference: string; attendee: string; teamSize: string; dateLabel: string }
): Promise<Blob | null> {
  const W = 900;
  const H = 1380;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  const SANS = "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif";
  const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  const INK = "#1c040d";

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#14030a");
  bg.addColorStop(1, "#2a0a16");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const x = 60;
  const y = 70;
  const w = W - 120;
  const h = H - 140;
  const splitY = y + 830;
  const paper = ctx.createLinearGradient(x, y, x + w, y + h);
  paper.addColorStop(0, "#fbf5e3");
  paper.addColorStop(1, "#f2e7c6");
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 40);
  ctx.fill();
  ctx.restore();

  // Notches + perforation
  ctx.fillStyle = "#1c0710";
  for (const nx of [x, x + w]) {
    ctx.beginPath();
    ctx.arc(nx, splitY, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(28,4,13,0.3)";
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(x + 50, splitY);
  ctx.lineTo(x + w - 50, splitY);
  ctx.stroke();
  ctx.setLineDash([]);

  const px = x + 52;
  const innerW = w - 104;
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";

  ctx.globalAlpha = 0.6;
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText("IEEE WEEK 2026  -  BMSCE", px, y + 84);
  ctx.globalAlpha = 1;

  ctx.font = `800 62px ${SANS}`;
  const titleLines = wrapLines(ctx, p.event.title, innerW, 3);
  let ty = y + 160;
  for (const l of titleLines) {
    ctx.fillText(l, px, ty);
    ty += 70;
  }

  ctx.font = `700 24px ${SANS}`;
  const chip = p.event.chapter.toUpperCase();
  const chipW = Math.min(innerW, ctx.measureText(chip).width + 44);
  ctx.fillStyle = "#1c040d";
  ctx.beginPath();
  ctx.roundRect(px, ty - 22, chipW, 46, 23);
  ctx.fill();
  ctx.fillStyle = "#f4c44e";
  ctx.fillText(wrapLines(ctx, chip, chipW - 30, 1)[0] ?? "", px + 22, ty + 11);
  ty += 80;

  const drawField = (label: string, value: string, fx: number, fy: number, maxW: number, lines = 2) => {
    ctx.fillStyle = INK;
    ctx.globalAlpha = 0.55;
    ctx.font = `700 20px ${SANS}`;
    ctx.fillText(label.toUpperCase(), fx, fy);
    ctx.globalAlpha = 1;
    ctx.font = `700 32px ${SANS}`;
    const ls = wrapLines(ctx, value, maxW, lines);
    ls.forEach((l, i) => ctx.fillText(l, fx, fy + 42 + i * 40));
    return ls.length;
  };
  const colW = innerW / 2 - 12;
  const col2 = px + innerW / 2 + 12;
  let fy = Math.max(ty, y + 330);
  drawField("Date", p.dateLabel, px, fy, colW);
  drawField("Time", p.event.time || "To be announced", col2, fy, colW);
  fy += 120;
  drawField("Venue", p.event.venue || "To be announced", px, fy, innerW);
  fy += 120;
  drawField("Attendee", p.attendee || "Attendee", px, fy, colW);
  drawField("Team", Number(p.teamSize) > 1 ? `Team of ${p.teamSize}` : "Solo", col2, fy, colW, 1);

  // Stub
  const sy = splitY + 70;
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.55;
  ctx.font = `700 20px ${SANS}`;
  ctx.fillText("REFERENCE", px, sy + 10);
  ctx.globalAlpha = 1;
  ctx.font = `800 40px ${MONO}`;
  const refLines = wrapLines(ctx, p.reference, innerW - QR_PX - 60, 3);
  refLines.forEach((l, i) => ctx.fillText(l, px, sy + 66 + i * 50));
  ctx.globalAlpha = 0.6;
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText("Show this at check-in", px, sy + 66 + refLines.length * 50 + 20);
  ctx.globalAlpha = 1;

  if (qr) {
    const qx = x + w - 52 - QR_PX - 24;
    const qy = sy - 20;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(qx - 12, qy - 12, QR_PX + 24, QR_PX + 24, 20);
    ctx.fill();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, qx, qy, QR_PX, QR_PX);
    ctx.imageSmoothingEnabled = true;
  }

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

export default function TicketConfirmation({ event, reference, attendee, teamSize, isPaid }: Props) {
  const qrValue = `IEEEWEEK:${reference}:${event.id}`;
  const qrCanvasWrap = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const firedRef = useRef(false);
  const dateLabel = useMemo(() => formatDate(event.date), [event.date]);

  const ics = useMemo(
    () =>
      buildIcs({
        uid: `${reference}-${event.id}`,
        title: `${event.title} - IEEE Week 2026`,
        description: `Registration reference: ${reference}\nChapter: ${event.chapter}\nStatus: ${
          isPaid ? "pending payment verification" : "pending confirmation"
        }`,
        location: event.venue,
        date: event.date,
        time: event.time,
      }),
    [event, reference, isPaid]
  );

  // Tilt + foil glare: follows the finger/mouse on the ticket, and the phone's own tilt where the
  // browser exposes it without a permission prompt (Android). Writes CSS variables, no re-renders.
  const tiltRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = tiltRef.current;
    if (!el || prefersReducedMotion()) return;
    const clamp = (v: number, a: number) => Math.max(-a, Math.min(a, v));
    let raf = 0;
    let pending: { rx: number; ry: number; mx: number; my: number; foil: number } | null = null;
    const apply = (rx: number, ry: number, mx: number, my: number, foil: number) => {
      pending = { rx, ry, mx, my, foil };
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!pending) return;
        el.style.setProperty("--rx", `${pending.rx.toFixed(2)}deg`);
        el.style.setProperty("--ry", `${pending.ry.toFixed(2)}deg`);
        el.style.setProperty("--mx", `${pending.mx.toFixed(1)}%`);
        el.style.setProperty("--my", `${pending.my.toFixed(1)}%`);
        el.style.setProperty("--foil", pending.foil.toFixed(2));
      });
    };

    let pointerActive = false;
    let tiltActive = false;
    const onPointerMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const nx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const ny = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      pointerActive = true;
      el.classList.add("is-live");
      apply((0.5 - ny) * 14, (nx - 0.5) * 16, nx * 100, ny * 100, 1);
    };
    const onPointerEnd = () => {
      pointerActive = false;
      el.classList.remove("is-live");
      if (!tiltActive) apply(0, 0, 50, 30, 0);
    };

    let base: number | null = null;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (pointerActive || e.beta === null || e.gamma === null) return;
      if (base === null) base = e.beta;
      const ry = clamp(e.gamma / 2.5, 12);
      const rx = clamp(-(e.beta - base) / 2.5, 10);
      tiltActive = true;
      apply(rx, ry, 50 + ry * 4, 30 - rx * 3, 0.85);
    };
    const DOE = typeof window !== "undefined" ? (window as unknown as { DeviceOrientationEvent?: { requestPermission?: unknown } }).DeviceOrientationEvent : undefined;
    const orientationFree = !!DOE && typeof DOE.requestPermission !== "function";

    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerleave", onPointerEnd);
    el.addEventListener("pointercancel", onPointerEnd);
    el.addEventListener("pointerup", onPointerEnd);
    if (orientationFree) window.addEventListener("deviceorientation", onOrient);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerEnd);
      el.removeEventListener("pointercancel", onPointerEnd);
      el.removeEventListener("pointerup", onPointerEnd);
      if (orientationFree) window.removeEventListener("deviceorientation", onOrient);
    };
  }, []);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    const t = setTimeout(() => {
      confetti();
      haptic([12, 50, 24]);
    }, 380);
    return () => {
      clearTimeout(t);
      firedRef.current = false;
    };
  }, []);

  const copy = () => {
    haptic(10);
    navigator.clipboard?.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const addToCalendar = () => {
    if (!ics) return;
    haptic(10);
    triggerDownload(new Blob([ics], { type: "text/calendar;charset=utf-8" }), `ieee-week-${slug(event.title)}.ics`);
  };

  const saveTicket = async () => {
    if (saving) return;
    haptic(10);
    setSaving(true);
    try {
      const qr = qrCanvasWrap.current?.querySelector("canvas") ?? null;
      const blob = await renderTicketPng(qr, { event, reference, attendee, teamSize, dateLabel });
      if (blob) triggerDownload(blob, `ieee-week-ticket-${reference.replace(/[^A-Za-z0-9_-]+/g, "-")}.png`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="tc-wrap">
      <div className="tc-ticket" role="group" aria-label={`Ticket for ${event.title}`}>
        <div className="tc-tilt" ref={tiltRef}>
        <div className="tc-top">
          <div className="tc-kicker">IEEE Week 2026 · BMSCE</div>
          <h4 className="tc-title">{event.title}</h4>
          <span className="tc-chip">{event.chapter}</span>
          <div className="tc-fields">
            <div className="tc-field">
              <div className="tc-label">Date</div>
              <div className="tc-value">{dateLabel}</div>
            </div>
            <div className="tc-field">
              <div className="tc-label">Time</div>
              <div className="tc-value">{(event.time || "To be announced").replace(/\s*-\s*/, " – ")}</div>
            </div>
            <div className="tc-field tc-wide">
              <div className="tc-label">Venue</div>
              <div className="tc-value">{event.venue || "To be announced"}</div>
            </div>
            <div className="tc-field">
              <div className="tc-label">Attendee</div>
              <div className="tc-value">{attendee || "Attendee"}</div>
            </div>
            <div className="tc-field">
              <div className="tc-label">Team</div>
              <div className="tc-value">{Number(teamSize) > 1 ? `Team of ${teamSize}` : "Solo"}</div>
            </div>
          </div>
        </div>
        <div className="tc-perf" aria-hidden="true" />
        <div className="tc-bottom">
          <div style={{ minWidth: 0 }}>
            <div className="tc-ref-label">Reference</div>
            <div className="tc-ref">{reference}</div>
            <button type="button" className="tc-copy iw-press" onClick={copy} aria-label="Copy reference number">
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <div style={{ textAlign: "center" }}>
            <div className="tc-qr">
              <QRCodeSVG value={qrValue} size={92} bgColor="#ffffff" fgColor="#1c040d" level="M" marginSize={0} />
            </div>
            <div className="tc-scan">Scan at check-in</div>
          </div>
        </div>
        </div>
      </div>

      <div className="tc-actions">
        {ics ? (
          <button type="button" className="tc-btn iw-press" onClick={addToCalendar}>
            <CalendarPlus size={16} /> Add to calendar
          </button>
        ) : null}
        <button
          type="button"
          className="tc-btn tc-primary iw-press"
          onClick={saveTicket}
          disabled={saving}
          style={ics ? undefined : { gridColumn: "1 / -1" }}
        >
          <Download size={16} /> {saving ? "Saving..." : "Save ticket"}
        </button>
      </div>

      {/* Offscreen canvas QR used only to grab pixels for the PNG export. */}
      <div ref={qrCanvasWrap} aria-hidden="true" style={{ position: "absolute", left: -9999, top: 0, width: 0, height: 0, overflow: "hidden" }}>
        <QRCodeCanvas value={qrValue} size={QR_PX} bgColor="#ffffff" fgColor="#1c040d" level="M" marginSize={0} />
      </div>
    </div>
  );
}
