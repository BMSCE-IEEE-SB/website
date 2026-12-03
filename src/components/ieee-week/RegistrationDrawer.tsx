"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Sparkles, Upload, Copy, Check, AlertCircle, Ticket } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import RubberSegment from "./RubberSegment";
import SlideCommit from "./SlideCommit";
import TearTicketRaw from "./TearTicket";
import type { TearTicketProps } from "@/components/reactbits/TearTicket";
import { PaperPlane } from "./PaperPlane";

const TearTicket = TearTicketRaw as React.ComponentType<TearTicketProps>;

export interface RegisterableEvent {
  id: string;
  title: string;
  chapter?: string;
  track?: string;
  day?: string;
  date?: string;
  venue?: string;
  image?: string;
  posterSrc?: string;
  src?: string;
  registration_cost?: number;
  ieee_registration_cost?: number;
  upi_id?: string;
  team_size_min?: number;
  team_size_max?: number;
  tagline?: string;
  subtitle?: string;
  event?: {
    id: string;
    title: string;
    track?: string;
    day?: string;
    date?: string;
    venue?: string;
    posterSrc?: string;
  };
}

interface NormalizedEvent {
  id: string;
  title: string;
  chapter: string;
  date: string;
  venue: string;
  image: string;
  registration_cost: number;
  ieee_registration_cost: number;
  upi_id: string;
  team_size_min: number;
  team_size_max: number;
}

export interface PaymentConfig {
  payee_vpa: string;
  payee_name: string;
  treasurer_phone: string;
}

interface RegistrationDrawerProps {
  isOpen?: boolean;
  open?: boolean;
  onClose: () => void;
  initialEvent?: string;
  events?: Array<RegisterableEvent | Record<string, unknown>>;
  selectedEvent?: RegisterableEvent | null;
  selectedItem?: RegisterableEvent | Record<string, unknown> | null;
  paymentConfig?: PaymentConfig;
}

const DEFAULT_UPI_ID = "bmsceieee@okicici";
const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  payee_vpa: "neharamiah2006-1@oksbi",
  payee_name: "Neha Ramiah",
  treasurer_phone: "6385525264",
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_PAYMENT_FILE_BYTES = 5 * 1024 * 1024;

function normalizeEvent(raw: RegisterableEvent | Record<string, unknown>, idx: number): NormalizedEvent {
  const item = raw as RegisterableEvent;
  const nested = item.event;
  const minTeam = Math.max(1, Number(item.team_size_min ?? 1) || 1);
  const maxTeam = Math.max(minTeam, Number(item.team_size_max ?? 4) || 4);
  const rawCost = item.registration_cost as unknown;
  const cost =
    rawCost !== null && rawCost !== undefined && rawCost !== "" && Number.isFinite(Number(rawCost))
      ? Math.max(0, Number(rawCost))
      : 150;
  const rawIeeeCost = item.ieee_registration_cost as unknown;
  const ieeeCost =
    rawIeeeCost !== null &&
    rawIeeeCost !== undefined &&
    rawIeeeCost !== "" &&
    Number.isFinite(Number(rawIeeeCost))
      ? Math.max(0, Number(rawIeeeCost))
      : cost;

  return {
    id: String(item.id || nested?.id || `event-${idx}`),
    title: String(item.title || nested?.title || "IEEE Week Event"),
    chapter: String(item.chapter || item.track || nested?.track || "IEEE BMSCE"),
    date: String(item.date || nested?.date || ""),
    venue: String(item.venue || nested?.venue || ""),
    image: String(item.image || item.src || item.posterSrc || nested?.posterSrc || ""),
    registration_cost: cost,
    ieee_registration_cost: ieeeCost,
    upi_id: String(item.upi_id || DEFAULT_UPI_ID),
    team_size_min: minTeam,
    team_size_max: maxTeam,
  };
}

const INPUT_STYLE: React.CSSProperties = {
  width: "100%",
  padding: "11px 14px",
  borderRadius: "12px",
  border: "1px solid rgba(244, 196, 78, 0.22)",
  background: "rgba(255, 255, 255, 0.04)",
  color: "#f7f0dc",
  fontSize: "14px",
  outline: "none",
};

const LABEL_STYLE: React.CSSProperties = {
  display: "block",
  marginBottom: "6px",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "rgba(247, 240, 220, 0.68)",
};

export default function RegistrationDrawer({
  isOpen,
  open,
  onClose,
  initialEvent,
  events,
  selectedEvent,
  selectedItem,
  paymentConfig,
}: RegistrationDrawerProps) {
  const isDrawerOpen = Boolean(isOpen ?? open);

  const resolvedPaymentConfig: PaymentConfig = {
    payee_vpa: paymentConfig?.payee_vpa || DEFAULT_PAYMENT_CONFIG.payee_vpa,
    payee_name: paymentConfig?.payee_name || DEFAULT_PAYMENT_CONFIG.payee_name,
    treasurer_phone: paymentConfig?.treasurer_phone || DEFAULT_PAYMENT_CONFIG.treasurer_phone,
  };

  const normalizedEvents = useMemo<NormalizedEvent[]>(() => {
    const source = events ?? [];
    return source
      .map((ev, idx) => normalizeEvent(ev, idx))
      .filter((ev) => !(/hacker\s*town/i.test(ev.title) && !ev.image.trim()));
  }, [events]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedEventId, setSelectedEventId] = useState<string>(
    normalizedEvents[0]?.id ?? ""
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [usn, setUsn] = useState("");
  const [phone, setPhone] = useState("");
  const [isIeeeMember, setIsIeeeMember] = useState(false);
  const [ieeeMemberId, setIeeeMemberId] = useState("");
  const [teamSize, setTeamSize] = useState("1");
  const [teamMembers, setTeamMembers] = useState<
    Array<{
      name: string;
      email: string;
      usn: string;
      isIeeeMember: boolean;
      ieeeMemberId: string;
    }>
  >([]);
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [paymentPreview, setPaymentPreview] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [ticketTorn, setTicketTorn] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const activeEvent = useMemo(
    () =>
      normalizedEvents.find((ev) => ev.id === selectedEventId) ??
      normalizedEvents[0],
    [normalizedEvents, selectedEventId]
  );

  // Sync selected event when drawer opens or selectedEvent/selectedItem/initialEvent changes
  useEffect(() => {
    if (!isDrawerOpen) return;

    const target = selectedEvent ?? selectedItem;
    let matched: NormalizedEvent | undefined;

    if (target) {
      const targetNorm = normalizeEvent(target, 0);
      matched =
        normalizedEvents.find((ev) => ev.id === targetNorm.id) ??
        normalizedEvents.find(
          (ev) => ev.title.toLowerCase() === targetNorm.title.toLowerCase()
        );
    } else if (initialEvent) {
      matched =
        normalizedEvents.find((ev) => ev.id === initialEvent) ??
        normalizedEvents.find(
          (ev) => ev.title.toLowerCase() === initialEvent.toLowerCase()
        );
    }

    const nextEvent = matched ?? normalizedEvents[0];
    const rafId = requestAnimationFrame(() => {
      if (nextEvent) {
        setSelectedEventId(nextEvent.id);
        setTeamSize(String(nextEvent.team_size_min));
      }
      setStep(1);
      setTicketTorn(false);
      setPaymentFile(null);
      setPaymentPreview(null);
      setSubmitError(null);
      setReference(null);
    });
    return () => cancelAnimationFrame(rafId);
  }, [isDrawerOpen, selectedEvent, selectedItem, initialEvent, normalizedEvents]);

  const teamSizeOptions = useMemo(() => {
    const min = activeEvent?.team_size_min ?? 1;
    const max = activeEvent?.team_size_max ?? 4;
    const opts: Array<{ value: string; label: string }> = [];
    for (let n = min; n <= max; n++) {
      opts.push({
        value: String(n),
        label: n === 1 ? "Solo" : String(n),
      });
    }
    return opts;
  }, [activeEvent]);

  if (!isDrawerOpen) return null;

  const extraCount = Math.max(0, Number(teamSize) - 1);
  const isStep1Valid =
    Boolean(activeEvent) &&
    fullName.trim().length > 1 &&
    EMAIL_RE.test(email.trim()) &&
    usn.trim().length >= 3 &&
    phone.trim().length >= 8 &&
    (!isIeeeMember || ieeeMemberId.trim().length > 0);

  const isTeamValid =
    extraCount === 0 ||
    teamMembers.slice(0, extraCount).every(
      (m) =>
        m.name.trim().length > 1 &&
        EMAIL_RE.test(m.email.trim()) &&
        m.usn.trim().length >= 3 &&
        (!m.isIeeeMember || m.ieeeMemberId.trim().length > 0)
    );

  const hasIeeeMember =
    (isIeeeMember && ieeeMemberId.trim().length > 0) ||
    teamMembers
      .slice(0, extraCount)
      .some((m) => m.isIeeeMember && m.ieeeMemberId.trim().length > 0);
  const activeCost = hasIeeeMember
    ? (activeEvent?.ieee_registration_cost ?? activeEvent?.registration_cost ?? 0)
    : (activeEvent?.registration_cost ?? 0);
  const isPaidEvent = activeCost > 0;
  const upiId = resolvedPaymentConfig.payee_vpa;
  const isStep3Valid = !isPaidEvent || Boolean(paymentFile);

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    resolvedPaymentConfig.payee_name
  )}&am=${activeCost}&cu=INR&tn=${encodeURIComponent(
    activeEvent?.title || "IEEE Week 2026"
  )}`;

  const handleCommitDetails = async () => {
    if (!isStep1Valid) {
      throw new Error("Please fill in all required participant details");
    }
    await new Promise((r) => setTimeout(r, 250));
    if (extraCount > 0) {
      setTeamMembers((prev) =>
        Array.from(
          { length: extraCount },
          (_, i) =>
            prev[i] || {
              name: "",
              email: "",
              usn: "",
              isIeeeMember: false,
              ieeeMemberId: "",
            }
        )
      );
      setStep(2);
    } else {
      setStep(3);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setPaymentFile(null);
      setPaymentPreview(null);
      setSubmitError("Please upload a PNG, JPG, or WEBP image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_PAYMENT_FILE_BYTES) {
      setPaymentFile(null);
      setPaymentPreview(null);
      setSubmitError("Payment screenshot must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setPaymentFile(file);
    setSubmitError(null);
    const reader = new FileReader();
    reader.onload = () => setPaymentPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleFinalSubmit = async () => {
    if (!activeEvent) throw new Error("No event selected");
    if (isPaidEvent && !paymentFile) {
      const msg = "Please upload your payment screenshot before submitting.";
      setSubmitError(msg);
      throw new Error(msg);
    }

    setSubmitError(null);

    const formData = new FormData();
    formData.append("eventId", activeEvent.id);
    formData.append("eventTitle", activeEvent.title);
    formData.append("fullName", fullName.trim());
    formData.append("email", email.trim());
    formData.append("usn", usn.trim().toUpperCase());
    formData.append("phone", phone.trim());
    formData.append("isIeeeMember", String(isIeeeMember));
    formData.append("ieeeMemberId", isIeeeMember ? ieeeMemberId.trim() : "");
    formData.append("teamSize", String(teamSize));
    formData.append(
      "teamMembers",
      JSON.stringify(
        teamMembers.slice(0, extraCount).map((m) => ({
          name: m.name.trim(),
          email: m.email.trim(),
          usn: m.usn.trim().toUpperCase(),
          isIeeeMember: m.isIeeeMember,
          ieeeMemberId: m.isIeeeMember ? m.ieeeMemberId.trim() : "",
        }))
      )
    );
    if (paymentFile) {
      formData.append("paymentProof", paymentFile);
    }

    const res = await fetch("/api/register-week", {
      method: "POST",
      body: formData,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errMsg =
        typeof data?.error === "string"
          ? data.error
          : "Registration failed. Please check your details and try again.";
      setSubmitError(errMsg);
      throw new Error(errMsg);
    }

    const refCode =
      data?.reference ||
      data?.registration?.reference ||
      data?.id ||
      `IEEE-${activeEvent.id.toUpperCase().slice(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`;

    setReference(String(refCode));
    setStep(4);
  };

  const handleReset = () => {
    setStep(1);
    setTicketTorn(false);
    setPaymentFile(null);
    setPaymentPreview(null);
    setSubmitError(null);
    setReference(null);
    setFullName("");
    setEmail("");
    setUsn("");
    setPhone("");
    setIsIeeeMember(false);
    setIeeeMemberId("");
    setTeamSize(String(activeEvent?.team_size_min ?? 1));
    setTeamMembers([]);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 120,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(12, 2, 6, 0.78)",
          backdropFilter: "blur(8px)",
        }}
      />

      {/* Drawer */}
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 30 }}
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          maxWidth: "460px",
          height: "100%",
          overflowY: "auto",
          background:
            "radial-gradient(circle at top right, rgba(244, 196, 78, 0.12), transparent 45%), #14030a",
          borderLeft: "1px solid rgba(244, 196, 78, 0.28)",
          padding: "26px 24px",
          color: "#f7f0dc",
          boxShadow: "-24px 0 70px rgba(0, 0, 0, 0.75)",
        }}
      >
        <div>
          {/* Header + Stepper */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid rgba(244, 196, 78, 0.16)",
              paddingBottom: "14px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Sparkles size={15} color="#f4c44e" />
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.16em",
                    textTransform: "uppercase",
                    color: "#f4c44e",
                  }}
                >
                  {step <= 3 ? `Step ${step} of 3` : "Confirmed"}
                </span>
              </div>
              <h3 style={{ fontSize: "19px", fontWeight: 700, margin: "4px 0 0", color: "#f7f0dc" }}>
                {step === 1 && "Participant Details"}
                {step === 2 && "Team Member Details"}
                {step === 3 && (isPaidEvent ? "UPI Payment & Proof" : "Confirm Free Entry")}
                {step === 4 && "Tear Your Pass"}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close registration drawer"
              style={{
                background: "rgba(244, 196, 78, 0.08)",
                border: "1px solid rgba(244, 196, 78, 0.22)",
                color: "#f7f0dc",
                cursor: "pointer",
                padding: "7px",
                borderRadius: "999px",
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Step Progress Bar */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "6px",
              marginTop: "14px",
            }}
          >
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                style={{
                  height: "3px",
                  borderRadius: "999px",
                  background:
                    s <= step
                      ? "linear-gradient(90deg, #d97706, #f4c44e)"
                      : "rgba(247, 240, 220, 0.12)",
                  transition: "background 0.3s ease",
                }}
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.form
                key="step-1"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                onSubmit={(e) => e.preventDefault()}
                style={{
                  marginTop: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "15px",
                }}
              >
                <div>
                  <label style={LABEL_STYLE}>Selected Event</label>
                  <select
                    value={activeEvent?.id ?? ""}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedEventId(nextId);
                      const nextEv = normalizedEvents.find((ev) => ev.id === nextId);
                      if (nextEv) {
                        const currentSize = Number(teamSize) || nextEv.team_size_min;
                        const clampedSize = Math.min(
                          nextEv.team_size_max,
                          Math.max(nextEv.team_size_min, currentSize)
                        );
                        setTeamSize(String(clampedSize));
                        const nextCost = hasIeeeMember
                          ? nextEv.ieee_registration_cost
                          : nextEv.registration_cost;
                        if (nextCost === 0) {
                          setPaymentFile(null);
                          setPaymentPreview(null);
                        }
                      }
                    }}
                    style={INPUT_STYLE}
                  >
                    {normalizedEvents.map((ev) => (
                      <option key={ev.id} value={ev.id} style={{ background: "#14030a", color: "#f7f0dc" }}>
                        {ev.title} ({ev.chapter}) —{" "}
                        {ev.registration_cost > 0 ? `₹${ev.registration_cost}` : "Free"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={LABEL_STYLE}>
                    Full Name <span style={{ color: "#fb7185" }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Nithin Kumar"
                    style={INPUT_STYLE}
                  />
                </div>

                <div>
                  <label style={LABEL_STYLE}>
                    Email <span style={{ color: "#fb7185" }}>*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@bmsce.ac.in"
                    style={INPUT_STYLE}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={LABEL_STYLE}>
                      USN / College ID <span style={{ color: "#fb7185" }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={usn}
                      onChange={(e) => setUsn(e.target.value)}
                      placeholder="1BM23CS001"
                      style={INPUT_STYLE}
                    />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>
                      Phone Number <span style={{ color: "#fb7185" }}>*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      style={INPUT_STYLE}
                    />
                  </div>
                </div>

                <div>
                  <label style={LABEL_STYLE}>Are you an IEEE Member?</label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    {[
                      { label: "No", value: false },
                      { label: "Yes", value: true },
                    ].map((opt) => {
                      const active = isIeeeMember === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            setIsIeeeMember(opt.value);
                            if (!opt.value) setIeeeMemberId("");
                          }}
                          style={{
                            padding: "10px 12px",
                            borderRadius: "12px",
                            border: active
                              ? "1px solid #f4c44e"
                              : "1px solid rgba(244, 196, 78, 0.22)",
                            background: active
                              ? "rgba(244, 196, 78, 0.18)"
                              : "rgba(255, 255, 255, 0.04)",
                            color: active ? "#ffe28a" : "rgba(247, 240, 220, 0.72)",
                            fontSize: "13px",
                            fontWeight: active ? 700 : 500,
                            cursor: "pointer",
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isIeeeMember && (
                  <div>
                    <label style={LABEL_STYLE}>
                      IEEE Membership ID <span style={{ color: "#fb7185" }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={ieeeMemberId}
                      onChange={(e) => setIeeeMemberId(e.target.value)}
                      placeholder="e.g. 98765432"
                      style={INPUT_STYLE}
                    />
                  </div>
                )}

                <div>
                  <label style={LABEL_STYLE}>
                    Team Size ({activeEvent?.team_size_min ?? 1}–{activeEvent?.team_size_max ?? 4})
                  </label>
                  <div style={{ marginTop: "4px" }}>
                    {teamSizeOptions.length > 1 ? (
                      <RubberSegment
                        items={teamSizeOptions as never[]}
                        value={teamSize}
                        defaultValue={teamSize}
                        onChange={(val: string) => setTeamSize(val)}
                        trackColor="#2a0a16"
                        thumbColor="#f4c44e"
                        textColor="#f7f0dc"
                        activeTextColor="#1c040d"
                        size="md"
                      />
                    ) : (
                      <div
                        style={{
                          display: "inline-flex",
                          padding: "8px 14px",
                          borderRadius: "10px",
                          background: "rgba(244, 196, 78, 0.14)",
                          border: "1px solid rgba(244, 196, 78, 0.35)",
                          color: "#f4c44e",
                          fontSize: "13px",
                          fontWeight: 600,
                        }}
                      >
                        {teamSizeOptions[0]?.label === "Solo"
                          ? "Solo Entry"
                          : `Team of ${teamSizeOptions[0]?.label}`}
                      </div>
                    )}
                  </div>
                </div>
              </motion.form>
            )}

            {step === 2 && (
              <motion.div
                key="step-team"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                style={{
                  marginTop: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                }}
              >
                {teamMembers.slice(0, extraCount).map((member, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "14px",
                      borderRadius: "14px",
                      border: "1px solid rgba(244, 196, 78, 0.22)",
                      background: "rgba(255, 255, 255, 0.03)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <p style={{ fontSize: "12px", fontWeight: 700, color: "#f4c44e", margin: 0 }}>
                      Team Member {idx + 2}
                    </p>
                    <div>
                      <label style={LABEL_STYLE}>
                        Full Name <span style={{ color: "#fb7185" }}>*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={member.name}
                        onChange={(e) => {
                          const next = [...teamMembers];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setTeamMembers(next);
                        }}
                        placeholder="Teammate name"
                        style={INPUT_STYLE}
                      />
                    </div>
                    <div>
                      <label style={LABEL_STYLE}>
                        Email <span style={{ color: "#fb7185" }}>*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={member.email}
                        onChange={(e) => {
                          const next = [...teamMembers];
                          next[idx] = { ...next[idx], email: e.target.value };
                          setTeamMembers(next);
                        }}
                        placeholder="teammate@bmsce.ac.in"
                        style={INPUT_STYLE}
                      />
                    </div>
                    <div>
                      <label style={LABEL_STYLE}>
                        USN / College ID <span style={{ color: "#fb7185" }}>*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={member.usn}
                        onChange={(e) => {
                          const next = [...teamMembers];
                          next[idx] = { ...next[idx], usn: e.target.value };
                          setTeamMembers(next);
                        }}
                        placeholder="1BM23CS002"
                        style={INPUT_STYLE}
                      />
                    </div>
                    <div>
                      <label style={LABEL_STYLE}>IEEE Member?</label>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                        {[
                          { label: "No", value: false },
                          { label: "Yes", value: true },
                        ].map((opt) => {
                          const active = member.isIeeeMember === opt.value;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => {
                                const next = [...teamMembers];
                                next[idx] = {
                                  ...next[idx],
                                  isIeeeMember: opt.value,
                                  ieeeMemberId: opt.value ? next[idx].ieeeMemberId : "",
                                };
                                setTeamMembers(next);
                              }}
                              style={{
                                padding: "9px 12px",
                                borderRadius: "10px",
                                border: active
                                  ? "1px solid #f4c44e"
                                  : "1px solid rgba(244, 196, 78, 0.22)",
                                background: active
                                  ? "rgba(244, 196, 78, 0.18)"
                                  : "rgba(255, 255, 255, 0.04)",
                                color: active ? "#ffe28a" : "rgba(247, 240, 220, 0.72)",
                                fontSize: "12.5px",
                                fontWeight: active ? 700 : 500,
                                cursor: "pointer",
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {member.isIeeeMember && (
                      <div>
                        <label style={LABEL_STYLE}>
                          IEEE Membership ID <span style={{ color: "#fb7185" }}>*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={member.ieeeMemberId}
                          onChange={(e) => {
                            const next = [...teamMembers];
                            next[idx] = { ...next[idx], ieeeMemberId: e.target.value };
                            setTeamMembers(next);
                          }}
                          placeholder="e.g. 98765432"
                          style={INPUT_STYLE}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                style={{
                  marginTop: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                }}
              >
                {isPaidEvent ? (
                  <>
                    {/* QR + UPI Card */}
                    <div
                      style={{
                        borderRadius: "16px",
                        border: "1px solid rgba(244, 196, 78, 0.3)",
                        background: "rgba(244, 196, 78, 0.06)",
                        padding: "18px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        textAlign: "center",
                      }}
                    >
                      <span
                        style={{
                          marginBottom: "10px",
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "4px 10px",
                          borderRadius: "999px",
                          fontSize: "11px",
                          fontWeight: 700,
                          letterSpacing: "0.06em",
                          textTransform: "uppercase",
                          background: hasIeeeMember
                            ? "rgba(52, 211, 153, 0.16)"
                            : "rgba(244, 196, 78, 0.14)",
                          border: hasIeeeMember
                            ? "1px solid rgba(52, 211, 153, 0.4)"
                            : "1px solid rgba(244, 196, 78, 0.32)",
                          color: hasIeeeMember ? "#6ee7b7" : "#ffe28a",
                        }}
                      >
                        {hasIeeeMember ? "IEEE Member Rate Applied" : "Non-IEEE Rate"}
                      </span>

                      <div
                        style={{
                          padding: "10px",
                          borderRadius: "14px",
                          background: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: "0 10px 28px rgba(0,0,0,0.45)",
                        }}
                      >
                        <QRCodeSVG
                          value={upiDeepLink}
                          size={120}
                          bgColor="#ffffff"
                          fgColor="#1c040d"
                          level="M"
                        />
                      </div>

                      <p
                        style={{
                          marginTop: "12px",
                          fontSize: "14px",
                          fontWeight: 700,
                          color: "#f7f0dc",
                        }}
                      >
                        Scan &amp; Pay ₹{activeCost} · {activeEvent?.title}
                      </p>
                      <p style={{ fontSize: "12px", color: "rgba(247, 240, 220, 0.65)", marginTop: "2px" }}>
                        {activeEvent?.chapter}
                      </p>
                      <p style={{ fontSize: "12px", color: "rgba(247, 240, 220, 0.78)", marginTop: "6px" }}>
                        Payee: {resolvedPaymentConfig.payee_name} · Phone: +91{" "}
                        {resolvedPaymentConfig.treasurer_phone}
                      </p>

                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        style={{
                          marginTop: "10px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "6px 12px",
                          borderRadius: "999px",
                          border: "1px solid rgba(244, 196, 78, 0.28)",
                          background: "rgba(28, 4, 13, 0.7)",
                          color: "#f4c44e",
                          fontSize: "12px",
                          fontFamily: "monospace",
                          cursor: "pointer",
                        }}
                      >
                        <span>{upiId}</span>
                        {copiedUpi ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                    </div>

                    {/* Screenshot Upload */}
                    <div>
                      <label style={LABEL_STYLE}>
                        Upload Payment Screenshot <span style={{ color: "#fb7185" }}>*</span>
                      </label>
                      <label
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                          padding: "18px",
                          borderRadius: "14px",
                          border: "1px dashed rgba(244, 196, 78, 0.34)",
                          background: "rgba(255, 255, 255, 0.03)",
                          cursor: "pointer",
                          textAlign: "center",
                        }}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          style={{ display: "none" }}
                        />
                        {paymentPreview ? (
                          <img
                            src={paymentPreview}
                            alt="Payment proof"
                            style={{
                              maxHeight: "120px",
                              borderRadius: "10px",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <>
                            <Upload size={22} color="#f4c44e" />
                            <span
                              style={{
                                fontSize: "13px",
                                color: "rgba(247, 240, 220, 0.76)",
                              }}
                            >
                              Click to upload payment screenshot
                            </span>
                          </>
                        )}
                      </label>
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      borderRadius: "16px",
                      border: "1px solid rgba(52, 211, 153, 0.35)",
                      background: "rgba(52, 211, 153, 0.08)",
                      padding: "20px",
                      textAlign: "center",
                    }}
                  >
                    <Ticket size={28} color="#34d399" style={{ margin: "0 auto 10px" }} />
                    <p style={{ fontSize: "15px", fontWeight: 700, color: "#f7f0dc", margin: 0 }}>
                      Free Entry — No payment required
                    </p>
                    <p
                      style={{
                        fontSize: "13px",
                        color: "rgba(247, 240, 220, 0.72)",
                        marginTop: "6px",
                      }}
                    >
                      {activeEvent?.title} · Team of {teamSize}
                    </p>
                    <p
                      style={{
                        fontSize: "12px",
                        color: "rgba(247, 240, 220, 0.56)",
                        marginTop: "8px",
                      }}
                    >
                      Slide below to confirm your registration and generate your pass.
                    </p>
                  </div>
                )}

                {submitError && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "rgba(251, 113, 133, 0.12)",
                      border: "1px solid rgba(251, 113, 133, 0.35)",
                      color: "#fda4af",
                      fontSize: "12px",
                    }}
                  >
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{submitError}</span>
                  </div>
                )}
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                style={{
                  marginTop: "24px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                }}
              >
                {!ticketTorn ? (
                  <>
                    <div style={{ width: "100%", display: "flex", justifyContent: "center" }}>
                      <TearTicket onTear={() => setTicketTorn(true)}>
                        <div
                          style={{
                            padding: "16px 18px",
                            textAlign: "left",
                            color: "#1c040d",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            height: "100%",
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                letterSpacing: "0.14em",
                                textTransform: "uppercase",
                                opacity: 0.68,
                              }}
                            >
                              IEEE WEEK 2026 · BMSCE
                            </div>
                            <div
                              style={{
                                fontSize: "18px",
                                fontWeight: 800,
                                marginTop: "4px",
                                lineHeight: 1.15,
                              }}
                            >
                              {activeEvent?.title}
                            </div>
                            {reference && (
                              <div
                                style={{
                                  marginTop: "6px",
                                  display: "inline-block",
                                  padding: "2px 8px",
                                  borderRadius: "999px",
                                  background: "rgba(28, 4, 13, 0.1)",
                                  fontFamily: "monospace",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                }}
                              >
                                REF: {reference}
                              </div>
                            )}
                          </div>
                          <div
                            style={{
                              marginTop: "14px",
                              fontSize: "12px",
                              display: "flex",
                              justifyContent: "space-between",
                              borderTop: "1px dashed rgba(0,0,0,0.2)",
                              paddingTop: "8px",
                            }}
                          >
                            <span>{fullName || "Attendee"}</span>
                            <span style={{ fontWeight: 700 }}>Team of {teamSize}</span>
                          </div>
                        </div>
                      </TearTicket>
                    </div>
                    <p
                      style={{
                        marginTop: "16px",
                        fontSize: "12px",
                        color: "rgba(247, 240, 220, 0.65)",
                      }}
                    >
                      Drag / tear the ticket stub above to confirm your pass
                    </p>
                  </>
                ) : (
                  <div style={{ width: "100%", marginTop: "8px" }}>
                    {reference && (
                      <div
                        style={{
                          marginBottom: "14px",
                          padding: "8px 14px",
                          borderRadius: "999px",
                          display: "inline-block",
                          border: "1px solid rgba(244, 196, 78, 0.35)",
                          background: "rgba(244, 196, 78, 0.1)",
                          color: "#f4c44e",
                          fontFamily: "monospace",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      >
                        Reference: {reference}
                      </div>
                    )}
                    <PaperPlane
                      to={email}
                      defaultName="BMSCE IEEE SB"
                      defaultMessage={`Pass confirmed for ${activeEvent?.title} (Team of ${teamSize}). Ref: ${reference ?? "N/A"}`}
                      sentTitle="Your ticket will be sent as an email!"
                      accent="#f4c44e"
                      watermark={false}
                      autoSend={true}
                    />
                    <button
                      type="button"
                      onClick={handleReset}
                      style={{
                        marginTop: "14px",
                        padding: "10px 20px",
                        borderRadius: "999px",
                        border: "1px solid rgba(244, 196, 78, 0.3)",
                        background: "transparent",
                        color: "#f7f0dc",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Register Another
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Actions */}
        {step === 1 && (
          <div
            style={{
              marginTop: "24px",
              borderTop: "1px solid rgba(244, 196, 78, 0.16)",
              paddingTop: "18px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {!isStep1Valid && (
              <p
                style={{
                  marginBottom: "10px",
                  textAlign: "center",
                  fontSize: "11px",
                  color: "rgba(247, 240, 220, 0.55)",
                }}
              >
                Fill in Name, Email, USN &amp; Phone, then slide to continue
              </p>
            )}
            <SlideCommit
              label="Slide to Continue"
              doneLabel="Confirmed"
              errorLabel="Check Details"
              onConfirm={handleCommitDetails}
              onDone={() => {}}
              onError={() => {}}
              icon={undefined}
              trackColor="#2a0a16"
              handleColor="#f4c44e"
              successColor="#34d399"
              disabled={!isStep1Valid}
            />
          </div>
        )}

        {step === 2 && (
          <div
            style={{
              marginTop: "24px",
              borderTop: "1px solid rgba(244, 196, 78, 0.16)",
              paddingTop: "18px",
              display: "flex",
              gap: "10px",
            }}
          >
            <button
              type="button"
              onClick={() => setStep(1)}
              style={{
                padding: "12px 16px",
                borderRadius: "999px",
                border: "1px solid rgba(244, 196, 78, 0.25)",
                background: "transparent",
                color: "#f7f0dc",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Back
            </button>
            <button
              type="button"
              disabled={!isTeamValid}
              onClick={() => setStep(3)}
              style={{
                flex: 1,
                padding: "12px 18px",
                borderRadius: "999px",
                border: "none",
                background: isTeamValid
                  ? "linear-gradient(90deg, #d97706, #f4c44e)"
                  : "rgba(247, 240, 220, 0.1)",
                color: isTeamValid ? "#1c040d" : "rgba(247, 240, 220, 0.35)",
                fontSize: "13px",
                fontWeight: 700,
                cursor: isTeamValid ? "pointer" : "not-allowed",
              }}
            >
              {isPaidEvent ? "Continue to Payment →" : "Continue to Confirm →"}
            </button>
          </div>
        )}

        {step === 3 && (
          <div
            style={{
              marginTop: "24px",
              borderTop: "1px solid rgba(244, 196, 78, 0.16)",
              paddingTop: "18px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <SlideCommit
              label={isPaidEvent ? "Slide to Submit" : "Slide to Register"}
              doneLabel="Registered!"
              errorLabel="Failed — Retry"
              onConfirm={handleFinalSubmit}
              onDone={() => {}}
              onError={() => {}}
              icon={undefined}
              trackColor="#2a0a16"
              handleColor="#f4c44e"
              successColor="#34d399"
              disabled={!isStep3Valid}
            />
            <button
              type="button"
              onClick={() => setStep(extraCount > 0 ? 2 : 1)}
              style={{
                padding: "8px 16px",
                borderRadius: "999px",
                border: "1px solid rgba(244, 196, 78, 0.22)",
                background: "transparent",
                color: "rgba(247, 240, 220, 0.78)",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              &larr; Back
            </button>
          </div>
        )}
      </motion.aside>
    </div>
  );
}
