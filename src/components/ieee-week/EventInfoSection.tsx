"use client";

import { Calendar, Clock, IndianRupee, Mail, MapPin, Phone, Tag, Users } from "lucide-react";
import type { RegisterableEvent } from "./RegistrationDrawer";

interface InfoEvent {
  title: string;
  chapter: string;
  date: string;
  time: string;
  venue: string;
  registration_cost: number;
  ieee_registration_cost: number;
  team_size_min: number;
  team_size_max: number;
}

const LABEL: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "6px",
  fontSize: "10.5px",
  fontWeight: 700,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "#f4c44e",
};

const CELL: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: "12px",
  border: "1px solid rgba(244, 196, 78, 0.18)",
  background: "rgba(255, 255, 255, 0.03)",
  minWidth: 0,
};

const VALUE: React.CSSProperties = {
  marginTop: "3px",
  fontSize: "13.5px",
  fontWeight: 600,
  color: "#f7f0dc",
  overflowWrap: "anywhere",
};

const PILL: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "4px 8px",
  padding: "6px 12px",
  borderRadius: "999px",
  border: "1px solid rgba(244, 196, 78, 0.28)",
  background: "rgba(28, 4, 13, 0.65)",
  color: "#f7f0dc",
  fontSize: "12px",
  textDecoration: "none",
};

/**
 * Event details shown above the registration form in the drawer.
 * Fields come from the same /api/events/week payload the detail page uses;
 * anything missing is simply not rendered.
 */
export default function EventInfoSection({ event, raw }: { event: InfoEvent; raw?: RegisterableEvent }) {
  const description = (raw?.description ?? "").trim();
  const category = (raw?.category ?? "").trim();
  const eligibility = (raw?.eligibility ?? "").trim();
  const prerequisites = (raw?.prerequisites ?? "").trim();
  const rules = (raw?.rules ?? "").trim();
  const status = raw?.registration_status ?? "open";
  const deadline = raw?.registration_deadline ? new Date(raw.registration_deadline) : null;
  const deadlineLabel =
    deadline && !Number.isNaN(deadline.getTime())
      ? deadline.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
      : "";
  const seatsLeft = typeof raw?.seats_left === "number" ? raw.seats_left : null;
  const people = (raw?.poc_contacts ?? []).filter((p) => p && String(p.name ?? "").trim());
  const emails = (raw?.coordinators ?? []).filter((c) => String(c ?? "").trim());

  const cost = event.registration_cost;
  const ieeeCost = event.ieee_registration_cost;
  const fee = cost > 0 ? (ieeeCost < cost ? `₹${cost} (₹${ieeeCost} IEEE)` : `₹${cost}`) : "Free Entry";
  const team =
    event.team_size_min === event.team_size_max
      ? event.team_size_min === 1
        ? "Solo"
        : `${event.team_size_min} Members`
      : `${event.team_size_min}–${event.team_size_max} Members`;

  return (
    <section aria-label="Event details" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
          {event.chapter && (
            <span
              style={{
                padding: "4px 10px",
                borderRadius: "999px",
                border: "1px solid rgba(244, 196, 78, 0.38)",
                background: "rgba(244, 196, 78, 0.1)",
                color: "#ffe28a",
                fontSize: "10.5px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              {event.chapter}
            </span>
          )}
          {category && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "4px 10px",
                borderRadius: "999px",
                border: "1px solid rgba(247, 240, 220, 0.2)",
                color: "rgba(247, 240, 220, 0.85)",
                fontSize: "10.5px",
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              <Tag size={10} />
              {category}
            </span>
          )}
        </div>
        <h4
          style={{
            margin: 0,
            fontFamily: 'var(--font-cinzel), "Cinzel", Georgia, serif',
            fontSize: "22px",
            lineHeight: 1.2,
            fontWeight: 700,
            color: "#f7f0dc",
          }}
        >
          {event.title}
        </h4>
      </div>

      {status !== "open" ? (
        <div
          role="status"
          style={{
            padding: "8px 12px",
            borderRadius: "10px",
            border: "1px solid rgba(251, 113, 133, 0.4)",
            background: "rgba(251, 113, 133, 0.1)",
            color: "#fda4af",
            fontSize: "12.5px",
            fontWeight: 700,
          }}
        >
          {status === "full" ? "Fully booked — registration is closed" : "Registration closed"}
        </div>
      ) : seatsLeft !== null ? (
        <div role="status" style={{ color: "#ffe28a", fontSize: "12.5px", fontWeight: 700 }}>
          {seatsLeft} {seatsLeft === 1 ? "spot" : "spots"} left
        </div>
      ) : null}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" }}>
        {event.date && (
          <div style={CELL}>
            <div style={LABEL}><Calendar size={12} /> Date</div>
            <div style={VALUE}>{event.date}</div>
          </div>
        )}
        {event.time && (
          <div style={CELL}>
            <div style={LABEL}><Clock size={12} /> Time</div>
            <div style={VALUE}>{event.time}</div>
          </div>
        )}
        {event.venue && (
          <div style={{ ...CELL, gridColumn: "1 / -1" }}>
            <div style={LABEL}><MapPin size={12} /> Venue</div>
            <div style={VALUE}>{event.venue}</div>
          </div>
        )}
        {deadlineLabel && (
          <div style={{ ...CELL, gridColumn: "1 / -1" }}>
            <div style={LABEL}><Clock size={12} /> Register by</div>
            <div style={VALUE}>{deadlineLabel}</div>
          </div>
        )}
        <div style={CELL}>
          <div style={LABEL}><IndianRupee size={12} /> Fee</div>
          <div style={{ ...VALUE, color: cost === 0 ? "#6ee7b7" : "#ffe28a" }}>{fee}</div>
        </div>
        <div style={CELL}>
          <div style={LABEL}><Users size={12} /> Team Size</div>
          <div style={VALUE}>{team}</div>
        </div>
      </div>

      {description && (
        <div>
          <div style={{ ...LABEL, marginBottom: "6px" }}>About the event</div>
          <p
            style={{
              margin: 0,
              fontSize: "13.5px",
              lineHeight: 1.65,
              color: "rgba(247, 240, 220, 0.84)",
              whiteSpace: "pre-line",
              overflowWrap: "anywhere",
            }}
          >
            {description}
          </p>
        </div>
      )}

      {[
        ["Eligibility", eligibility],
        ["Prerequisites", prerequisites],
        ["Rules & guidelines", rules],
      ].map(([label, body]) =>
        body ? (
          <div key={label}>
            <div style={{ ...LABEL, marginBottom: "6px" }}>{label}</div>
            <p
              style={{
                margin: 0,
                fontSize: "13.5px",
                lineHeight: 1.65,
                color: "rgba(247, 240, 220, 0.84)",
                whiteSpace: "pre-line",
                overflowWrap: "anywhere",
              }}
            >
              {body}
            </p>
          </div>
        ) : null
      )}

      {(people.length > 0 || emails.length > 0) && (
        <div>
          <div style={{ ...LABEL, marginBottom: "6px" }}>Point of contact</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {people.map((p) => {
              const phone = String(p.phone ?? "").replace(/\s+/g, "");
              const inner = (
                <>
                  <Phone size={11} color="#f4c44e" />
                  <span style={{ fontWeight: 700 }}>{p.name}</span>
                  {phone && <span style={{ color: "#f4c44e" }}>{phone}</span>}
                </>
              );
              return phone ? (
                <a key={`${p.name}-${phone}`} href={`tel:${phone}`} style={PILL} aria-label={`Call ${p.name}, ${phone}`}>
                  {inner}
                </a>
              ) : (
                <span key={p.name} style={PILL}>{inner}</span>
              );
            })}
            {people.length === 0 &&
              emails.map((email) => (
                <a key={email} href={`mailto:${email}`} style={PILL}>
                  <Mail size={11} color="#f4c44e" />
                  {email}
                </a>
              ))}
          </div>
        </div>
      )}

      <div style={{ ...LABEL, borderTop: "1px solid rgba(244, 196, 78, 0.16)", paddingTop: "12px" }}>
        Register
      </div>
    </section>
  );
}
