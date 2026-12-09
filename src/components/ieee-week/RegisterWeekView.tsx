"use client";

import { NO_REGISTRATION_EVENTS } from "./noRegistration";
import { externalRegistrationUrl, openExternalRegistration } from "./externalRegistration";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Sparkles } from "lucide-react";
import MagicBento, { type MagicBentoItem } from "@/components/reactbits/MagicBento";
import Dither from "@/components/Dither";
import RegistrationDrawer, {
  type PaymentConfig,
  type RegisterableEvent,
} from "./RegistrationDrawer";
import { cleanDescription, dateLabel } from "./scheduleUtils";
import "./ieee-week.css";

const DitherCanvas = Dither as unknown as React.ComponentType<Record<string, unknown>>;
const IS_HACKER_TOWN = (title: string) => /hacker\s*town/i.test(title);

interface RegisterWeekViewProps {
  initialEvents?: RegisterableEvent[];
}

function parseRegistrationCost(rawCost: unknown): number {
  if (rawCost === null || rawCost === undefined || rawCost === "") return 0;
  const parsed = Number(rawCost);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function mapApiEvent(raw: Record<string, unknown>, idx: number): RegisterableEvent {
  return {
    id: String(raw.id ?? `week-${idx}`),
    title: String(raw.title ?? "IEEE Week Event"),
    chapter: String(raw.chapter ?? raw.track ?? "IEEE BMSCE"),
    track: String(raw.track ?? raw.chapter ?? "IEEE BMSCE"),
    day: raw.day ? String(raw.day) : undefined,
    date: raw.date ? String(raw.date) : undefined,
    venue: raw.venue ? String(raw.venue) : undefined,
    image: raw.image ? String(raw.image) : raw.poster_url ? String(raw.poster_url) : undefined,
    posterSrc: raw.posterSrc ? String(raw.posterSrc) : undefined,
    tagline: raw.tagline ? String(raw.tagline) : raw.description ? String(raw.description) : undefined,
    time: raw.time ? String(raw.time) : undefined,
    category: raw.category ? String(raw.category) : undefined,
    description: raw.description ? String(raw.description) : undefined,
    registration_url: raw.registration_url ? String(raw.registration_url) : undefined,
    registration_deadline: raw.registration_deadline ? String(raw.registration_deadline) : undefined,
    capacity: typeof raw.capacity === "number" ? raw.capacity : undefined,
    seats_left: typeof raw.seats_left === "number" ? raw.seats_left : undefined,
    registration_status:
      raw.registration_status === "closed" || raw.registration_status === "full"
        ? raw.registration_status
        : undefined,
    eligibility: raw.eligibility ? String(raw.eligibility) : undefined,
    prerequisites: raw.prerequisites ? String(raw.prerequisites) : undefined,
    rules: raw.rules ? String(raw.rules) : undefined,
    coordinators: Array.isArray(raw.coordinators) ? (raw.coordinators as string[]) : undefined,
    poc_contacts: Array.isArray(raw.poc_contacts)
      ? (raw.poc_contacts as NonNullable<RegisterableEvent["poc_contacts"]>)
      : undefined,
    registration_cost: parseRegistrationCost(raw.registration_cost),
    ieee_registration_cost: parseRegistrationCost(
      raw.ieee_registration_cost ?? raw.registration_cost
    ),
    upi_id: raw.upi_id ? String(raw.upi_id) : "neharamiah2006@oksbi",
    team_size_min: Math.max(1, Number(raw.team_size_min ?? 1) || 1),
    team_size_max: Math.max(1, Number(raw.team_size_max ?? 4) || 4),
  };
}

function orderWithHackerTownFirst(list: RegisterableEvent[]): RegisterableEvent[] {
  const htIndex = list.findIndex((ev) => IS_HACKER_TOWN(ev.title));
  if (htIndex <= 0) return list;
  const copy = [...list];
  const [ht] = copy.splice(htIndex, 1);
  return [ht, ...copy];
}

export default function RegisterWeekView({ initialEvents }: RegisterWeekViewProps) {
  const [events, setEvents] = useState<RegisterableEvent[]>(() =>
    initialEvents && initialEvents.length > 0 ? orderWithHackerTownFirst(initialEvents) : []
  );
  const [loading, setLoading] = useState(!initialEvents || initialEvents.length === 0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<RegisterableEvent | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | undefined>(undefined);
  const [columns, setColumns] = useState(3);

  // Responsive column count for MagicBento
  useEffect(() => {
    const updateCols = () => {
      const w = window.innerWidth;
      if (w < 640) setColumns(1);
      else if (w < 1024) setColumns(2);
      else setColumns(3);
    };
    updateCols();
    window.addEventListener("resize", updateCols, { passive: true });
    return () => window.removeEventListener("resize", updateCols);
  }, []);

  // Fetch events from GET /api/events/week on mount
  useEffect(() => {
    let cancelled = false;
    async function loadEvents() {
      try {
        const res = await fetch("/api/events/week", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data) ? data : Array.isArray(data?.events) ? data.events : [];
        if (!cancelled) {
          // Every event is listed (and in the drawer's event picker), with or without a poster yet.
          const mapped = list.map((item: Record<string, unknown>, idx: number) => mapApiEvent(item, idx));
          setEvents(orderWithHackerTownFirst(mapped));
          if (data?.paymentConfig) {
            setPaymentConfig(data.paymentConfig);
          }
        }
      } catch {
        // leave empty on error
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadEvents();
    return () => {
      cancelled = true;
    };
  }, []);

  const bentoItems = useMemo<MagicBentoItem[]>(() => {
    return events.map((ev) => {
      const cost = parseRegistrationCost(ev.registration_cost);
      const costLabel = cost > 0 ? `₹${cost}` : "Free";
      const metaLine = [ev.date, ev.venue].filter(Boolean).join(" · ");
      const rawPoster = (ev.image || ev.posterSrc || "").trim();
      const posterUrl = rawPoster.startsWith("/posters/ieee-week/")
        ? rawPoster.replace("/posters/ieee-week/", "/posters/ieee-week/cropped/")
        : rawPoster;
      const isUploadedPoster = Boolean(rawPoster) && !rawPoster.startsWith("/posters/ieee-week/");
      const isFeaturedHackerTown = IS_HACKER_TOWN(ev.title);
      const isMysteryTeaser = isFeaturedHackerTown && !posterUrl;

      if (isMysteryTeaser) {
        return {
          id: ev.id,
          title: ev.title,
          colSpan: columns >= 2 ? 2 : 1,
          content: (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                height: "100%",
                gap: "12px",
                position: "relative",
                zIndex: 2,
              }}
            >
              {/* Atmospheric Vault Background */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: "-18px",
                  borderRadius: "20px",
                  background:
                    "radial-gradient(ellipse at 50% 38%, rgba(11, 93, 59, 0.28) 0%, rgba(74, 11, 33, 0.42) 48%, rgba(10, 2, 6, 0.94) 100%)",
                  backgroundImage:
                    "radial-gradient(ellipse at 50% 38%, rgba(11, 93, 59, 0.28) 0%, rgba(74, 11, 33, 0.42) 48%, rgba(10, 2, 6, 0.94) 100%), repeating-linear-gradient(0deg, rgba(244, 196, 78, 0.03) 0px, rgba(244, 196, 78, 0.03) 1px, transparent 1px, transparent 18px), repeating-linear-gradient(90deg, rgba(244, 196, 78, 0.025) 0px, rgba(244, 196, 78, 0.025) 1px, transparent 1px, transparent 18px)",
                  pointerEvents: "none",
                  zIndex: 0,
                }}
              />

              {/* Poster Placeholder: Mysterious Coming Soon Showcase */}
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  position: "relative",
                  zIndex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "14px",
                  background:
                    "radial-gradient(circle at 50% 50%, rgba(244, 196, 78, 0.08) 0%, rgba(11, 93, 59, 0.08) 38%, rgba(8, 2, 5, 0.78) 100%)",
                  border: "1px solid rgba(244, 196, 78, 0.24)",
                  boxShadow:
                    "inset 0 0 36px rgba(0, 0, 0, 0.7), 0 0 24px rgba(11, 93, 59, 0.16)",
                  overflow: "hidden",
                }}
              >
                {/* Concentric Encrypted Reticle SVG */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 240 140"
                  fill="none"
                  style={{
                    position: "absolute",
                    width: "min(82%, 260px)",
                    height: "auto",
                    opacity: 0.38,
                    pointerEvents: "none",
                  }}
                >
                  <circle
                    cx="120"
                    cy="70"
                    r="54"
                    stroke="rgba(244, 196, 78, 0.45)"
                    strokeWidth="0.9"
                    strokeDasharray="3 5"
                  />
                  <circle
                    cx="120"
                    cy="70"
                    r="38"
                    stroke="rgba(52, 211, 153, 0.42)"
                    strokeWidth="0.9"
                    strokeDasharray="12 6"
                  />
                  <path
                    d="M24 70H58M182 70H216M120 8V22M120 118V132"
                    stroke="rgba(244, 196, 78, 0.38)"
                    strokeWidth="0.9"
                  />
                  <path
                    d="M120 44L138 70L120 96L102 70L120 44Z"
                    stroke="rgba(244, 196, 78, 0.32)"
                    strokeWidth="0.9"
                  />
                </svg>

                {/* Corner Brackets */}
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: "10px",
                    left: "10px",
                    width: "12px",
                    height: "12px",
                    borderTop: "1.5px solid rgba(244, 196, 78, 0.55)",
                    borderLeft: "1.5px solid rgba(244, 196, 78, 0.55)",
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: "10px",
                    right: "10px",
                    width: "12px",
                    height: "12px",
                    borderTop: "1.5px solid rgba(244, 196, 78, 0.55)",
                    borderRight: "1.5px solid rgba(244, 196, 78, 0.55)",
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    bottom: "10px",
                    left: "10px",
                    width: "12px",
                    height: "12px",
                    borderBottom: "1.5px solid rgba(244, 196, 78, 0.55)",
                    borderLeft: "1.5px solid rgba(244, 196, 78, 0.55)",
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    bottom: "10px",
                    right: "10px",
                    width: "12px",
                    height: "12px",
                    borderBottom: "1.5px solid rgba(244, 196, 78, 0.55)",
                    borderRight: "1.5px solid rgba(244, 196, 78, 0.55)",
                  }}
                />

                <span
                  style={{
                    position: "relative",
                    zIndex: 2,
                    padding: "8px 20px",
                    borderRadius: "999px",
                    border: "1px solid rgba(244, 196, 78, 0.42)",
                    background: "rgba(12, 3, 7, 0.78)",
                    backdropFilter: "blur(8px)",
                    fontFamily: 'var(--font-space-grotesk), "Space Grotesk", sans-serif',
                    fontSize: columns === 1 ? "12px" : "13px",
                    fontWeight: 700,
                    letterSpacing: "0.32em",
                    textTransform: "uppercase",
                    color: "#ffe28a",
                    textShadow: "0 0 18px rgba(244, 196, 78, 0.55)",
                    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.5)",
                  }}
                >
                  Coming Soon
                </span>
              </div>

              {/* Event Name Only */}
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  paddingBottom: "2px",
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
                    fontSize: columns === 1 ? "21px" : "25px",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    lineHeight: 1.15,
                    color: "#f7f0dc",
                    textShadow: "0 2px 18px rgba(244, 196, 78, 0.28)",
                    textAlign: "center",
                  }}
                >
                  {ev.title}
                </h3>
              </div>
            </div>
          ),
        };
      }

      return {
        id: ev.id,
        title: ev.title,
        colSpan: columns >= 2 && isFeaturedHackerTown ? 2 : 1,
        content: (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              height: "100%",
              gap: "10px",
              position: "relative",
              zIndex: 2,
            }}
          >
            {/* Top Badges: Chapter & Cost Pill */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  fontSize: "10.5px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#ffe28a",
                  background: "rgba(28, 4, 13, 0.82)",
                  border: "1px solid rgba(244, 196, 78, 0.36)",
                  backdropFilter: "blur(6px)",
                  maxWidth: "70%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {ev.chapter || ev.track || "IEEE BMSCE"}
              </span>

              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#1c040d",
                  background:
                    cost === 0
                      ? "linear-gradient(90deg, #34d399, #6ee7b7)"
                      : "linear-gradient(90deg, #f4c44e, #ffe28a)",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
                  flexShrink: 0,
                }}
              >
                {costLabel}
              </span>
            </div>

            {/* Dedicated Title Artwork Showcase (no text collision); events without a poster yet show their summary */}
            {posterUrl ? (
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "6px 8px",
                  borderRadius: "14px",
                  background: "rgba(12, 2, 7, 0.45)",
                  border: "1px solid rgba(244, 196, 78, 0.14)",
                  overflow: "hidden",
                }}
              >
                {isUploadedPoster ? (
                  /* Admin-uploaded posters have no hand-cut title strip: show the band where titles sit (22%-56% down). */
                  <div
                    style={{
                      width: "100%",
                      height: columns === 1 ? "95px" : "76px",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "center",
                      borderRadius: "8px",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={posterUrl}
                      alt={ev.title}
                      style={{
                        height: columns === 1 ? "279px" : "223px",
                        width: "auto",
                        maxWidth: "none",
                        flexShrink: 0,
                        marginTop: columns === 1 ? "-61px" : "-49px",
                        display: "block",
                      }}
                    />
                  </div>
                ) : (
                <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={posterUrl}
                  alt={ev.title}
                  onError={(e) => {
                    if (rawPoster && !e.currentTarget.src.endsWith(rawPoster)) {
                      e.currentTarget.src = rawPoster;
                    }
                  }}
                  style={{
                    maxWidth: "100%",
                    maxHeight: columns === 1 ? "95px" : "76px",
                    width: "auto",
                    height: "auto",
                    objectFit: "contain",
                    borderRadius: "8px",
                    display: "block",
                  }}
                />
                </>
                )}
              </div>
            ) : (
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: "14px",
                  background: "rgba(12, 2, 7, 0.45)",
                  border: "1px solid rgba(244, 196, 78, 0.14)",
                  overflow: "hidden",
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: "12.5px",
                    lineHeight: 1.55,
                    color: "rgba(247, 240, 220, 0.78)",
                    display: "-webkit-box",
                    WebkitLineClamp: columns === 1 ? 5 : 4,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {cleanDescription(ev.description || ev.tagline) || "Poster coming soon."}
                </p>
              </div>
            )}

            {/* Bottom Event Meta & Actions */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: "8px",
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
                    fontSize: columns >= 3 && isFeaturedHackerTown ? "18px" : "15px",
                    fontWeight: 700,
                    lineHeight: 1.2,
                    color: "#f7f0dc",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {ev.title}
                </h3>
              </div>

              {metaLine && (
                <div
                  style={{
                    marginTop: "5px",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "10px",
                    fontSize: "11.5px",
                    color: "rgba(247, 240, 220, 0.74)",
                  }}
                >
                  {ev.date && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      <Calendar size={11} color="#f4c44e" />
                      {dateLabel(ev.date, true)}
                    </span>
                  )}
                  {ev.venue && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      <MapPin size={11} color="#f4c44e" />
                      {ev.venue}
                    </span>
                  )}
                </div>
              )}

              <div
                style={{
                  marginTop: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                {!NO_REGISTRATION_EVENTS.has(ev.id) && (!ev.registration_status || ev.registration_status === "open") && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const external = externalRegistrationUrl(ev);
                    if (external) {
                      openExternalRegistration(external);
                      return;
                    }
                    setSelectedEvent(ev);
                    setDrawerOpen(true);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "7px 14px",
                    borderRadius: "999px",
                    border: "none",
                    background: "linear-gradient(90deg, #f4c44e, #ffe28a)",
                    color: "#1c040d",
                    fontSize: "11.5px",
                    fontWeight: 800,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  <span>Register</span>
                  <span aria-hidden="true">&rarr;</span>
                </button>
                )}

                <Link
                  href={`/register-week/${encodeURIComponent(ev.id)}`}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "7px 13px",
                    borderRadius: "999px",
                    border: "1px solid rgba(244, 196, 78, 0.42)",
                    background: "rgba(28, 4, 13, 0.72)",
                    color: "#f7f0dc",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    textDecoration: "none",
                  }}
                >
                  Details
                </Link>
              </div>
            </div>
          </div>
        ),
      };
    });
  }, [events, columns]);

  return (
    <div className="ieee-week-shell" style={{ overflowX: "hidden" }}>
      <div
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100svh",
          zIndex: 0,
          pointerEvents: "none",
          backgroundColor: "#1a030c",
        }}
      >
        <DitherCanvas
          backgroundColor="#3a0818"
          waveColor="#0b5d3b"
          palette={["#3a0818", "#4a0b21", "#731736", "#0b5d3b"]}
          waveSpeed={0.03}
          disableAnimation={false}
          enableMouseInteraction={true}
          mouseRadius={0.06}
          pixelSize={1}
          scale={1.5}
          dpr={1}
        />
      </div>

      {/* Ornate Editorial Frame */}
      <div className="ieee-hero-frame" aria-hidden="true">
        <div className="ieee-hero-frame--inner" />
        <svg className="ieee-corner-ornament ieee-corner-tl" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="24" r="1.5" fill="currentColor" />
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-tr" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="24" r="1.5" fill="currentColor" />
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-bl" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="24" r="1.5" fill="currentColor" />
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-br" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="24" r="1.5" fill="currentColor" />
        </svg>
      </div>

      {/* Main Content */}
      <main
        style={{
          position: "relative",
          zIndex: 5,
          maxWidth: columns === 1 ? "100%" : "960px",
          margin: "0 auto",
          padding: columns === 1 ? "32px 18px 64px" : "44px 48px 80px",
        }}
      >
        <div style={{ marginBottom: "20px" }}>
          <Link href="/ieee-week" className="ieee-top-pill">
            <ArrowLeft size={13} />
            IEEE Week
          </Link>
        </div>
        <header style={{ textAlign: "center", marginBottom: "42px" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "6px 14px",
              borderRadius: "999px",
              border: "1px solid rgba(244, 196, 78, 0.36)",
              background: "rgba(28, 4, 13, 0.72)",
              color: "#f4c44e",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              marginBottom: "14px",
            }}
          >
            <Sparkles size={13} />
            <span>BMSCE IEEE Week 2026</span>
          </div>

          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
              fontSize: "clamp(2rem, 4.5vw, 3.35rem)",
              fontWeight: 700,
              lineHeight: 1.1,
              color: "#f7f0dc",
              textShadow: "0 4px 24px rgba(0, 0, 0, 0.55)",
            }}
          >
            Event Pass &amp; Registration
          </h1>

          <p
            style={{
              margin: "12px auto 0",
              maxWidth: "600px",
              fontSize: "15px",
              lineHeight: 1.6,
              color: "rgba(247, 240, 220, 0.76)",
            }}
          >
            Select any event below to view entry details, form your team, and claim your official
            IEEE Week 2026 pass.
          </p>

          <div
            style={{
              marginTop: "18px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span
              style={{
                fontSize: "10.5px",
                fontWeight: 700,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "rgba(247, 240, 220, 0.62)",
              }}
            >
              In collaboration with
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/sponsors/comminent.png"
              alt="Comminent"
              width={900}
              height={234}
              style={{ display: "block", height: "30px", width: "auto", maxWidth: "70vw", opacity: 0.95 }}
            />
          </div>
        </header>

        {loading ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gap: "16px",
            }}
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                style={{
                  height: "280px",
                  borderRadius: "20px",
                  background: "rgba(74, 11, 33, 0.45)",
                  border: "1px solid rgba(244, 196, 78, 0.18)",
                }}
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div
            style={{
              padding: "56px 24px",
              borderRadius: "20px",
              border: "1px solid rgba(244, 196, 78, 0.25)",
              background: "rgba(28, 4, 13, 0.72)",
              textAlign: "center",
              color: "rgba(247, 240, 220, 0.8)",
            }}
          >
            <p style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
              No IEEE Week events have been published yet.
            </p>
          </div>
        ) : (
          <MagicBento
            items={bentoItems}
            columns={columns}
            rowHeight={columns === 1 ? 300 : 260}
            gap={16}
            radius={20}
            theme="dark"
            glowColor="244, 196, 78"
            textAutoHide={false}
            enableBorderGlow={true}
            enableSpotlight={true}
            spotlightRadius={340}
            enableStars={true}
            particleCount={18}
            enableTilt={true}
            enableMagnetism={false}
            clickEffect={true}
            intro={true}
            onItemClick={(_item, idx) => {
              const target = events[idx];
              if (!target) return;
              const hasPoster = Boolean((target.image || target.posterSrc || "").trim());
              if (IS_HACKER_TOWN(target.title) && !hasPoster) return;
              if (NO_REGISTRATION_EVENTS.has(target.id)) return;
              if (target.registration_status && target.registration_status !== "open") return;
              const external = externalRegistrationUrl(target);
              if (external) {
                openExternalRegistration(external);
                return;
              }
              setSelectedEvent(target);
              setDrawerOpen(true);
            }}
            style={
              {
                "--mb-surface":
                  "linear-gradient(180deg, rgba(74, 11, 33, 0.88) 0%, rgba(28, 4, 13, 0.96) 100%)",
                "--mb-edge": "rgba(244, 196, 78, 0.28)",
                "--mb-highlight": "rgba(244, 196, 78, 0.18)",
                "--mb-shadow": "0 20px 44px -24px rgba(0, 0, 0, 0.85)",
                "--mb-ink": "#f7f0dc",
                "--mb-muted": "rgba(247, 240, 220, 0.72)",
              } as React.CSSProperties
            }
          />
        )}
      </main>

      <RegistrationDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        events={events}
        selectedEvent={selectedEvent}
        paymentConfig={paymentConfig}
      />
    </div>
  );
}
