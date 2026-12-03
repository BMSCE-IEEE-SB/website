'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import type {
  IeeeWeekEvent,
  IeeeWeekEventRegistration,
  IeeeWeekParticipantProfile,
} from '@/data/ieee-week';
import { BannerWaveDivider } from './BannerMotifs';
import RegisterModal from './RegisterModal';

const STORAGE_KEY = 'ieee_week_2026_event_regs_v2';
const REG_EVENT_NAME = 'ieee-week-reg-update';

interface StoredRegistrationState {
  byEvent: Record<string, IeeeWeekEventRegistration>;
  profile: IeeeWeekParticipantProfile | null;
}

const EMPTY_REG_STATE: StoredRegistrationState = { byEvent: {}, profile: null };
let cachedRawStorage: string | null | undefined;
let cachedParsedStorage: StoredRegistrationState = EMPTY_REG_STATE;

function getStoredRegSnapshot(): StoredRegistrationState {
  if (typeof window === 'undefined') return EMPTY_REG_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRawStorage) return cachedParsedStorage;
    cachedRawStorage = raw;
    if (!raw) {
      cachedParsedStorage = EMPTY_REG_STATE;
      return cachedParsedStorage;
    }
    const parsed = JSON.parse(raw) as Partial<StoredRegistrationState>;
    cachedParsedStorage = {
      byEvent:
        parsed && typeof parsed.byEvent === 'object' && parsed.byEvent
          ? parsed.byEvent
          : {},
      profile: parsed?.profile ?? null,
    };
    return cachedParsedStorage;
  } catch {
    return EMPTY_REG_STATE;
  }
}

function getServerRegSnapshot(): StoredRegistrationState {
  return EMPTY_REG_STATE;
}

function subscribeStoredReg(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === STORAGE_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(REG_EVENT_NAME, listener);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(REG_EVENT_NAME, listener);
  };
}

export default function EventPageClient({ event }: { event: IeeeWeekEvent }) {
  const [registerOpen, setRegisterOpen] = useState(false);
  const storedRegState = useSyncExternalStore(
    subscribeStoredReg,
    getStoredRegSnapshot,
    getServerRegSnapshot
  );

  const existingRegistration = storedRegState.byEvent[event.id] ?? null;
  const hostLabel =
    event.collaboratingClubs.length > 0
      ? `${event.organisingClub} × ${event.collaboratingClubs.join(' × ')}`
      : event.organisingClub;

  const handleSaveRegistration = (registration: IeeeWeekEventRegistration) => {
    const prev = getStoredRegSnapshot();
    const nextState: StoredRegistrationState = {
      byEvent: {
        ...prev.byEvent,
        [registration.eventId]: registration,
      },
      profile: {
        fullName: registration.fullName,
        email: registration.email,
        usnOrAffiliation: registration.usnOrAffiliation,
        phone: registration.phone,
        ieeeMemberId: registration.ieeeMemberId,
        department: registration.department,
        yearOfStudy: registration.yearOfStudy,
      },
    };
    if (typeof window !== 'undefined') {
      try {
        const serialized = JSON.stringify(nextState);
        window.localStorage.setItem(STORAGE_KEY, serialized);
        cachedRawStorage = serialized;
        cachedParsedStorage = nextState;
        window.dispatchEvent(new Event(REG_EVENT_NAME));
      } catch {
        // Ignore storage quota errors in private mode
      }
    }
  };

  return (
    <main className="min-h-dvh bg-[linear-gradient(165deg,#540228_0%,#470222_50%,#113D27_100%)] px-4 py-8 text-[#F9EED3] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/ieee-week"
            className="inline-flex min-h-[42px] items-center gap-2 border border-[#F6B32B]/55 bg-[#540228]/85 px-4 py-2 font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.14em] text-[#F6B32B] uppercase transition-colors hover:border-[#F6B32B] hover:bg-[#540228]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to IEEE Week
          </Link>

          <span className="border border-[#F6B32B]/65 bg-[#1C5135] px-3.5 py-1.5 font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.14em] text-[#F9EED3] uppercase">
            {hostLabel} &middot; {event.badge}
          </span>
        </div>

        {/* Editorial Event Folio matching Manifesto / IEEE Week theme */}
        <article className="relative border-2 border-[#F6B32B] bg-[#F9EED3] p-6 text-[#540228] shadow-[0_24px_64px_rgba(0,0,0,0.55)] outline outline-1 outline-[#905101]/50 -outline-offset-8 sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-[#1C5135] bg-[#1C5135] px-2.5 py-0.5 font-[family-name:var(--font-cinzel)] text-[0.66rem] font-bold tracking-[0.16em] text-[#F9EED3] uppercase">
              {event.badge}
            </span>
            <span className="font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.14em] text-[#905101] uppercase">
              {event.track}
            </span>
          </div>

          <h1 className="mt-3 font-[family-name:var(--font-cinzel)] text-2xl font-black leading-tight text-[#540228] sm:text-4xl">
            {event.title}
          </h1>

          <div className="my-5">
            <BannerWaveDivider variant="light-section" />
          </div>

          {/* Key Event Details Grid */}
          <div className="grid grid-cols-1 gap-4 border-y border-[#905101]/25 py-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-[#905101]" />
              <div>
                <p className="font-[family-name:var(--font-cinzel)] text-[0.65rem] font-bold tracking-[0.14em] text-[#905101] uppercase">
                  Date &amp; Time
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#540228]">
                  {event.dateLabel}
                  <br />
                  {event.time}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#905101]" />
              <div>
                <p className="font-[family-name:var(--font-cinzel)] text-[0.65rem] font-bold tracking-[0.14em] text-[#905101] uppercase">
                  Venue
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#540228]">
                  {event.venue}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#905101]" />
              <div>
                <p className="font-[family-name:var(--font-cinzel)] text-[0.65rem] font-bold tracking-[0.14em] text-[#905101] uppercase">
                  Organised By
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#1C5135]">
                  {hostLabel}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-[#905101]" />
              <div>
                <p className="font-[family-name:var(--font-cinzel)] text-[0.65rem] font-bold tracking-[0.14em] text-[#905101] uppercase">
                  Registration Fee
                </p>
                <p className="mt-0.5 text-base font-black text-[#540228]">
                  ₹{event.feeInr}
                </p>
              </div>
            </div>
          </div>

          {/* Full Description */}
          <div className="mt-6 space-y-3">
            <h2 className="font-[family-name:var(--font-cinzel)] text-sm font-bold tracking-[0.16em] text-[#905101] uppercase">
              About This Session
            </h2>
            <p className="font-[family-name:var(--font-garamond)] text-lg leading-relaxed text-[#3a1224]">
              {event.description}
            </p>
          </div>

          {/* Highlights */}
          {event.highlights.length > 0 && (
            <div className="mt-7 border-t border-[#905101]/20 pt-6">
              <h2 className="mb-3 flex items-center gap-2 font-[family-name:var(--font-cinzel)] text-sm font-bold tracking-[0.16em] text-[#905101] uppercase">
                <Sparkles className="h-4 w-4 text-[#F6B32B]" />
                Session Highlights
              </h2>
              <ul className="space-y-2 font-[family-name:var(--font-garamond)] text-base text-[#3a1224]">
                {event.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2 h-2 w-2 shrink-0 rotate-45 bg-[#1C5135]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Registration Details & Action Section */}
          <div className="mt-8 border-2 border-[#F6B32B] bg-[linear-gradient(155deg,#540228_0%,#113D27_100%)] p-5 text-[#F9EED3] sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.18em] text-[#F6B32B] uppercase">
                  Registration &amp; Pass Details
                </p>
                {existingRegistration ? (
                  <div className="mt-1.5 space-y-1 text-sm text-[#F9EED3]/95">
                    <p className="flex items-center gap-2 font-semibold text-[#F6B32B]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      Pass Confirmed ({existingRegistration.passCode})
                      {existingRegistration.teamSize > 1 &&
                        ` · Team of ${existingRegistration.teamSize}`}
                    </p>
                    <p className="text-[#F9EED3]/85">
                      Lead: {existingRegistration.fullName} (
                      {existingRegistration.usnOrAffiliation}) &middot; UTR:{' '}
                      {existingRegistration.utrReference}
                    </p>
                    {existingRegistration.members &&
                      existingRegistration.members.length > 0 && (
                        <ul className="mt-2 space-y-1 border-t border-[#F6B32B]/25 pt-2 text-xs text-[#F9EED3]/85">
                          {existingRegistration.members.map((m, idx) => (
                            <li
                              key={idx}
                              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5"
                            >
                              <span>
                                {idx + 1}. {m.fullName} ({m.usnOrAffiliation})
                                {(m.department || m.yearOfStudy) &&
                                  ` · ${[m.department, m.yearOfStudy].filter(Boolean).join(' · ')}`}
                              </span>
                              <span className="text-[#F6B32B]">
                                {m.isIeeeMember
                                  ? m.ieeeMemberId
                                    ? `IEEE · ${m.ieeeMemberId}`
                                    : 'IEEE Member'
                                  : 'Non-IEEE'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-[#F9EED3]/90">
                    Entry Fee: <strong className="text-[#F6B32B]">₹{event.feeInr}</strong>{' '}
                    &middot; Instant UPI QR payment &amp; digital pass code upon
                    submission.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setRegisterOpen(true)}
                className="min-h-[44px] shrink-0 bg-[#F6B32B] px-6 py-3 font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.16em] text-[#540228] uppercase transition-colors hover:bg-[#ffc34d]"
              >
                {existingRegistration
                  ? 'View / Update Pass'
                  : `Register Now · ₹${event.feeInr}`}
              </button>
            </div>
          </div>
        </article>
      </div>

      <RegisterModal
        event={registerOpen ? event : null}
        existingRegistration={existingRegistration}
        savedProfile={storedRegState.profile}
        onSaveRegistration={handleSaveRegistration}
        onClose={() => setRegisterOpen(false)}
      />
    </main>
  );
}
