"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { X, Sparkles, Upload, Copy, Check, AlertCircle, Ticket } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import RubberSegment from "./RubberSegment";
import SlideCommit from "./SlideCommit";
import TearTicketRaw from "./TearTicket";
import type { TearTicketProps } from "@/components/reactbits/TearTicket";
import { PaperPlane } from "./PaperPlane";
import TicketConfirmation from "./TicketConfirmation";
import EventInfoSection from "./EventInfoSection";
import { DUR, haptic, prefersReducedMotion } from "./motion";
import "./motion.css";
import {
  clearDraft,
  clearEventDraft,
  hasIdentity,
  loadDraft,
  saveDraft,
} from "@/lib/registration-draft";

const TearTicket = TearTicketRaw as React.ComponentType<TearTicketProps>;

export interface RegisterableEvent {
  id: string;
  title: string;
  chapter?: string;
  track?: string;
  day?: string;
  date?: string;
  time?: string;
  venue?: string;
  image?: string;
  posterSrc?: string;
  src?: string;
  registration_cost?: number;
  ieee_registration_cost?: number;
  registration_url?: string | null;
  upi_id?: string;
  team_size_min?: number;
  team_size_max?: number;
  tagline?: string;
  subtitle?: string;
  category?: string;
  description?: string;
  coordinators?: string[];
  registration_deadline?: string | null;
  capacity?: number | null;
  seats_left?: number | null;
  registration_status?: "open" | "closed" | "full";
  eligibility?: string;
  prerequisites?: string;
  rules?: string;
  poc_contacts?: Array<{ name: string; phone?: string; role?: string }>;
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
  time: string;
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
  /** When set, the step-1 poster header gets this view-transition-name so a clicked poster can morph into it. */
  sharedPosterName?: string;
}

const EASE_OUT_ARR = [0.22, 1, 0.36, 1] as [number, number, number, number];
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
    time: String(item.time || ""),
    venue: String(item.venue || nested?.venue || ""),
    image: String(item.image || item.src || item.posterSrc || nested?.posterSrc || ""),
    registration_cost: cost,
    ieee_registration_cost: ieeeCost,
    upi_id: String(item.upi_id || DEFAULT_UPI_ID),
    team_size_min: minTeam,
    team_size_max: maxTeam,
  };
}

// Mobile + a11y rules. Inline styles win by default, so these use !important.
// .rd-root resets the text styles the IEEE Week page puts on <body> (uppercase, heavy) so the drawer reads the same on every page.
const DRAWER_CSS = `
.rd-root { font-family: var(--font-inter), ui-sans-serif, system-ui, sans-serif; font-size: 16px; font-weight: 400; line-height: 1.5; letter-spacing: normal; text-transform: none; }
.rd-drawer *, .rd-drawer *::before, .rd-drawer *::after { box-sizing: border-box; }
.rd-drawer :focus-visible { outline: 2px solid #f4c44e !important; outline-offset: 2px; }
.rd-upload:focus-within { outline: 2px solid #f4c44e; outline-offset: 2px; }
.rd-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; opacity: 0; }
.rd-backdrop { animation: rd-fade-in var(--iw-dur-base) var(--iw-ease-out) both; }
.rd-root.rd-closing .rd-backdrop { animation: rd-fade-out var(--iw-dur-base) var(--iw-ease-in) both; }
@keyframes rd-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes rd-fade-out { from { opacity: 1; } to { opacity: 0; } }
.rd-drawer { animation: rd-slide-in var(--iw-dur-slow) var(--iw-spring) both; will-change: transform; }
.rd-root.rd-closing .rd-drawer { animation: rd-slide-out var(--iw-dur-base) var(--iw-ease-in) both; }
@keyframes rd-slide-in { from { transform: translate3d(100%, 0, 0); } to { transform: translate3d(0, 0, 0); } }
@keyframes rd-slide-out { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(100%, 0, 0); } }
@keyframes rd-sheet-in { from { transform: translate3d(0, 100%, 0); } to { transform: translate3d(0, 0, 0); } }
@keyframes rd-sheet-out { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(0, 100%, 0); } }
/* The spring overshoots past rest; this strip keeps the exposed edge the drawer colour. */
.rd-root.rd-closing .rd-spring-fill { display: none; }
.rd-spring-fill { opacity: 0; animation: rd-fade-in 1ms linear 90ms both; position: fixed; top: 0; right: 0; bottom: 0; width: 96px; background: #14030a; z-index: 5; pointer-events: none; }
.rd-progress-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #d97706, #f4c44e); transform-origin: left center; transition: transform var(--iw-dur-slow) var(--iw-ease-out); }
.rd-drawer .rd-input { transition: border-color var(--iw-dur-fast) var(--iw-ease-out), box-shadow var(--iw-dur-fast) var(--iw-ease-out), background-color var(--iw-dur-fast) var(--iw-ease-out); }
.rd-drawer .rd-input:focus { border-color: rgba(244, 196, 78, 0.75) !important; background-color: rgba(255, 255, 255, 0.07) !important; box-shadow: 0 0 0 3px rgba(244, 196, 78, 0.16); }
.rd-err { animation: rd-shake 380ms var(--iw-ease-out) both; }
@keyframes rd-shake {
  0% { opacity: 0; transform: translate3d(0, -4px, 0); }
  25% { opacity: 1; transform: translate3d(-5px, 0, 0); }
  50% { transform: translate3d(4px, 0, 0); }
  75% { transform: translate3d(-2px, 0, 0); }
  100% { opacity: 1; transform: translate3d(0, 0, 0); }
}
.rd-poster { position: relative; flex-shrink: 0; width: 100%; height: clamp(120px, 28vh, 230px); border-radius: 16px; overflow: hidden; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(244, 196, 78, 0.22); }
.rd-poster img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center 25%; }
.rd-poster::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(to bottom, rgba(20, 3, 10, 0) 45%, rgba(20, 3, 10, 0.92) 100%); }
@media (max-width: 767px) {
  .rd-drawer { animation-name: rd-sheet-in; }
  .rd-root.rd-closing .rd-drawer { animation-name: rd-sheet-out; }
  .rd-spring-fill { top: auto; left: 0; width: auto; height: 160px; }
}
@media (prefers-reduced-motion: reduce) {
  .rd-drawer, .rd-backdrop, .rd-err { animation-duration: 1ms !important; }
  .rd-spring-fill { display: none; }
}
@media (max-width: 767px) {
  .rd-drawer { max-width: 100% !important; padding: 16px 16px 12px !important; }
  .rd-drawer .rd-input { min-height: 44px !important; font-size: 16px !important; }
  .rd-drawer .rd-btn { min-height: 44px !important; font-size: 14px !important; }
  .rd-drawer .rd-grid2 { grid-template-columns: minmax(0, 1fr) !important; }
  .rd-drawer .rd-close { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; }
}
`;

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
  sharedPosterName,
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
  const [teamName, setTeamName] = useState("");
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
  const [fileError, setFileError] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [restored, setRestored] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [dir, setDir] = useState<1 | -1>(1);
  const [closing, setClosing] = useState(false);
  const [ticketShown, setTicketShown] = useState(false);
  const [posterBad, setPosterBad] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backdropPointerDownRef = useRef(false);
  const uid = useId();
  const drawerRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Plays the exit animation, then tells the parent to close.
  const requestClose = useCallback(() => {
    if (closeTimer.current) return;
    if (prefersReducedMotion()) {
      onCloseRef.current();
      return;
    }
    setClosing(true);
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      setClosing(false);
      onCloseRef.current();
    }, DUR.base);
  }, []);
  useEffect(() => {
    backdropPointerDownRef.current = false;
  }, [isDrawerOpen]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = null;
    },
    []
  );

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
      const draft = loadDraft();
      const id = draft.identity;
      const eventDraft = nextEvent ? draft.events[nextEvent.id] : undefined;
      if (nextEvent) {
        setSelectedEventId(nextEvent.id);
        const savedSize = Number(eventDraft?.teamSize);
        const size = Number.isFinite(savedSize)
          ? Math.min(nextEvent.team_size_max, Math.max(nextEvent.team_size_min, savedSize))
          : nextEvent.team_size_min;
        setTeamSize(String(size));
      }
      setFullName(id.fullName);
      setEmail(id.email);
      setUsn(id.usn);
      setPhone(id.phone);
      setIsIeeeMember(id.isIeeeMember);
      setIeeeMemberId(id.ieeeMemberId);
      setTeamMembers(Array.isArray(eventDraft?.teamMembers) ? eventDraft.teamMembers : []);
      setTeamName(typeof eventDraft?.teamName === "string" ? eventDraft.teamName : "");
      setRestored(hasIdentity(id));
      setHydrated(true);
      setStep(1);
      setTicketTorn(false);
      setTicketShown(false);
      setPaymentFile(null);
      setPaymentPreview(null);
      setSubmitError(null);
      setFileError(null);
      setReference(null);
    });
    return () => cancelAnimationFrame(rafId);
  }, [isDrawerOpen, selectedEvent, selectedItem, initialEvent, normalizedEvents]);

  // Stop saving while closed so a reopen restores from storage before any write.
  useEffect(() => {
    if (!isDrawerOpen) {
      const t = requestAnimationFrame(() => setHydrated(false));
      return () => cancelAnimationFrame(t);
    }
  }, [isDrawerOpen]);

  // Persist the draft (never the payment file). Skipped on the confirmation step.
  useEffect(() => {
    if (!isDrawerOpen || !hydrated || step === 4) return;
    saveDraft(
      { fullName, email, usn, phone, isIeeeMember, ieeeMemberId },
      selectedEventId,
      { teamSize, teamMembers, teamName }
    );
  }, [
    isDrawerOpen,
    hydrated,
    step,
    fullName,
    email,
    usn,
    phone,
    isIeeeMember,
    ieeeMemberId,
    selectedEventId,
    teamSize,
    teamMembers,
    teamName,
  ]);

  // Browser/phone Back closes the drawer (instead of leaving the page). Keeps Next's own history
  // state on the pushed entry so the router still recognises it.
  useEffect(() => {
    if (!isDrawerOpen) return;
    window.history.pushState({ ...(window.history.state ?? {}), iwDrawer: true }, "");
    const onPop = () => {
      window.removeEventListener("popstate", onPop);
      requestClose();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // Closed by the X / backdrop / Esc: drop the entry we added. Skipped if Back already did, or we navigated away.
      if (window.history.state?.iwDrawer) window.history.back();
    };
  }, [isDrawerOpen, requestClose]);

  // While open the page underneath stays put, and the IEEE Week scroll scene ignores scrolling (html.iw-drawer-open).
  useEffect(() => {
    if (!isDrawerOpen) return;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    root.classList.add("iw-drawer-open");
    return () => {
      root.style.overflow = prevOverflow;
      root.classList.remove("iw-drawer-open");
    };
  }, [isDrawerOpen]);

  // ESC closes; focus moves into the drawer on open.
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const f = requestAnimationFrame(() => drawerRef.current?.focus());
    return () => {
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(f);
      previouslyFocused?.focus?.();
    };
  }, [isDrawerOpen, requestClose]);

  // Short buzz when an error message appears.
  useEffect(() => {
    if (fileError || submitError) haptic([30, 40, 30]);
  }, [fileError, submitError]);

  // Move focus to the drawer when the step changes so keyboard/screen-reader users keep their place.
  const prevStepRef = useRef(step);
  useEffect(() => {
    if (prevStepRef.current !== step) {
      prevStepRef.current = step;
      drawerRef.current?.focus({ preventScroll: true });
    }
  }, [step]);

  // After the tear + paper plane sequence plays, reveal the ticket.
  useEffect(() => {
    if (step !== 4 || !ticketTorn || ticketShown) return;
    const t = setTimeout(() => setTicketShown(true), prefersReducedMotion() ? 400 : 2900);
    return () => clearTimeout(t);
  }, [step, ticketTorn, ticketShown]);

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

  const slideDistance = reduceMotion ? 0 : 36;
  const stepVariants = {
    enter: (d: number) => ({ opacity: 0, x: d * slideDistance }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: d * -slideDistance }),
  };
  const stepTransition = {
    duration: (reduceMotion ? 0.01 : DUR.base / 1000),
    ease: EASE_OUT_ARR,
  };

  const extraCount = Math.max(0, Number(teamSize) - 1);
  const isTeamEvent = (activeEvent?.team_size_max ?? 1) > 1;
  const emailInvalid = email.trim().length > 0 && !EMAIL_RE.test(email.trim());
  const activeRaw = (events ?? []).find((e) => String((e as RegisterableEvent).id) === activeEvent?.id) as
    | RegisterableEvent
    | undefined;
  const registrationOpen = !activeRaw?.registration_status || activeRaw.registration_status === "open";
  const isStep1Valid =
    Boolean(activeEvent) &&
    registrationOpen &&
    fullName.trim().length > 1 &&
    EMAIL_RE.test(email.trim()) &&
    usn.trim().length >= 3 &&
    phone.trim().length >= 8 &&
    (!isIeeeMember || ieeeMemberId.trim().length > 0) &&
    (!isTeamEvent || extraCount === 0 || teamName.trim().length > 1);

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

  const goStep = (next: 1 | 2 | 3 | 4) => {
    setDir(next >= step ? 1 : -1);
    haptic(10);
    setStep(next);
  };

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
      goStep(2);
    } else {
      goStep(3);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reject = (msg: string) => {
      setPaymentFile(null);
      setPaymentPreview(null);
      setFileError(msg);
      e.target.value = "";
    };
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
      reject(
        isHeic
          ? "HEIC photos are not supported. Take a screenshot instead, or export the image as PNG or JPG."
          : "That file type is not supported. Please upload a PNG, JPG, or WEBP image."
      );
      return;
    }
    if (file.size > MAX_PAYMENT_FILE_BYTES) {
      reject(
        `That image is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please upload a screenshot of 5 MB or less.`
      );
      return;
    }
    setPaymentFile(file);
    setFileError(null);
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
    formData.append("teamName", extraCount > 0 ? teamName.trim() : "");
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

    // Registered: drop this event's team fields, keep identity for the next event.
    clearEventDraft(activeEvent.id);
    setReference(String(refCode));
    setTicketShown(false);
    setDir(1);
    haptic([20, 40, 20]);
    setStep(4);
  };

  const handleReset = () => {
    // Keeps the identity fields so another event needs no retyping.
    setDir(-1);
    haptic(10);
    setStep(1);
    setTicketTorn(false);
    setTicketShown(false);
    setPaymentFile(null);
    setPaymentPreview(null);
    setSubmitError(null);
    setFileError(null);
    setReference(null);
    setCopiedRef(false);
    setTeamSize(String(activeEvent?.team_size_min ?? 1));
    setTeamMembers([]);
    setTeamName("");
    setRestored(hasIdentity({ fullName, email, usn, phone, isIeeeMember, ieeeMemberId }));
  };

  const handleClearDraft = () => {
    clearDraft();
    setFullName("");
    setEmail("");
    setUsn("");
    setPhone("");
    setIsIeeeMember(false);
    setIeeeMemberId("");
    setTeamSize(String(activeEvent?.team_size_min ?? 1));
    setTeamMembers([]);
    setTeamName("");
    setRestored(false);
  };

  const handleCopyRef = () => {
    if (!reference) return;
    navigator.clipboard?.writeText(reference);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

  return (
    <div
      className={`rd-root${closing ? " rd-closing" : ""}`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 120,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      {/* Backdrop */}
      <div
        className="rd-backdrop"
        onPointerDown={() => {
          backdropPointerDownRef.current = true;
        }}
        onPointerCancel={() => {
          backdropPointerDownRef.current = false;
        }}
        onClick={() => {
          if (!backdropPointerDownRef.current) return;
          backdropPointerDownRef.current = false;
          requestClose();
        }}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(12, 2, 6, 0.78)",
          backdropFilter: "blur(8px)",
        }}
      />

      {/* Drawer */}
      <style>{DRAWER_CSS}</style>
      <div className="rd-spring-fill" aria-hidden="true" />
      <aside
        ref={drawerRef}
        className="rd-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Register for ${activeEvent?.title ?? "IEEE Week"}`}
        tabIndex={-1}
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          width: "100%",
          maxWidth: "460px",
          height: "100dvh",
          overflow: "hidden",
          outline: "none",
          background:
            "radial-gradient(circle at top right, rgba(244, 196, 78, 0.12), transparent 45%), #14030a",
          borderLeft: "1px solid rgba(244, 196, 78, 0.28)",
          padding: "26px 24px",
          color: "#f7f0dc",
          boxShadow: "-24px 0 70px rgba(0, 0, 0, 0.75)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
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
              onClick={requestClose}
              aria-label="Close registration drawer"
              className="rd-close iw-press"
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
            role="progressbar"
            aria-label="Registration progress"
            aria-valuemin={1}
            aria-valuemax={3}
            aria-valuenow={Math.min(step, 3)}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "6px",
              marginTop: "14px",
              flexShrink: 0,
            }}
          >
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                style={{
                  height: "3px",
                  borderRadius: "999px",
                  overflow: "hidden",
                  background: "rgba(247, 240, 220, 0.12)",
                }}
              >
                <div
                  className="rd-progress-fill"
                  style={{
                    transform: s <= step ? "scaleX(1)" : "scaleX(0)",
                    transitionDelay: s <= step ? `${Math.max(0, s - 1) * 60}ms` : "0ms",
                  }}
                />
              </div>
            ))}
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overflowX: "hidden",
              WebkitOverflowScrolling: "touch",
              overscrollBehavior: "contain",
              paddingBottom: "8px",
            }}
          >
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            {step === 1 && (
              <motion.form
                key="step-1"
                custom={dir}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={stepTransition}
                onSubmit={(e) => e.preventDefault()}
                style={{
                  marginTop: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "15px",
                }}
              >
                {activeEvent?.image && posterBad !== activeEvent.image && (
                  <div
                    className="rd-poster"
                    style={sharedPosterName ? ({ viewTransitionName: sharedPosterName } as React.CSSProperties) : undefined}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeEvent.image}
                      alt=""
                      decoding="async"
                      draggable={false}
                      onError={() => setPosterBad(activeEvent.image)}
                    />
                  </div>
                )}

                {activeEvent && (
                  <EventInfoSection
                    key={activeEvent.id}
                    event={activeEvent}
                    raw={activeRaw}
                  />
                )}

                {restored && (
                  <div
                    role="status"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      padding: "8px 12px",
                      borderRadius: "10px",
                      background: "rgba(52, 211, 153, 0.1)",
                      border: "1px solid rgba(52, 211, 153, 0.3)",
                      color: "#6ee7b7",
                      fontSize: "12px",
                    }}
                  >
                    <span>Restored your details</span>
                    <button
                      type="button"
                      className="rd-btn iw-press"
                      onClick={handleClearDraft}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#ffe28a",
                        fontSize: "12px",
                        fontWeight: 700,
                        textDecoration: "underline",
                        cursor: "pointer",
                        padding: "4px 6px",
                      }}
                    >
                      Clear
                    </button>
                  </div>
                )}

                <div>
                  <label htmlFor={`${uid}-event`} style={LABEL_STYLE}>Selected Event</label>
                  <select
                    id={`${uid}-event`}
                    className="rd-input"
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
                  <label htmlFor={`${uid}-name`} style={LABEL_STYLE}>
                    Full Name <span style={{ color: "#fb7185" }}>*</span>
                  </label>
                  <input
                    id={`${uid}-name`}
                    className="rd-input"
                    autoComplete="name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Nithin Kumar"
                    style={INPUT_STYLE}
                  />
                </div>

                <div>
                  <label htmlFor={`${uid}-email`} style={LABEL_STYLE}>
                    Email <span style={{ color: "#fb7185" }}>*</span>
                  </label>
                  <input
                    id={`${uid}-email`}
                    className="rd-input"
                    autoComplete="email"
                    type="email"
                    required
                    value={email}
                    aria-invalid={emailInvalid}
                    aria-describedby={emailInvalid ? `${uid}-email-err` : undefined}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@bmsce.ac.in"
                    style={INPUT_STYLE}
                  />
                  {emailInvalid && (
                    <p
                      id={`${uid}-email-err`}
                      className="rd-err"
                      role="alert"
                      style={{ margin: "6px 0 0", fontSize: "12px", color: "#fda4af" }}
                    >
                      Enter a valid email address, like you@bmsce.ac.in.
                    </p>
                  )}
                </div>

                <div className="rd-grid2" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: "12px" }}>
                  <div>
                    <label htmlFor={`${uid}-usn`} style={LABEL_STYLE}>
                      USN / College ID <span style={{ color: "#fb7185" }}>*</span>
                    </label>
                    <input
                      id={`${uid}-usn`}
                      className="rd-input"
                      autoCapitalize="characters"
                      type="text"
                      required
                      value={usn}
                      onChange={(e) => setUsn(e.target.value)}
                      placeholder="1BM23CS001"
                      style={INPUT_STYLE}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${uid}-phone`} style={LABEL_STYLE}>
                      Phone Number <span style={{ color: "#fb7185" }}>*</span>
                    </label>
                    <input
                      id={`${uid}-phone`}
                      className="rd-input"
                      autoComplete="tel"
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
                  <span id={`${uid}-ieee-q`} style={{ ...LABEL_STYLE, display: "block" }}>
                    Are you an IEEE Member?
                  </span>
                  <div
                    role="group"
                    aria-labelledby={`${uid}-ieee-q`}
                    style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}
                  >
                    {[
                      { label: "No", value: false },
                      { label: "Yes", value: true },
                    ].map((opt) => {
                      const active = isIeeeMember === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          className="rd-btn iw-press"
                          aria-pressed={active}
                          onClick={() => {
                            haptic(10);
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
                    <label htmlFor={`${uid}-ieee-id`} style={LABEL_STYLE}>
                      IEEE Membership ID <span style={{ color: "#fb7185" }}>*</span>
                    </label>
                    <input
                      id={`${uid}-ieee-id`}
                      className="rd-input"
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
                  <label id={`${uid}-team-size`} style={LABEL_STYLE}>
                    Team Size ({activeEvent?.team_size_min ?? 1}–{activeEvent?.team_size_max ?? 4})
                  </label>
                  <div style={{ marginTop: "4px" }}>
                    {teamSizeOptions.length > 1 ? (
                      <RubberSegment
                        items={teamSizeOptions as never[]}
                        value={teamSize}
                        defaultValue={teamSize}
                        onChange={(val: string) => {
                          haptic(10);
                          setTeamSize(val);
                        }}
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

                {isTeamEvent && Number(teamSize) > 1 && (
                  <div>
                    <label htmlFor={`${uid}-team-name`} style={LABEL_STYLE}>
                      Team Name <span style={{ color: "#fb7185" }}>*</span>
                    </label>
                    <input
                      id={`${uid}-team-name`}
                      className="rd-input"
                      autoComplete="off"
                      type="text"
                      required
                      maxLength={80}
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Your team's name"
                      style={INPUT_STYLE}
                    />
                  </div>
                )}
              </motion.form>
            )}

            {step === 2 && (
              <motion.div
                key="step-team"
                custom={dir}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={stepTransition}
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
                      <label htmlFor={`${uid}-tm${idx}-name`} style={LABEL_STYLE}>
                        Full Name <span style={{ color: "#fb7185" }}>*</span>
                      </label>
                      <input
                        id={`${uid}-tm${idx}-name`}
                        className="rd-input"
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
                      <label htmlFor={`${uid}-tm${idx}-email`} style={LABEL_STYLE}>
                        Email <span style={{ color: "#fb7185" }}>*</span>
                      </label>
                      <input
                        id={`${uid}-tm${idx}-email`}
                        className="rd-input"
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
                      <label htmlFor={`${uid}-tm${idx}-usn`} style={LABEL_STYLE}>
                        USN / College ID <span style={{ color: "#fb7185" }}>*</span>
                      </label>
                      <input
                        id={`${uid}-tm${idx}-usn`}
                        className="rd-input"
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
                      <span id={`${uid}-tm${idx}-q`} style={{ ...LABEL_STYLE, display: "block" }}>IEEE Member?</span>
                      <div role="group" aria-labelledby={`${uid}-tm${idx}-q`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                        {[
                          { label: "No", value: false },
                          { label: "Yes", value: true },
                        ].map((opt) => {
                          const active = member.isIeeeMember === opt.value;
                          return (
                            <button
                              key={opt.label}
                              type="button" className="rd-btn iw-press" aria-pressed={active}
                              onClick={() => {
                                haptic(10);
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
                        <label htmlFor={`${uid}-tm${idx}-ieee`} style={LABEL_STYLE}>
                          IEEE Membership ID <span style={{ color: "#fb7185" }}>*</span>
                        </label>
                        <input
                          id={`${uid}-tm${idx}-ieee`}
                          className="rd-input"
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
                custom={dir}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={stepTransition}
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
                        className="rd-btn iw-press" onClick={handleCopyUpi}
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
                      <span id={`${uid}-proof-label`} style={LABEL_STYLE}>
                        Upload Payment Screenshot <span style={{ color: "#fb7185" }}>*</span>
                      </span>
                      <label
                        className="rd-upload"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                          padding: "18px",
                          borderRadius: "14px",
                          border: fileError
                            ? "1px dashed #fb7185"
                            : "1px dashed rgba(244, 196, 78, 0.34)",
                          background: "rgba(255, 255, 255, 0.03)",
                          cursor: "pointer",
                          textAlign: "center",
                        }}
                      >
                        <input
                          type="file"
                          className="rd-sr-only"
                          accept="image/png,image/jpeg,image/webp"
                          aria-labelledby={`${uid}-proof-label`}
                          aria-invalid={Boolean(fileError)}
                          aria-describedby={fileError ? `${uid}-proof-err` : `${uid}-proof-hint`}
                          onChange={handleFileChange}
                        />
                        {paymentPreview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={paymentPreview}
                            alt="Payment proof"
                            style={{
                              maxHeight: "120px", maxWidth: "100%",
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
                        {paymentFile && (
                          <span style={{ fontSize: "12px", color: "rgba(247, 240, 220, 0.7)" }}>
                            {paymentFile.name} · tap to replace
                          </span>
                        )}
                      </label>
                      {fileError ? (
                        <p
                          id={`${uid}-proof-err`}
                          className="rd-err"
                          role="alert"
                          style={{
                            margin: "8px 0 0",
                            display: "flex",
                            gap: "6px",
                            alignItems: "flex-start",
                            fontSize: "12px",
                            color: "#fda4af",
                          }}
                        >
                          <AlertCircle size={14} style={{ flexShrink: 0, marginTop: "1px" }} />
                          <span>{fileError}</span>
                        </p>
                      ) : (
                        <p
                          id={`${uid}-proof-hint`}
                          style={{ margin: "8px 0 0", fontSize: "11px", color: "rgba(247, 240, 220, 0.55)" }}
                        >
                          PNG, JPG or WEBP, up to 5 MB.
                        </p>
                      )}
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
                    className="rd-err"
                    role="alert"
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
                custom={dir}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={stepTransition}
                style={{
                  marginTop: "24px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                }}
              >
                {!ticketShown && (
                  <div
                    role="status"
                    style={{
                      width: "100%",
                      marginBottom: "18px",
                      padding: "14px 16px",
                      borderRadius: "16px",
                      border: "1px solid rgba(52, 211, 153, 0.4)",
                      background: "rgba(52, 211, 153, 0.08)",
                    }}
                  >
                    <p style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#6ee7b7" }}>
                      Registration received
                    </p>
                    <p style={{ margin: "4px 0 0", fontSize: "12px", color: "rgba(247, 240, 220, 0.72)" }}>
                      {activeEvent?.title} · Team of {teamSize}
                    </p>
                    <div
                      style={{
                        marginTop: "10px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "10px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontSize: "18px",
                          fontWeight: 800,
                          letterSpacing: "0.04em",
                          color: "#f4c44e",
                          wordBreak: "break-all",
                        }}
                      >
                        {reference}
                      </span>
                      <button
                        type="button"
                        className="rd-btn iw-press"
                        onClick={handleCopyRef}
                        aria-label="Copy reference number"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "6px 12px",
                          borderRadius: "999px",
                          border: "1px solid rgba(244, 196, 78, 0.4)",
                          background: "rgba(28, 4, 13, 0.7)",
                          color: "#f4c44e",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {copiedRef ? <Check size={14} /> : <Copy size={14} />}
                        <span aria-live="polite">{copiedRef ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  </div>
                )}

                {ticketShown && activeEvent && reference ? (
                  <TicketConfirmation
                    event={{
                      id: activeEvent.id,
                      title: activeEvent.title,
                      chapter: activeEvent.chapter,
                      date: activeEvent.date,
                      time: activeEvent.time,
                      venue: activeEvent.venue,
                    }}
                    reference={reference}
                    attendee={fullName.trim()}
                    teamSize={teamSize}
                    isPaid={isPaidEvent}
                  />
                ) : !ticketTorn ? (
                  <>
                    <div style={{ width: "100%", display: "flex", justifyContent: "center" }}>
                      <TearTicket
                        onTear={() => { haptic(15); setTicketTorn(true); }}
                        background="#2a0a16"
                        color="#f7f0dc"
                        borderColor="rgba(244, 196, 78, 0.6)"
                        borderWidth={1.5}
                        stubBackground="linear-gradient(160deg, #ffe28a 0%, #f4c44e 52%, #d49b27 100%)"
                        stub={
                          <div
                            style={{
                              height: "100%",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "7px",
                              padding: "0 14px 0 22px",
                              color: "#2a1405",
                              textAlign: "center",
                            }}
                          >
                            <div style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.24em", opacity: 0.75 }}>ADMIT</div>
                            <div style={{ fontSize: "46px", fontWeight: 900, lineHeight: 1, letterSpacing: "-0.02em" }}>
                              {String(teamSize).padStart(2, "0")}
                            </div>
                            <div style={{ fontSize: "10px", fontWeight: 800, letterSpacing: "0.2em", opacity: 0.75 }}>
                              {Number(teamSize) > 1 ? "TEAM" : "SOLO"}
                            </div>
                            <div
                              style={{
                                marginTop: "6px",
                                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                                fontSize: "11px",
                                fontWeight: 800,
                                letterSpacing: "0.04em",
                                textTransform: "none",
                              }}
                            >
                              {reference}
                            </div>
                          </div>
                        }
                      >
                        <div
                          style={{
                            position: "relative",
                            height: "100%",
                            padding: "22px 24px 20px",
                            textAlign: "left",
                            color: "#f7f0dc",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            overflow: "hidden",
                            background:
                              "radial-gradient(90% 80% at 0% 0%, rgba(120, 28, 66, 0.75) 0%, transparent 62%), radial-gradient(70% 70% at 100% 100%, rgba(20, 107, 69, 0.4) 0%, transparent 65%), linear-gradient(160deg, #3b0d20 0%, #1c040d 100%)",
                          }}
                        >
                          <div
                            aria-hidden="true"
                            style={{
                              position: "absolute",
                              inset: 0,
                              pointerEvents: "none",
                              background:
                                "repeating-radial-gradient(circle at 100% 118%, transparent 0 16px, rgba(244, 196, 78, 0.09) 16px 17px)",
                            }}
                          />
                          <div style={{ position: "relative" }}>
                            <div style={{ fontSize: "12px", fontWeight: 800, letterSpacing: "0.2em", color: "#f4c44e" }}>
                              IEEE WEEK 2026 · BMSCE
                            </div>
                            <div
                              style={{
                                fontSize: "29px",
                                fontWeight: 800,
                                marginTop: "9px",
                                lineHeight: 1.1,
                                letterSpacing: "0.01em",
                                display: "-webkit-box",
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                              }}
                            >
                              {activeEvent?.title}
                            </div>
                          </div>
                          <div
                            style={{
                              position: "relative",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "baseline",
                              gap: "12px",
                              borderTop: "1px dashed rgba(244, 196, 78, 0.45)",
                              paddingTop: "11px",
                              fontSize: "14px",
                              fontWeight: 700,
                            }}
                          >
                            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {fullName || "Attendee"}
                            </span>
                            <span style={{ flexShrink: 0, fontSize: "11px", letterSpacing: "0.16em", color: "#f4c44e" }}>
                              TEAR →
                            </span>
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
                      Drag / tear the ticket stub above to reveal your pass
                    </p>
                  </>
                ) : (
                  <div style={{ width: "100%", marginTop: "8px" }}>
                    <PaperPlane
                      to={email}
                      defaultName="BMSCE IEEE SB"
                      defaultMessage={`Pass confirmed for ${activeEvent?.title} (Team of ${teamSize}). Ref: ${reference ?? "N/A"}`}
                      sentTitle="Your ticket will be sent as an email!"
                      accent="#f4c44e"
                      watermark={false}
                      autoSend={true}
                    />
                  </div>
                )}

                {ticketShown && (
                  <p
                    className="iw-reveal"
                    style={{
                      "--i": 4,
                      margin: "16px 0 0",
                      textTransform: "none",
                      fontSize: "11px",
                      color: "rgba(247, 240, 220, 0.6)",
                    } as React.CSSProperties}
                  >
                    Save your reference number. You will need it if you contact the team.
                  </p>
                )}

                <div
                  className={ticketShown ? "iw-reveal" : undefined}
                  style={{
                    "--i": 5,
                    width: "100%",
                    marginTop: "14px",
                    padding: "12px 14px",
                    borderRadius: "14px",
                    border: "1px solid rgba(244, 196, 78, 0.16)",
                    background: "rgba(255, 255, 255, 0.02)",
                    textAlign: "left",
                    textTransform: "none",
                  } as React.CSSProperties}
                >
                  <p style={{ margin: 0, fontSize: "11.5px", fontWeight: 700, color: "rgba(244, 196, 78, 0.85)" }}>
                    What happens next
                  </p>
                  <ol
                    style={{
                      margin: "6px 0 0",
                      paddingLeft: "18px",
                      fontSize: "12px",
                      lineHeight: 1.6,
                      color: "rgba(247, 240, 220, 0.62)",
                    }}
                  >
                    <li>
                      {isPaidEvent
                        ? "The team verifies your payment screenshot."
                        : "The team confirms your free registration."}
                    </li>
                    <li>A confirmation email goes to {email || "your email"} once it is verified.</li>
                    <li>Check your spam folder if you do not see it, and keep your reference number handy.</li>
                  </ol>
                </div>

                <button
                  type="button"
                  className="rd-btn iw-press"
                  onClick={handleReset}
                  style={{
                    marginTop: "14px",
                    padding: "10px 20px",
                    borderRadius: "999px",
                    border: "1px solid rgba(244, 196, 78, 0.3)",
                    background: "transparent",
                    color: "#f7f0dc",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Register for another event
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          </div>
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
                aria-live="polite"
                style={{
                  marginBottom: "10px",
                  textAlign: "center",
                  fontSize: "11px",
                  color: "rgba(247, 240, 220, 0.55)",
                }}
              >
                {registrationOpen
                  ? "Fill in Name, Email, USN & Phone, then slide to continue"
                  : activeRaw?.registration_status === "full"
                    ? "This event is fully booked"
                    : "Registration for this event is closed"}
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
              className="rd-btn iw-press" onClick={() => goStep(1)}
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
              className="rd-btn iw-press" disabled={!isTeamValid}
              onClick={() => goStep(3)}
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
              className="rd-btn iw-press" onClick={() => goStep(extraCount > 0 ? 2 : 1)}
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
      </aside>
    </div>
  );
}
