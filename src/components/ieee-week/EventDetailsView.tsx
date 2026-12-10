"use client";

import { NO_REGISTRATION_EVENTS } from "./noRegistration";
import { externalRegistrationUrl, openExternalRegistration } from "./externalRegistration";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Tag,
  Ticket,
  Users,
} from "lucide-react";
import Dither from "@/components/Dither";
import RegistrationDrawer, {
  type PaymentConfig,
  type RegisterableEvent,
} from "./RegistrationDrawer";
import { cleanDescription, dateLabel, deadlineLabel } from "./scheduleUtils";
import "./ieee-week.css";

const DitherCanvas = Dither as unknown as React.ComponentType<Record<string, unknown>>;
const IS_HACKER_TOWN = (title?: string | null) => /hacker\s*town/i.test(String(title ?? ""));

interface DetailedEvent extends RegisterableEvent {
  category?: string;
  time?: string;
  description?: string;
  tagline?: string;
  day?: string;
  track?: string;
  posterSrc?: string;
  coordinators?: string[];
  poc_contacts?: PocContact[];
}

interface PocContact {
  name: string;
  phone?: string;
  role?: string;
}

export default function EventDetailsView({ eventId }: { eventId: string }) {
  const [events, setEvents] = useState<DetailedEvent[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/events/week", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && Array.isArray(data?.events)) {
            setEvents(data.events);
          }
          if (!cancelled && data?.paymentConfig) {
            setPaymentConfig(data.paymentConfig);
          }
        }
      } catch {
        // leave empty on error
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const decodedId = useMemo(() => {
    try {
      return decodeURIComponent(eventId);
    } catch {
      return eventId;
    }
  }, [eventId]);

  const eventIndex = useMemo(() => {
    const idx = events.findIndex(
      (ev) => ev.id.toLowerCase() === decodedId.toLowerCase()
    );
    return idx >= 0 ? idx : -1;
  }, [events, decodedId]);

  const event = eventIndex >= 0 ? events[eventIndex] : null;
  const generatedPoster = (event?.image || event?.posterSrc || "").trim();
  const isMysteryHackerTown = Boolean(event && IS_HACKER_TOWN(event.title) && !generatedPoster);

  const rawCost = event?.registration_cost as unknown;
  const cost =
    rawCost !== null && rawCost !== undefined && rawCost !== "" && Number.isFinite(Number(rawCost))
      ? Math.max(0, Number(rawCost))
      : 0;
  const rawIeeeCost = event?.ieee_registration_cost as unknown;
  const ieeeCost =
    rawIeeeCost !== null &&
    rawIeeeCost !== undefined &&
    rawIeeeCost !== "" &&
    Number.isFinite(Number(rawIeeeCost))
      ? Math.max(0, Number(rawIeeeCost))
      : cost;
  const minTeam = event?.team_size_min ?? 1;
  const maxTeam = event?.team_size_max ?? 4;
  const teamLabel =
    minTeam === maxTeam
      ? minTeam === 1
        ? "Solo"
        : `${minTeam} Members`
      : `${minTeam}–${maxTeam} Members`;

  const pocPeople = (event?.poc_contacts ?? []).filter((p) => p && String(p.name ?? "").trim());
  const pocs =
    event?.coordinators && event.coordinators.length > 0
      ? event.coordinators
      : ["bmsceieee@bmsce.ac.in"];
  const status = event?.registration_status ?? "open";
  const seatsLeft = typeof event?.seats_left === "number" ? event.seats_left : null;
  const registerBy = deadlineLabel(event?.registration_deadline);
  const notes = [
    ["Eligibility", (event?.eligibility ?? "").trim()],
    ["Prerequisites", (event?.prerequisites ?? "").trim()],
    ["Rules & guidelines", (event?.rules ?? "").trim()],
  ].filter(([, body]) => body);
  const cellStyle: React.CSSProperties = {
    padding: "12px 14px",
    borderRadius: "14px",
    border: "1px solid rgba(244, 196, 78, 0.18)",
    background: "rgba(255, 255, 255, 0.03)",
  };
  const cellLabelStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "11px",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: "#f4c44e",
    fontWeight: 700,
  };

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
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-tr" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-bl" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-br" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
        </svg>
      </div>

      <main
        style={{
          position: "relative",
          zIndex: 10,
          maxWidth: "1120px",
          margin: "0 auto",
          padding: "28px 20px 72px",
        }}
      >
        <div style={{ marginBottom: "24px" }}>
          <Link href="/register-week" className="ieee-top-pill">
            <ArrowLeft size={13} />
            All Events
          </Link>
        </div>

        {loading && !event ? (
          <div
            style={{
              padding: "48px 24px",
              borderRadius: "20px",
              border: "1px solid rgba(244, 196, 78, 0.25)",
              background: "rgba(28, 4, 13, 0.72)",
              textAlign: "center",
            }}
          >
            <p
              style={{
                fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
                fontSize: "20px",
                color: "#f4c44e",
                margin: 0,
              }}
            >
              Loading Event Details...
            </p>
            <p style={{ color: "rgba(247, 240, 220, 0.65)", marginTop: "8px", fontSize: "14px" }}>
              Fetching BMSCE IEEE Week 2026 schedule &amp; pass info.
            </p>
          </div>
        ) : !event ? (
          <div
            style={{
              padding: "48px 24px",
              borderRadius: "20px",
              border: "1px solid rgba(244, 196, 78, 0.25)",
              background: "rgba(28, 4, 13, 0.72)",
              textAlign: "center",
            }}
          >
            <h1
              style={{
                fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
                fontSize: "28px",
                color: "#f4c44e",
                margin: 0,
              }}
            >
              Event Not Found
            </h1>
            <p style={{ color: "rgba(247, 240, 220, 0.75)", marginTop: "10px" }}>
              We couldn&apos;t find this IEEE Week event.
            </p>
            <Link
              href="/register-week"
              style={{
                marginTop: "18px",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 20px",
                borderRadius: "999px",
                background: "linear-gradient(90deg, #f4c44e, #ffe28a)",
                color: "#1c040d",
                fontWeight: 800,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Browse All Events
            </Link>
          </div>
        ) : isMysteryHackerTown && event ? (
          <div
            style={{
              maxWidth: "560px",
              margin: "0 auto",
              borderRadius: "24px",
              border: "1px solid rgba(244, 196, 78, 0.3)",
              background:
                "radial-gradient(ellipse at 50% 35%, rgba(11, 93, 59, 0.25) 0%, rgba(74, 11, 33, 0.38) 45%, rgba(10, 2, 6, 0.95) 100%)",
              padding: "28px",
              textAlign: "center",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
            }}
          >
            <div
              style={{
                width: "100%",
                aspectRatio: "4 / 5",
                borderRadius: "16px",
                border: "1px solid rgba(244, 196, 78, 0.24)",
                background:
                  "radial-gradient(circle at 50% 50%, rgba(244, 196, 78, 0.08) 0%, rgba(11, 93, 59, 0.08) 40%, rgba(8, 2, 5, 0.85) 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "22px",
              }}
            >
              <span
                style={{
                  padding: "10px 22px",
                  borderRadius: "999px",
                  border: "1px solid rgba(244, 196, 78, 0.42)",
                  background: "rgba(12, 3, 7, 0.82)",
                  fontFamily: 'var(--font-space-grotesk), "Space Grotesk", sans-serif',
                  fontSize: "13px",
                  fontWeight: 700,
                  letterSpacing: "0.32em",
                  textTransform: "uppercase",
                  color: "#ffe28a",
                  textShadow: "0 0 18px rgba(244, 196, 78, 0.55)",
                }}
              >
                Coming Soon
              </span>
            </div>
            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
                fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)",
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: "#f7f0dc",
              }}
            >
              {event.title}
            </h1>
          </div>
        ) : event ? (
          <div
            style={
              generatedPoster
                ? {
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
                    gap: "28px",
                    alignItems: "start",
                  }
                : { maxWidth: "720px", margin: "0 auto" }
            }
          >
            {/* Poster Card (events without a poster yet get the details panel alone, not an empty frame) */}
            {generatedPoster && (
              <div
                style={{
                  borderRadius: "22px",
                  overflow: "hidden",
                  border: "1px solid rgba(244, 196, 78, 0.3)",
                  background: "rgba(28, 4, 13, 0.8)",
                  boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={generatedPoster}
                  alt={event.title}
                  style={{
                    width: "100%",
                    height: "auto",
                    display: "block",
                  }}
                />
              </div>
            )}

            {/* Event Details Panel */}
            <div
              style={{
                borderRadius: "22px",
                border: "1px solid rgba(244, 196, 78, 0.25)",
                background: "rgba(28, 4, 13, 0.78)",
                backdropFilter: "blur(12px)",
                padding: "28px",
                boxShadow: "0 24px 60px rgba(0, 0, 0, 0.4)",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "14px" }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "5px 12px",
                    borderRadius: "999px",
                    border: "1px solid rgba(244, 196, 78, 0.38)",
                    background: "rgba(244, 196, 78, 0.1)",
                    color: "#ffe28a",
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                  }}
                >
                  <Sparkles size={12} />
                  {event.chapter || event.track || "IEEE BMSCE"}
                </span>

                {event.category && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "5px 12px",
                      borderRadius: "999px",
                      border: "1px solid rgba(247, 240, 220, 0.2)",
                      color: "rgba(247, 240, 220, 0.85)",
                      fontSize: "11px",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                    }}
                  >
                    <Tag size={11} />
                    {event.category}
                  </span>
                )}
              </div>

              <h1
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
                  fontSize: "clamp(1.7rem, 3.2vw, 2.5rem)",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  color: "#f7f0dc",
                }}
              >
                {event.title}
              </h1>

              <p
                style={{
                  marginTop: "16px",
                  fontSize: "15px",
                  lineHeight: 1.7,
                  color: "rgba(247, 240, 220, 0.84)",
                  whiteSpace: "pre-line",
                }}
              >
                {cleanDescription(event.description || event.tagline) || "Join us for this flagship IEEE Week 2026 event at BMSCE."}
              </p>

              {status !== "open" ? (
                <div
                  role="status"
                  style={{
                    marginTop: "16px",
                    padding: "10px 14px",
                    borderRadius: "12px",
                    border: "1px solid rgba(251, 113, 133, 0.4)",
                    background: "rgba(251, 113, 133, 0.1)",
                    color: "#fda4af",
                    fontSize: "14px",
                    fontWeight: 700,
                  }}
                >
                  {status === "full" ? "Fully booked: registration is closed" : "Registration closed"}
                </div>
              ) : seatsLeft !== null ? (
                <p role="status" style={{ margin: "16px 0 0", color: "#ffe28a", fontSize: "14px", fontWeight: 700 }}>
                  {seatsLeft} {seatsLeft === 1 ? "spot" : "spots"} left
                </p>
              ) : null}

              {/* Key Info Grid */}
              <div
                style={{
                  marginTop: "24px",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "12px",
                }}
              >
                {event.date && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: "14px",
                      border: "1px solid rgba(244, 196, 78, 0.18)",
                      background: "rgba(255, 255, 255, 0.03)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.08em", color: "#f4c44e", fontWeight: 700 }}>
                      <Calendar size={13} /> Date
                    </div>
                    <div style={{ marginTop: "4px", fontSize: "14px", fontWeight: 600, color: "#f7f0dc" }}>
                      {dateLabel(event.date)}
                    </div>
                  </div>
                )}

                {event.time && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: "14px",
                      border: "1px solid rgba(244, 196, 78, 0.18)",
                      background: "rgba(255, 255, 255, 0.03)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.08em", color: "#f4c44e", fontWeight: 700 }}>
                      <Clock size={13} /> Time
                    </div>
                    <div style={{ marginTop: "4px", fontSize: "14px", fontWeight: 600, color: "#f7f0dc" }}>
                      {event.time}
                    </div>
                  </div>
                )}

                {event.venue && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: "14px",
                      border: "1px solid rgba(244, 196, 78, 0.18)",
                      background: "rgba(255, 255, 255, 0.03)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.08em", color: "#f4c44e", fontWeight: 700 }}>
                      <MapPin size={13} /> Venue
                    </div>
                    <div style={{ marginTop: "4px", fontSize: "14px", fontWeight: 600, color: "#f7f0dc" }}>
                      {event.venue}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: "14px",
                    border: "1px solid rgba(244, 196, 78, 0.18)",
                    background: "rgba(255, 255, 255, 0.03)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.08em", color: "#f4c44e", fontWeight: 700 }}>
                    <IndianRupee size={13} /> Registration Fee
                  </div>
                  <div style={{ marginTop: "4px", fontSize: "14px", fontWeight: 700, color: cost === 0 ? "#6ee7b7" : "#ffe28a" }}>
                    {cost > 0
                      ? ieeeCost < cost
                        ? `₹${cost} (₹${ieeeCost} IEEE)`
                        : `₹${cost}`
                      : "Free Entry"}
                  </div>
                </div>

                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: "14px",
                    border: "1px solid rgba(244, 196, 78, 0.18)",
                    background: "rgba(255, 255, 255, 0.03)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.08em", color: "#f4c44e", fontWeight: 700 }}>
                    <Users size={13} /> Team Size
                  </div>
                  <div style={{ marginTop: "4px", fontSize: "14px", fontWeight: 600, color: "#f7f0dc" }}>
                    {teamLabel}
                  </div>
                </div>

                {registerBy && (
                  <div style={cellStyle}>
                    <div style={cellLabelStyle}>
                      <Clock size={13} /> Register By
                    </div>
                    <div style={{ marginTop: "4px", fontSize: "14px", fontWeight: 600, color: "#f7f0dc" }}>
                      {registerBy}
                    </div>
                  </div>
                )}
              </div>

              {notes.map(([label, body]) => (
                <div key={label} style={{ marginTop: "20px" }}>
                  <div style={{ ...cellLabelStyle, marginBottom: "6px" }}>{label}</div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: "14.5px",
                      lineHeight: 1.7,
                      color: "rgba(247, 240, 220, 0.84)",
                      whiteSpace: "pre-line",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {body}
                  </p>
                </div>
              ))}

              {/* Contact / Point of Contact */}
              <div
                style={{
                  marginTop: "20px",
                  padding: "16px",
                  borderRadius: "16px",
                  border: "1px solid rgba(244, 196, 78, 0.22)",
                  background: "rgba(244, 196, 78, 0.05)",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "#f4c44e",
                    marginBottom: "8px",
                  }}
                >
                  Point of Contact (Event Coordinators)
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                  {pocPeople.map((p) => {
                    const phone = String(p.phone ?? "").replace(/\s+/g, "");
                    const pillStyle = {
                      display: "inline-flex",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "4px 8px",
                      padding: "7px 14px",
                      borderRadius: "999px",
                      border: "1px solid rgba(244, 196, 78, 0.28)",
                      background: "rgba(28, 4, 13, 0.65)",
                      color: "#f7f0dc",
                      fontSize: "12.5px",
                      textDecoration: "none",
                      textTransform: "none",
                    } as const;
                    const inner = (
                      <>
                        <Phone size={12} color="#f4c44e" />
                        <span style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{p.name}</span>
                        {phone ? <span style={{ color: "#f4c44e", whiteSpace: "nowrap" }}>{phone}</span> : null}
                      </>
                    );
                    return phone ? (
                      <a key={`${p.name}-${phone}`} href={`tel:${phone}`} style={pillStyle} aria-label={`Call ${p.name}, ${phone}`}>
                        {inner}
                      </a>
                    ) : (
                      <span key={p.name} style={pillStyle}>
                        {inner}
                      </span>
                    );
                  })}
                  {pocPeople.length === 0 && pocs.map((email) => (
                    <a
                      key={email}
                      href={`mailto:${email}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 12px",
                        borderRadius: "999px",
                        border: "1px solid rgba(244, 196, 78, 0.28)",
                        background: "rgba(28, 4, 13, 0.65)",
                        color: "#f7f0dc",
                        fontSize: "12.5px",
                        textDecoration: "none",
                      }}
                    >
                      <Mail size={12} color="#f4c44e" />
                      {email}
                    </a>
                  ))}
                </div>
              </div>

              {/* Primary CTA */}
              <div style={{ marginTop: "26px", display: "flex", flexWrap: "wrap", gap: "12px" }}>
                {!NO_REGISTRATION_EVENTS.has(event.id) && status === "open" && (
                <button
                  type="button"
                  onClick={() => {
                    const external = externalRegistrationUrl(event);
                    if (external) openExternalRegistration(external);
                    else setDrawerOpen(true);
                  }}
                  disabled={status !== "open"}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "13px 26px",
                    borderRadius: "999px",
                    border: "none",
                    background:
                      status === "open" ? "linear-gradient(90deg, #f4c44e, #ffe28a)" : "rgba(247, 240, 220, 0.1)",
                    color: status === "open" ? "#1c040d" : "rgba(247, 240, 220, 0.45)",
                    fontSize: "13px",
                    fontWeight: 800,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    cursor: status === "open" ? "pointer" : "not-allowed",
                    boxShadow: status === "open" ? "0 12px 28px rgba(244, 196, 78, 0.28)" : "none",
                  }}
                >
                  <Ticket size={15} />
                  {status === "open" ? "Register Now" : status === "full" ? "Fully Booked" : "Registration Closed"}
                </button>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </main>

      <RegistrationDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        events={events}
        selectedEvent={event}
        paymentConfig={paymentConfig}
      />
    </div>
  );
}
