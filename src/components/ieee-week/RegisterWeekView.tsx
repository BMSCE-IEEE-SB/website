"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Sparkles } from "lucide-react";
import MagicBento, { type MagicBentoItem } from "@/components/reactbits/MagicBento";
import Dither from "@/components/Dither";
import RegistrationDrawer, { type RegisterableEvent } from "./RegistrationDrawer";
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
    registration_cost: parseRegistrationCost(raw.registration_cost),
    upi_id: raw.upi_id ? String(raw.upi_id) : "bmsceieee@okicici",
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
  const [detailsEvent, setDetailsEvent] = useState<RegisterableEvent | null>(null);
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
          const mapped = list
            .map((item: Record<string, unknown>, idx: number) => mapApiEvent(item, idx))
            .filter((ev: RegisterableEvent) => Boolean((ev.image || ev.posterSrc || "").trim()));
          setEvents(orderWithHackerTownFirst(mapped));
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
      const isFeaturedHackerTown = IS_HACKER_TOWN(ev.title);

      return {
        id: ev.id,
        title: ev.title,
        colSpan: columns >= 3 && isFeaturedHackerTown ? 2 : 1,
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

            {/* Dedicated Title Artwork Showcase (no text collision) */}
            {posterUrl && (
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
                    maxHeight: "105px",
                    width: "auto",
                    height: "auto",
                    objectFit: "contain",
                    borderRadius: "8px",
                    display: "block",
                  }}
                />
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
                      {ev.date}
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
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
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

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDetailsEvent(ev);
                  }}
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
                    cursor: "pointer",
                  }}
                >
                  Details
                </button>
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
          backgroundColor={[0.10, 0.01, 0.045]}
          waveColor={[0.078, 0.420, 0.271]}
          waveSpeed={0.03}
          disableAnimation={false}
          enableMouseInteraction={true}
          mouseRadius={0.06}
          colorNum={4}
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
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "44px 28px 80px",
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
            rowHeight={320}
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
              if (target) {
                setDetailsEvent(target);
              }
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

      {detailsEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={detailsEvent.title}
          onClick={() => setDetailsEvent(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 90,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            background: "rgba(10, 2, 6, 0.78)",
            backdropFilter: "blur(8px)",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "relative",
              width: "100%",
              maxWidth: "820px",
              maxHeight: "90svh",
              overflowY: "auto",
              borderRadius: "22px",
              border: "1px solid rgba(244, 196, 78, 0.36)",
              background:
                "radial-gradient(circle at top right, rgba(244, 196, 78, 0.08), transparent 45%), #1c040d",
              color: "#f7f0dc",
              padding: "24px",
              boxShadow: "0 28px 80px rgba(0, 0, 0, 0.75)",
            }}
          >
            <button
              type="button"
              onClick={() => setDetailsEvent(null)}
              aria-label="Close event details"
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                width: "34px",
                height: "34px",
                borderRadius: "999px",
                border: "1px solid rgba(244, 196, 78, 0.3)",
                background: "rgba(28, 4, 13, 0.85)",
                color: "#f7f0dc",
                fontSize: "18px",
                lineHeight: 1,
                cursor: "pointer",
              }}
            >
              &times;
            </button>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
                gap: "22px",
                alignItems: "start",
              }}
            >
              {(detailsEvent.image || detailsEvent.posterSrc) && (
                <div
                  style={{
                    borderRadius: "16px",
                    overflow: "hidden",
                    border: "1px solid rgba(244, 196, 78, 0.25)",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={detailsEvent.image || detailsEvent.posterSrc}
                    alt={detailsEvent.title}
                    style={{ width: "100%", display: "block", objectFit: "cover" }}
                  />
                </div>
              )}

              <div>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    border: "1px solid rgba(244, 196, 78, 0.35)",
                    background: "rgba(244, 196, 78, 0.1)",
                    color: "#ffe28a",
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  <Sparkles size={11} />
                  {detailsEvent.chapter || detailsEvent.track || "IEEE BMSCE"}
                </span>

                <h2
                  style={{
                    margin: "12px 0 0",
                    fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
                    fontSize: "24px",
                    fontWeight: 700,
                    lineHeight: 1.2,
                    color: "#f7f0dc",
                  }}
                >
                  {detailsEvent.title}
                </h2>

                {detailsEvent.tagline && (
                  <p
                    style={{
                      marginTop: "12px",
                      fontSize: "14px",
                      lineHeight: 1.65,
                      color: "rgba(247, 240, 220, 0.84)",
                      whiteSpace: "pre-line",
                    }}
                  >
                    {detailsEvent.tagline}
                  </p>
                )}

                <div
                  style={{
                    marginTop: "16px",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "10px",
                    fontSize: "13px",
                    color: "rgba(247, 240, 220, 0.85)",
                  }}
                >
                  {detailsEvent.date && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                      <Calendar size={13} color="#f4c44e" />
                      {detailsEvent.date}
                    </span>
                  )}
                  {detailsEvent.venue && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                      <MapPin size={13} color="#f4c44e" />
                      {detailsEvent.venue}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    marginTop: "14px",
                    fontSize: "14px",
                    fontWeight: 700,
                    color: (detailsEvent.registration_cost ?? 0) === 0 ? "#6ee7b7" : "#f4c44e",
                  }}
                >
                  Fee:{" "}
                  {(detailsEvent.registration_cost ?? 0) > 0
                    ? `₹${detailsEvent.registration_cost}`
                    : "Free Entry"}{" "}
                  · Team: {detailsEvent.team_size_min ?? 1}–{detailsEvent.team_size_max ?? 4}
                </div>

                <div style={{ marginTop: "20px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailsEvent;
                      setDetailsEvent(null);
                      setSelectedEvent(target);
                      setDrawerOpen(true);
                    }}
                    style={{
                      padding: "10px 22px",
                      borderRadius: "999px",
                      border: "none",
                      background: "linear-gradient(90deg, #f4c44e, #ffe28a)",
                      color: "#1c040d",
                      fontSize: "12px",
                      fontWeight: 800,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      cursor: "pointer",
                    }}
                  >
                    Register Now &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <RegistrationDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        events={events}
        selectedEvent={selectedEvent}
      />
    </div>
  );
}
