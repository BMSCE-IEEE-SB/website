'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Smartphone } from 'lucide-react';
import { FALLBACK_PAYEE, loadPayee, type Payee } from '@/lib/pricing';
import {
  IEEE_WEEK_YEAR_OPTIONS,
  type IeeeWeekEvent,
  type IeeeWeekEventRegistration,
  type IeeeWeekParticipantProfile,
  type IeeeWeekTeamMember,
  type IeeeWeekYearOfStudy,
} from '@/data/ieee-week';

export interface RegisterModalProps {
  event: IeeeWeekEvent | null;
  existingRegistration: IeeeWeekEventRegistration | null;
  savedProfile: IeeeWeekParticipantProfile | null;
  onSaveRegistration: (registration: IeeeWeekEventRegistration) => void;
  onClose: () => void;
}

type ModalStep = 'details' | 'payment' | 'confirmed';

type MemberFieldName =
  | 'fullName'
  | 'email'
  | 'usnOrAffiliation'
  | 'phone'
  | 'department'
  | 'yearOfStudy';

function isValidYearOfStudy(value: unknown): value is IeeeWeekYearOfStudy {
  return (
    typeof value === 'string' &&
    (IEEE_WEEK_YEAR_OPTIONS as readonly string[]).includes(value)
  );
}

function createEmptyMember(): IeeeWeekTeamMember {
  return {
    fullName: '',
    email: '',
    usnOrAffiliation: '',
    phone: '',
    department: '',
    yearOfStudy: '',
    isIeeeMember: false,
    ieeeMemberId: '',
  };
}

function buildInitialMembers(
  existingRegistration: IeeeWeekEventRegistration | null,
  savedProfile: IeeeWeekParticipantProfile | null,
  minSize: number,
  maxSize: number
): { teamSize: number; members: IeeeWeekTeamMember[] } {
  const clampSize = (n: number) => Math.min(maxSize, Math.max(minSize, n));

  if (existingRegistration?.members && existingRegistration.members.length > 0) {
    const size = clampSize(
      existingRegistration.teamSize || existingRegistration.members.length
    );
    const cloned: IeeeWeekTeamMember[] = existingRegistration.members.map(
      (m): IeeeWeekTeamMember => ({
        fullName: m.fullName ?? '',
        email: m.email ?? '',
        usnOrAffiliation: m.usnOrAffiliation ?? '',
        phone: m.phone ?? '',
        department: m.department ?? '',
        yearOfStudy: isValidYearOfStudy(m.yearOfStudy) ? m.yearOfStudy : '',
        isIeeeMember: Boolean(m.isIeeeMember || m.ieeeMemberId),
        ieeeMemberId: m.ieeeMemberId ?? '',
      })
    );
    while (cloned.length < size) {
      cloned.push(createEmptyMember());
    }
    return { teamSize: size, members: cloned };
  }

  const leadSource = existingRegistration ?? savedProfile;
  const lead: IeeeWeekTeamMember = {
    fullName: leadSource?.fullName ?? '',
    email: leadSource?.email ?? '',
    usnOrAffiliation: leadSource?.usnOrAffiliation ?? '',
    phone: leadSource?.phone ?? '',
    department: leadSource?.department ?? '',
    yearOfStudy: isValidYearOfStudy(leadSource?.yearOfStudy)
      ? leadSource.yearOfStudy
      : '',
    isIeeeMember: Boolean(leadSource?.ieeeMemberId),
    ieeeMemberId: leadSource?.ieeeMemberId ?? '',
  };

  const initial: IeeeWeekTeamMember[] = [lead];
  while (initial.length < minSize) {
    initial.push(createEmptyMember());
  }
  return { teamSize: minSize, members: initial };
}

function generatePassCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `IEEE26-${num}`;
}

export default function RegisterModal({
  event,
  existingRegistration,
  savedProfile,
  onSaveRegistration,
  onClose,
}: RegisterModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const minTeamSize = Math.max(1, event?.minTeamSize ?? 1);
  const maxTeamSize = Math.max(minTeamSize, event?.maxTeamSize ?? 4);
  const teamSizeOptions = Array.from(
    { length: maxTeamSize - minTeamSize + 1 },
    (_, i) => minTeamSize + i
  );

  const initialData = buildInitialMembers(
    existingRegistration,
    savedProfile,
    minTeamSize,
    maxTeamSize
  );

  const [step, setStep] = useState<ModalStep>('details');
  const [teamSize, setTeamSize] = useState<number>(initialData.teamSize);
  const [members, setMembers] = useState<IeeeWeekTeamMember[]>(
    initialData.members
  );
  const [utrReference, setUtrReference] = useState(
    existingRegistration?.utrReference ?? ''
  );
  const [paidConfirmed, setPaidConfirmed] = useState(
    Boolean(existingRegistration?.utrReference)
  );
  const [payee, setPayee] = useState<Payee>(FALLBACK_PAYEE);
  const [copiedVpa, setCopiedVpa] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [invalidFieldId, setInvalidFieldId] = useState<string | null>(null);
  const [confirmedPass, setConfirmedPass] =
    useState<IeeeWeekEventRegistration | null>(null);

  useEffect(() => {
    let alive = true;
    loadPayee()
      .then((nextPayee) => {
        if (alive && nextPayee?.vpa) {
          setPayee(nextPayee);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!event) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const raf = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [event, onClose]);

  if (!event) return null;

  const activeMembers = members.slice(0, teamSize);
  const leadMember = activeMembers[0] ?? createEmptyMember();
  const feeAmount = event.feeInr;
  const upiNote = `IEEEWEEK26-${event.id}-${leadMember.usnOrAffiliation.trim() || 'REG'}`;
  const upiLink = `upi://pay?pa=${encodeURIComponent(payee.vpa)}&pn=${encodeURIComponent(payee.name)}&am=${feeAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(upiNote)}`;

  const handleTeamSizeChange = (nextSize: number) => {
    setTeamSize(nextSize);
    setMembers((prev) => {
      if (prev.length >= nextSize) return prev;
      const extended = [...prev];
      while (extended.length < nextSize) {
        extended.push(createEmptyMember());
      }
      return extended;
    });
    setErrorMsg(null);
    setInvalidFieldId(null);
  };

  const updateMemberField = (
    index: number,
    field: MemberFieldName | 'ieeeMemberId',
    value: string
  ) => {
    setMembers((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    );
    const fieldId = `reg-m${index}-${field}`;
    if (invalidFieldId === fieldId) {
      setInvalidFieldId(null);
      setErrorMsg(null);
    }
  };

  const updateMemberIeeeStatus = (index: number, isIeeeMember: boolean) => {
    setMembers((prev) =>
      prev.map((m, i) =>
        i === index
          ? {
              ...m,
              isIeeeMember,
              ieeeMemberId: isIeeeMember ? m.ieeeMemberId : '',
            }
          : m
      )
    );
  };

  const focusField = (fieldId: string, focusTargetId?: string) => {
    setInvalidFieldId(fieldId);
    requestAnimationFrame(() => {
      document.getElementById(focusTargetId ?? fieldId)?.focus();
    });
  };

  const handleContinueToPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    for (let i = 0; i < teamSize; i++) {
      const m = activeMembers[i];
      const label = i === 0 ? 'Member 1 (Team Lead)' : `Member ${i + 1}`;

      if (!m || m.fullName.trim().length < 2) {
        setErrorMsg(`${label}: Please enter a valid full name.`);
        focusField(`reg-m${i}-fullName`);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim())) {
        setErrorMsg(`${label}: Please enter a valid college email ID.`);
        focusField(`reg-m${i}-email`);
        return;
      }
      if (m.phone.trim().replace(/\D/g, '').length < 8) {
        setErrorMsg(`${label}: Please enter a valid WhatsApp phone number.`);
        focusField(`reg-m${i}-phone`);
        return;
      }
      if (m.usnOrAffiliation.trim().length < 2) {
        setErrorMsg(`${label}: Please enter a valid USN number.`);
        focusField(`reg-m${i}-usnOrAffiliation`);
        return;
      }
      if (m.department.trim().length < 2) {
        setErrorMsg(`${label}: Please enter a valid department / branch.`);
        focusField(`reg-m${i}-department`);
        return;
      }
      if (!isValidYearOfStudy(m.yearOfStudy)) {
        setErrorMsg(`${label}: Please select a year of study.`);
        focusField(`reg-m${i}-yearOfStudy`, `reg-m${i}-yearOfStudy-0`);
        return;
      }
    }

    setInvalidFieldId(null);
    setErrorMsg(null);
    setStep('payment');
  };

  const handleConfirmPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanUtr = utrReference.trim();

    if (feeAmount > 0) {
      if (cleanUtr.length < 6) {
        setErrorMsg(
          'Enter your UPI Transaction ID / UTR reference (min 6 characters).'
        );
        focusField('reg-utr');
        return;
      }
      if (!paidConfirmed) {
        setErrorMsg('Please confirm that you have completed the UPI payment.');
        return;
      }
    }

    const sanitizedMembers: IeeeWeekTeamMember[] = activeMembers.map((m) => ({
      fullName: m.fullName.trim(),
      email: m.email.trim(),
      usnOrAffiliation: m.usnOrAffiliation.trim(),
      phone: m.phone.trim(),
      department: m.department.trim(),
      yearOfStudy: m.yearOfStudy,
      isIeeeMember: m.isIeeeMember,
      ieeeMemberId: m.isIeeeMember ? m.ieeeMemberId.trim() : '',
    }));

    const lead = sanitizedMembers[0];

    const registration: IeeeWeekEventRegistration = {
      passCode: existingRegistration?.passCode ?? generatePassCode(),
      eventId: event.id,
      teamSize,
      members: sanitizedMembers,
      fullName: lead.fullName,
      email: lead.email,
      usnOrAffiliation: lead.usnOrAffiliation,
      phone: lead.phone,
      department: lead.department,
      yearOfStudy: lead.yearOfStudy,
      ieeeMemberId: lead.ieeeMemberId,
      amountInr: feeAmount,
      utrReference: cleanUtr || 'FREE-ENTRY',
      submittedAt: new Date().toISOString(),
    };

    onSaveRegistration(registration);
    setConfirmedPass(registration);
    setInvalidFieldId(null);
    setErrorMsg(null);
    setStep('confirmed');
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(payee.vpa);
      setCopiedVpa(true);
      window.setTimeout(() => setCopiedVpa(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
  };

  return (
    <div
      id="chronicle-modal"
      className="open fixed inset-0 z-[75] flex items-center justify-center bg-[#14020d]/85 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        data-inner-scroll="true"
        className="modal-panel reg-card relative max-h-[90dvh] w-full max-w-[680px] overflow-y-auto border-[1.5px] border-[#D99326] bg-[linear-gradient(160deg,#FBF5E6_0%,#F9EED3_100%)] p-5 text-[#540228] shadow-[0_28px_80px_rgba(20,2,13,0.45),0_0_32px_rgba(217,147,38,0.18)] outline outline-1 outline-[#905101]/40 outline-offset-[6px] sm:p-8"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close event registration dialog"
          className="modal-close absolute top-3.5 right-4 flex h-10 w-10 items-center justify-center border border-[#905101]/45 bg-[#FFFDF7]/75 text-lg leading-none text-[#540228] transition-colors hover:border-[#540228] hover:bg-[#D99326]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#905101]"
        >
          &times;
        </button>

        {step === 'confirmed' && confirmedPass ? (
          <div className="py-2 text-center">
            <span className="modal-badge inline-block border border-[#905101]/65 bg-[#1C5135] px-3 py-1 font-[family-name:var(--font-cinzel)] text-[0.7rem] font-bold tracking-[0.18em] text-[#F9EED3]">
              PASS SEALED &middot; {confirmedPass.passCode}
            </span>

            <h3
              id="register-modal-title"
              className="mt-2 font-[family-name:var(--font-cinzel)] text-2xl font-bold tracking-[0.04em] text-[#540228] sm:text-[1.75rem]"
            >
              Registration Confirmed
            </h3>

            <p className="mt-1 font-[family-name:var(--font-garamond)] text-base italic text-[#3B1A04]">
              {confirmedPass.fullName} &middot; {confirmedPass.usnOrAffiliation}
              {confirmedPass.teamSize > 1
                ? ` · Team of ${confirmedPass.teamSize}`
                : ''}
            </p>

            <div className="my-5 border border-[#D99326]/65 bg-[#FFFDF7]/85 p-4 text-left text-[#540228]">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.16em] text-[#905101] uppercase">
                  {event.badge} &middot; {event.dayLabel}
                </span>
                <span className="font-[family-name:var(--font-garamond)] text-sm font-bold text-[#1C5135]">
                  Paid ₹{confirmedPass.amountInr}
                </span>
              </div>
              <p className="font-[family-name:var(--font-cinzel)] text-lg font-bold text-[#540228]">
                {event.title}
              </p>
              <p className="mt-1 font-[family-name:var(--font-garamond)] text-sm italic text-[#3B1A04]">
                {event.time} &middot; {event.venue}
              </p>

              {confirmedPass.members.length > 0 && (
                <div className="mt-3 border-t border-[#905101]/20 pt-2.5">
                  <p className="mb-2 font-[family-name:var(--font-cinzel)] text-[0.62rem] font-bold tracking-[0.14em] text-[#905101] uppercase">
                    Registered Team ({confirmedPass.members.length})
                  </p>
                  <ul className="space-y-2 font-[family-name:var(--font-garamond)] text-sm text-[#3B1A04]">
                    {confirmedPass.members.map((member, idx) => (
                      <li
                        key={idx}
                        className="flex flex-col justify-between gap-1 border-b border-[#905101]/10 pb-1.5 last:border-b-0 last:pb-0 sm:flex-row sm:items-center"
                      >
                        <div>
                          <span className="font-semibold text-[#540228]">
                            {idx + 1}. {member.fullName}
                          </span>{' '}
                          <span className="text-xs text-[#3B1A04]">
                            ({member.usnOrAffiliation})
                          </span>
                          {(member.department || member.yearOfStudy) && (
                            <p className="text-xs text-[#3B1A04]/85">
                              {[member.department, member.yearOfStudy]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            member.isIeeeMember
                              ? 'text-[#1C5135]'
                              : 'text-[#905101]'
                          }`}
                        >
                          {member.isIeeeMember
                            ? member.ieeeMemberId
                              ? `IEEE · ${member.ieeeMemberId}`
                              : 'IEEE Member'
                            : 'Non-IEEE'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-2.5 border-t border-[#905101]/20 pt-2 font-[family-name:var(--font-garamond)] text-xs text-[#3B1A04]">
                UTR Ref:{' '}
                <strong className="text-[#540228]">
                  {confirmedPass.utrReference}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="btn-ghost min-h-[44px]"
              >
                Edit Details
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-imperial min-h-[44px]"
              >
                Done
              </button>
            </div>
          </div>
        ) : step === 'payment' ? (
          <form onSubmit={handleConfirmPayment} noValidate>
            <div className="mb-3 pr-10">
              <span className="modal-badge inline-block border border-[#905101]/65 bg-[#1C5135] px-3 py-1 font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.16em] text-[#F9EED3]">
                STEP 2 OF 2 &middot; UPI PAYMENT &middot; ₹{feeAmount}
              </span>
              <h3
                id="register-modal-title"
                className="mt-1 font-[family-name:var(--font-cinzel)] text-xl font-bold tracking-[0.04em] text-[#540228] sm:text-2xl"
              >
                Complete Payment for {event.title}
              </h3>
              <p className="mt-0.5 font-[family-name:var(--font-garamond)] text-[0.95rem] italic text-[#3B1A04]">
                {event.dayLabel} &middot; {event.time} &middot; Team of{' '}
                {teamSize} ({leadMember.fullName})
              </p>
            </div>

            <div className="grid grid-cols-1 items-center gap-4 border border-[#D99326]/65 bg-[#FFFDF7]/80 p-4 sm:grid-cols-12">
              <div className="flex flex-col items-center justify-center sm:col-span-5">
                <div className="border border-[#905101]/25 bg-[#FFFDF7] p-2.5 shadow-[0_8px_24px_rgba(84,2,40,0.12)]">
                  <QRCodeSVG
                    id="ieee-week-upi-qr"
                    value={upiLink}
                    size={156}
                    level="M"
                    marginSize={0}
                  />
                </div>
                <p className="mt-2 font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.14em] text-[#905101]">
                  AMOUNT: ₹{feeAmount}
                </p>
              </div>

              <div className="space-y-3 sm:col-span-7">
                <div>
                  <span className="block font-[family-name:var(--font-cinzel)] text-[0.62rem] font-bold tracking-[0.16em] text-[#905101] uppercase">
                    Payee UPI ID ({payee.name})
                  </span>
                  <div className="mt-1 flex items-center justify-between gap-2 border border-[#905101]/35 bg-[#FFFDF7] px-3 py-1.5">
                    <span className="truncate font-mono text-xs text-[#540228]">
                      {payee.vpa}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 font-[family-name:var(--font-cinzel)] text-[0.62rem] font-bold tracking-[0.1em] text-[#905101] hover:text-[#540228] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#905101]"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedVpa ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <a
                  href={upiLink}
                  className="btn-ghost flex min-h-[44px] w-full items-center justify-center gap-2 text-center"
                >
                  <Smartphone className="h-4 w-4 text-[#905101]" />
                  <span>Open UPI App (₹{feeAmount})</span>
                </a>

                <div>
                  <label
                    htmlFor="reg-utr"
                    className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase"
                  >
                    UPI Transaction ID / UTR Ref *
                  </label>
                  <input
                    id="reg-utr"
                    type="text"
                    required
                    aria-invalid={invalidFieldId === 'reg-utr'}
                    value={utrReference}
                    onChange={(e) => {
                      setUtrReference(e.target.value);
                      if (invalidFieldId === 'reg-utr') {
                        setInvalidFieldId(null);
                        setErrorMsg(null);
                      }
                    }}
                    placeholder="e.g. 431209876543"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="min-h-[44px] w-full border border-[#905101]/35 bg-[#FFFDF7] px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#540228] placeholder:text-[#3B1A04]/45 focus:border-[#905101] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99326]/60 aria-[invalid=true]:border-[#9e1c24] aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#9e1c24]/30"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 py-1 text-xs text-[#3B1A04]">
                  <input
                    type="checkbox"
                    checked={paidConfirmed}
                    onChange={(e) => setPaidConfirmed(e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#1C5135]"
                  />
                  <span className="font-[family-name:var(--font-garamond)] text-sm leading-snug">
                    I have completed the ₹{feeAmount} UPI transfer for{' '}
                    <strong className="text-[#540228]">{event.title}</strong>.
                  </span>
                </label>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                aria-live="polite"
                className="mt-3 border border-[#9e1c24]/60 bg-[#fdf2f2] px-3 py-2 font-[family-name:var(--font-garamond)] text-sm font-semibold text-[#7d1119]"
              >
                {errorMsg}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#905101]/25 pt-4">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setInvalidFieldId(null);
                  setStep('details');
                }}
                className="btn-ghost min-h-[44px]"
              >
                &larr; Back
              </button>
              <button
                type="submit"
                className="btn-imperial min-h-[44px] flex-1 sm:flex-none"
              >
                Verify &amp; Confirm Pass
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleContinueToPayment} noValidate>
            <div className="mb-4 pr-10">
              <span className="modal-badge inline-block border border-[#905101]/65 bg-[#1C5135] px-3 py-1 font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.16em] text-[#F9EED3]">
                STEP 1 OF 2 &middot; {event.badge} &middot; FEE ₹{feeAmount}
              </span>
              <h3
                id="register-modal-title"
                className="mt-1 font-[family-name:var(--font-cinzel)] text-xl font-bold tracking-[0.04em] text-[#540228] sm:text-2xl"
              >
                {event.title}
              </h3>
              <p className="mt-0.5 font-[family-name:var(--font-garamond)] text-[0.96rem] italic text-[#3B1A04]">
                {event.dayLabel} &middot; {event.time} &middot; {event.venue}
              </p>
            </div>

            {/* Team Size Selector */}
            <fieldset className="mb-4 border border-[#D99326]/65 bg-[#FFFDF7]/75 p-3.5">
              <legend className="px-1.5 font-[family-name:var(--font-cinzel)] text-[0.66rem] font-bold tracking-[0.14em] text-[#905101] uppercase">
                Number of Team Members *
              </legend>
              <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {teamSizeOptions.map((size) => {
                  const selected = teamSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleTeamSizeChange(size)}
                      className={`min-h-[44px] border px-3 py-2 font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.12em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#540228] ${
                        selected
                          ? 'border-[#540228] bg-[#540228] text-[#FBF5E6]'
                          : 'border-[#905101]/35 bg-[#FFFDF7] text-[#540228] hover:border-[#905101] hover:bg-[#F9EED3]'
                      }`}
                    >
                      {size} {size === 1 ? 'Member' : 'Members'}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Per-Member Fieldsets */}
            <div className="space-y-4">
              {activeMembers.map((member, idx) => {
                const memberTitle =
                  idx === 0 ? 'Member 1 · Team Lead' : `Member ${idx + 1}`;
                const fullNameId = `reg-m${idx}-fullName`;
                const emailId = `reg-m${idx}-email`;
                const phoneId = `reg-m${idx}-phone`;
                const usnId = `reg-m${idx}-usnOrAffiliation`;
                const deptId = `reg-m${idx}-department`;
                const yearGroupId = `reg-m${idx}-yearOfStudy`;
                const ieeeId = `reg-m${idx}-ieeeMemberId`;

                return (
                  <fieldset
                    key={idx}
                    className="border border-[#D99326]/65 bg-[#FFFDF7]/75 p-3.5 sm:p-4"
                  >
                    <legend className="px-1.5 font-[family-name:var(--font-cinzel)] text-[0.68rem] font-bold tracking-[0.16em] text-[#905101] uppercase">
                      {memberTitle}
                    </legend>

                    <div className="mt-1 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={fullNameId}
                          className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase"
                        >
                          Member {idx + 1} Name *
                        </label>
                        <input
                          id={fullNameId}
                          type="text"
                          required
                          autoComplete={idx === 0 ? 'name' : 'off'}
                          aria-invalid={invalidFieldId === fullNameId}
                          value={member.fullName}
                          onChange={(e) =>
                            updateMemberField(idx, 'fullName', e.target.value)
                          }
                          placeholder="Aarav Sharma"
                          className="min-h-[44px] w-full border border-[#905101]/35 bg-[#FFFDF7] px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#540228] placeholder:text-[#3B1A04]/45 focus:border-[#905101] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99326]/60 aria-[invalid=true]:border-[#9e1c24] aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#9e1c24]/30"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={emailId}
                          className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase"
                        >
                          College Email Id *
                        </label>
                        <input
                          id={emailId}
                          type="email"
                          required
                          autoComplete={idx === 0 ? 'email' : 'off'}
                          autoCapitalize="none"
                          spellCheck={false}
                          aria-invalid={invalidFieldId === emailId}
                          value={member.email}
                          onChange={(e) =>
                            updateMemberField(idx, 'email', e.target.value)
                          }
                          placeholder="you@bmsce.ac.in"
                          className="min-h-[44px] w-full border border-[#905101]/35 bg-[#FFFDF7] px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#540228] placeholder:text-[#3B1A04]/45 focus:border-[#905101] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99326]/60 aria-[invalid=true]:border-[#9e1c24] aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#9e1c24]/30"
                        />
                      </div>

                      <div className="flex flex-col justify-between">
                        <label
                          htmlFor={phoneId}
                          className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase"
                        >
                          Phone number (WhatsApp) *
                        </label>
                        <input
                          id={phoneId}
                          type="tel"
                          inputMode="tel"
                          required
                          autoComplete={idx === 0 ? 'tel' : 'off'}
                          aria-invalid={invalidFieldId === phoneId}
                          value={member.phone}
                          onChange={(e) =>
                            updateMemberField(idx, 'phone', e.target.value)
                          }
                          placeholder="9876543210"
                          className="min-h-[44px] w-full border border-[#905101]/35 bg-[#FFFDF7] px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#540228] placeholder:text-[#3B1A04]/45 focus:border-[#905101] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99326]/60 aria-[invalid=true]:border-[#9e1c24] aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#9e1c24]/30"
                        />
                      </div>

                      <div className="flex flex-col justify-between">
                        <label
                          htmlFor={usnId}
                          className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase"
                        >
                          USN Number *
                        </label>
                        <input
                          id={usnId}
                          type="text"
                          required
                          autoCapitalize="characters"
                          spellCheck={false}
                          aria-invalid={invalidFieldId === usnId}
                          value={member.usnOrAffiliation}
                          onChange={(e) =>
                            updateMemberField(
                              idx,
                              'usnOrAffiliation',
                              e.target.value
                            )
                          }
                          placeholder="1BM24CS001"
                          className="min-h-[44px] w-full border border-[#905101]/35 bg-[#FFFDF7] px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#540228] placeholder:text-[#3B1A04]/45 focus:border-[#905101] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99326]/60 aria-[invalid=true]:border-[#9e1c24] aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#9e1c24]/30"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={deptId}
                          className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase"
                        >
                          Department / Branch *
                        </label>
                        <input
                          id={deptId}
                          type="text"
                          required
                          autoCapitalize="words"
                          aria-invalid={invalidFieldId === deptId}
                          value={member.department}
                          onChange={(e) =>
                            updateMemberField(idx, 'department', e.target.value)
                          }
                          placeholder="CSE / ECE / ISE / AIML"
                          className="min-h-[44px] w-full border border-[#905101]/35 bg-[#FFFDF7] px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#540228] placeholder:text-[#3B1A04]/45 focus:border-[#905101] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99326]/60 aria-[invalid=true]:border-[#9e1c24] aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#9e1c24]/30"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <fieldset
                          id={yearGroupId}
                          aria-invalid={invalidFieldId === yearGroupId}
                          className={
                            invalidFieldId === yearGroupId
                              ? 'border border-[#9e1c24] p-2'
                              : ''
                          }
                        >
                          <legend className="mb-1 font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase">
                            Year of Study *
                          </legend>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {IEEE_WEEK_YEAR_OPTIONS.map((yearOption, optIdx) => {
                              const checked = member.yearOfStudy === yearOption;
                              return (
                                <label
                                  key={yearOption}
                                  className={`flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border px-2.5 py-1.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-[#905101] sm:px-3 ${
                                    checked
                                      ? 'border-[#540228] bg-[#F9EED3] font-semibold text-[#540228]'
                                      : 'border-[#905101]/35 bg-[#FFFDF7] text-[#3B1A04] hover:border-[#905101]'
                                  }`}
                                >
                                  <input
                                    id={
                                      optIdx === 0
                                        ? `${yearGroupId}-0`
                                        : undefined
                                    }
                                    type="radio"
                                    name={yearGroupId}
                                    value={yearOption}
                                    checked={checked}
                                    onChange={() =>
                                      updateMemberField(
                                        idx,
                                        'yearOfStudy',
                                        yearOption
                                      )
                                    }
                                    className="h-4 w-4 shrink-0 accent-[#540228]"
                                  />
                                  <span className="font-[family-name:var(--font-garamond)] text-[0.95rem]">
                                    {yearOption}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex flex-col gap-3">
                          <fieldset className="w-full">
                            <legend className="mb-1 font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase">
                              Are you an IEEE Member? (any 1 member) *
                            </legend>
                            <div className="flex items-center gap-3">
                              <label
                                className={`flex min-h-[44px] cursor-pointer items-center gap-2 border px-3 py-1.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-[#905101] ${
                                  member.isIeeeMember
                                    ? 'border-[#540228] bg-[#F9EED3] font-semibold text-[#540228]'
                                    : 'border-[#905101]/35 bg-[#FFFDF7] text-[#3B1A04] hover:border-[#905101]'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`reg-m${idx}-isIeee`}
                                  checked={member.isIeeeMember}
                                  onChange={() =>
                                    updateMemberIeeeStatus(idx, true)
                                  }
                                  className="h-4 w-4 accent-[#540228]"
                                />
                                <span className="font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.1em] uppercase">
                                  Yes
                                </span>
                              </label>
                              <label
                                className={`flex min-h-[44px] cursor-pointer items-center gap-2 border px-3 py-1.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-[#905101] ${
                                  !member.isIeeeMember
                                    ? 'border-[#540228] bg-[#F9EED3] font-semibold text-[#540228]'
                                    : 'border-[#905101]/35 bg-[#FFFDF7] text-[#3B1A04] hover:border-[#905101]'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`reg-m${idx}-isIeee`}
                                  checked={!member.isIeeeMember}
                                  onChange={() =>
                                    updateMemberIeeeStatus(idx, false)
                                  }
                                  className="h-4 w-4 accent-[#540228]"
                                />
                                <span className="font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.1em] uppercase">
                                  No
                                </span>
                              </label>
                            </div>
                          </fieldset>

                          {member.isIeeeMember && (
                            <div className="w-full">
                              <label
                                htmlFor={ieeeId}
                                className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#3B1A04] uppercase"
                              >
                                IEEE Membership Number (if yes)
                              </label>
                              <input
                                id={ieeeId}
                                type="text"
                                inputMode="numeric"
                                autoCapitalize="none"
                                spellCheck={false}
                                value={member.ieeeMemberId}
                                onChange={(e) =>
                                  updateMemberField(
                                    idx,
                                    'ieeeMemberId',
                                    e.target.value
                                  )
                                }
                                placeholder="100234567"
                                className="min-h-[44px] w-full border border-[#905101]/35 bg-[#FFFDF7] px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#540228] placeholder:text-[#3B1A04]/45 focus:border-[#905101] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99326]/60"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </fieldset>
                );
              })}
            </div>

            {errorMsg && (
              <p
                role="alert"
                aria-live="polite"
                className="mt-3 border border-[#9e1c24]/60 bg-[#fdf2f2] px-3 py-2 font-[family-name:var(--font-garamond)] text-sm font-semibold text-[#7d1119]"
              >
                {errorMsg}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#905101]/25 pt-4">
              <span className="font-[family-name:var(--font-garamond)] text-sm italic text-[#3B1A04]">
                Registration Fee: <strong className="text-[#540228]">₹{feeAmount}</strong> (UPI next)
              </span>
              <div className="flex w-full flex-wrap items-center justify-end gap-2.5 sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost min-h-[44px] flex-1 sm:flex-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-imperial min-h-[44px] flex-1 sm:flex-none"
                >
                  Proceed to Pay ₹{feeAmount} &rarr;
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
