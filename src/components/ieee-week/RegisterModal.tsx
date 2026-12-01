'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Smartphone } from 'lucide-react';
import { FALLBACK_PAYEE, loadPayee, type Payee } from '@/lib/pricing';
import type {
  IeeeWeekEvent,
  IeeeWeekEventRegistration,
  IeeeWeekParticipantProfile,
} from '@/data/ieee-week';

export interface RegisterModalProps {
  event: IeeeWeekEvent | null;
  existingRegistration: IeeeWeekEventRegistration | null;
  savedProfile: IeeeWeekParticipantProfile | null;
  onSaveRegistration: (registration: IeeeWeekEventRegistration) => void;
  onClose: () => void;
}

type ModalStep = 'details' | 'payment' | 'confirmed';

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

  const initialSource = existingRegistration ?? savedProfile;
  const [step, setStep] = useState<ModalStep>('details');
  const [fullName, setFullName] = useState(initialSource?.fullName ?? '');
  const [email, setEmail] = useState(initialSource?.email ?? '');
  const [usnOrAffiliation, setUsnOrAffiliation] = useState(
    initialSource?.usnOrAffiliation ?? ''
  );
  const [phone, setPhone] = useState(initialSource?.phone ?? '');
  const [ieeeMemberId, setIeeeMemberId] = useState(
    initialSource?.ieeeMemberId ?? ''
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

  const feeAmount = event.feeInr;
  const upiNote = `IEEEWEEK26-${event.id}-${usnOrAffiliation.trim() || 'REG'}`;
  const upiLink = `upi://pay?pa=${encodeURIComponent(payee.vpa)}&pn=${encodeURIComponent(payee.name)}&am=${feeAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(upiNote)}`;

  const handleContinueToPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedAffil = usnOrAffiliation.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (trimmedAffil.length < 2) {
      setErrorMsg('Please enter your USN or institution / affiliation.');
      return;
    }
    if (trimmedPhone.replace(/\D/g, '').length < 8) {
      setErrorMsg('Please enter a valid contact phone number.');
      return;
    }

    setErrorMsg(null);
    setStep('payment');
  };

  const handleConfirmPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanUtr = utrReference.trim();

    if (feeAmount > 0) {
      if (cleanUtr.length < 6) {
        setErrorMsg('Enter your UPI Transaction ID / UTR reference (min 6 characters).');
        return;
      }
      if (!paidConfirmed) {
        setErrorMsg('Please confirm that you have completed the UPI payment.');
        return;
      }
    }

    const registration: IeeeWeekEventRegistration = {
      passCode: existingRegistration?.passCode ?? generatePassCode(),
      eventId: event.id,
      fullName: fullName.trim(),
      email: email.trim(),
      usnOrAffiliation: usnOrAffiliation.trim(),
      phone: phone.trim(),
      ieeeMemberId: ieeeMemberId.trim(),
      amountInr: feeAmount,
      utrReference: cleanUtr || 'FREE-ENTRY',
      submittedAt: new Date().toISOString(),
    };

    onSaveRegistration(registration);
    setConfirmedPass(registration);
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
        className="modal-panel relative max-h-[90dvh] w-full max-w-[580px] overflow-y-auto border-[1.5px] border-[#c9a227] bg-[linear-gradient(160deg,rgba(38,5,24,0.98)_0%,rgba(61,10,40,0.96)_100%)] p-5 shadow-[0_28px_80px_rgba(0,0,0,0.82),0_0_40px_rgba(201,162,39,0.22)] outline outline-1 outline-[#c9a227]/45 outline-offset-[6px] sm:p-8"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close event registration dialog"
          className="modal-close absolute top-3.5 right-4 flex h-9 w-9 items-center justify-center border border-[#c9a227]/45 bg-transparent text-lg leading-none text-[#e5c158] transition-colors hover:border-[#e5c158] hover:bg-[#c9a227]/15"
        >
          &times;
        </button>

        {step === 'confirmed' && confirmedPass ? (
          <div className="py-2 text-center">
            <span className="modal-badge inline-block border border-[#c9a227]/75 bg-[#1a5c3a]/90 px-3 py-1 font-[family-name:var(--font-cinzel)] text-[0.7rem] font-bold tracking-[0.18em] text-[#f5e6c8]">
              PASS SEALED &middot; {confirmedPass.passCode}
            </span>

            <h3
              id="register-modal-title"
              className="mt-2 font-[family-name:var(--font-cinzel)] text-2xl font-bold tracking-[0.04em] text-[#f5e6c8] sm:text-[1.75rem]"
            >
              Registration Confirmed
            </h3>

            <p className="mt-1 font-[family-name:var(--font-garamond)] text-base italic text-[#e5c158]">
              {confirmedPass.fullName} &middot; {confirmedPass.usnOrAffiliation}
            </p>

            <div className="my-5 border border-[#c9a227]/40 bg-[#260518]/80 p-4 text-left">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.16em] text-[#c9a227] uppercase">
                  {event.badge} &middot; {event.dayLabel}
                </span>
                <span className="font-[family-name:var(--font-garamond)] text-sm font-semibold text-[#3aa76d]">
                  Paid ₹{confirmedPass.amountInr}
                </span>
              </div>
              <p className="font-[family-name:var(--font-cinzel)] text-lg font-bold text-[#f5e6c8]">
                {event.title}
              </p>
              <p className="mt-1 font-[family-name:var(--font-garamond)] text-sm italic text-[#e5c158]">
                {event.time} &middot; {event.venue}
              </p>
              <p className="mt-2 border-t border-[#c9a227]/20 pt-2 font-[family-name:var(--font-garamond)] text-xs text-[#f5e6c8]/75">
                UTR Ref: <strong className="text-[#f5e6c8]">{confirmedPass.utrReference}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="btn-ghost"
              >
                Edit Details
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-imperial"
              >
                Done
              </button>
            </div>
          </div>
        ) : step === 'payment' ? (
          <form onSubmit={handleConfirmPayment} noValidate>
            <div className="mb-3 pr-10">
              <span className="modal-badge inline-block border border-[#c9a227]/75 bg-[#1a5c3a]/90 px-3 py-1 font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.16em] text-[#f5e6c8]">
                STEP 2 OF 2 &middot; UPI PAYMENT &middot; ₹{feeAmount}
              </span>
              <h3
                id="register-modal-title"
                className="mt-1 font-[family-name:var(--font-cinzel)] text-xl font-bold tracking-[0.04em] text-[#f5e6c8] sm:text-2xl"
              >
                Complete Payment for {event.title}
              </h3>
              <p className="mt-0.5 font-[family-name:var(--font-garamond)] text-[0.95rem] italic text-[#e5c158]">
                {event.dayLabel} &middot; {event.time} &middot; {event.venue}
              </p>
            </div>

            <div className="grid grid-cols-1 items-center gap-4 border border-[#c9a227]/35 bg-[#260518]/80 p-4 sm:grid-cols-12">
              <div className="flex flex-col items-center justify-center sm:col-span-5">
                <div className="bg-[#F9EED3] p-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
                  <QRCodeSVG
                    id="ieee-week-upi-qr"
                    value={upiLink}
                    size={156}
                    level="M"
                    marginSize={0}
                  />
                </div>
                <p className="mt-2 font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.14em] text-[#e5c158]">
                  AMOUNT: ₹{feeAmount}
                </p>
              </div>

              <div className="space-y-3 sm:col-span-7">
                <div>
                  <span className="block font-[family-name:var(--font-cinzel)] text-[0.62rem] font-bold tracking-[0.16em] text-[#c9a227] uppercase">
                    Payee UPI ID ({payee.name})
                  </span>
                  <div className="mt-1 flex items-center justify-between gap-2 border border-[#c9a227]/35 bg-[#3d0a28]/70 px-3 py-1.5">
                    <span className="truncate font-mono text-xs text-[#f5e6c8]">
                      {payee.vpa}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex shrink-0 items-center gap-1 font-[family-name:var(--font-cinzel)] text-[0.62rem] font-bold tracking-[0.1em] text-[#e5c158] hover:text-[#f5e6c8]"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedVpa ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <a
                  href={upiLink}
                  className="btn-ghost flex min-h-[42px] w-full items-center justify-center gap-2 text-center"
                >
                  <Smartphone className="h-4 w-4 text-[#e5c158]" />
                  <span>Open UPI App (₹{feeAmount})</span>
                </a>

                <div>
                  <label
                    htmlFor="reg-utr"
                    className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.14em] text-[#c9a227] uppercase"
                  >
                    UPI Transaction ID / UTR Ref *
                  </label>
                  <input
                    id="reg-utr"
                    type="text"
                    required
                    value={utrReference}
                    onChange={(e) => setUtrReference(e.target.value)}
                    placeholder="e.g. 431209876543"
                    className="w-full border border-[#c9a227]/45 bg-[#3d0a28]/90 px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#f5e6c8] placeholder:text-[#f5e6c8]/35 focus:border-[#e5c158] focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2 text-xs text-[#f5e6c8]/85">
                  <input
                    type="checkbox"
                    checked={paidConfirmed}
                    onChange={(e) => setPaidConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#3aa76d]"
                  />
                  <span className="font-[family-name:var(--font-garamond)] text-sm leading-snug">
                    I have completed the ₹{feeAmount} UPI transfer for{' '}
                    <strong className="text-[#e5c158]">{event.title}</strong>.
                  </span>
                </label>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-3 border border-[#e5c158]/60 bg-[#7d1119]/65 px-3 py-1.5 font-[family-name:var(--font-garamond)] text-sm text-[#f5e6c8]"
              >
                {errorMsg}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#c9a227]/25 pt-4">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep('details');
                }}
                className="btn-ghost min-h-[42px]"
              >
                &larr; Back
              </button>
              <button
                type="submit"
                className="btn-imperial min-h-[42px] flex-1 sm:flex-none"
              >
                Verify &amp; Confirm Pass
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleContinueToPayment} noValidate>
            <div className="mb-3 pr-10">
              <span className="modal-badge inline-block border border-[#c9a227]/75 bg-[#1a5c3a]/90 px-3 py-1 font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.16em] text-[#f5e6c8]">
                STEP 1 OF 2 &middot; {event.badge} &middot; FEE ₹{feeAmount}
              </span>
              <h3
                id="register-modal-title"
                className="mt-1 font-[family-name:var(--font-cinzel)] text-xl font-bold tracking-[0.04em] text-[#f5e6c8] sm:text-2xl"
              >
                {event.title}
              </h3>
              <p className="mt-0.5 font-[family-name:var(--font-garamond)] text-[0.96rem] italic text-[#e5c158]">
                {event.dayLabel} &middot; {event.time} &middot; {event.venue}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-fullname"
                  className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.66rem] font-bold tracking-[0.14em] text-[#c9a227] uppercase"
                >
                  Full Name *
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full border border-[#c9a227]/45 bg-[#260518]/90 px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#f5e6c8] placeholder:text-[#f5e6c8]/35 focus:border-[#e5c158] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.66rem] font-bold tracking-[0.14em] text-[#c9a227] uppercase"
                >
                  Email Address *
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@bmsce.ac.in"
                  className="w-full border border-[#c9a227]/45 bg-[#260518]/90 px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#f5e6c8] placeholder:text-[#f5e6c8]/35 focus:border-[#e5c158] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-usn"
                  className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.66rem] font-bold tracking-[0.14em] text-[#c9a227] uppercase"
                >
                  USN / Institution *
                </label>
                <input
                  id="reg-usn"
                  type="text"
                  required
                  value={usnOrAffiliation}
                  onChange={(e) => setUsnOrAffiliation(e.target.value)}
                  placeholder="1BM24CS001 · BMSCE"
                  className="w-full border border-[#c9a227]/45 bg-[#260518]/90 px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#f5e6c8] placeholder:text-[#f5e6c8]/35 focus:border-[#e5c158] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
                <div>
                  <label
                    htmlFor="reg-phone"
                    className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.66rem] font-bold tracking-[0.14em] text-[#c9a227] uppercase"
                  >
                    Phone *
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full border border-[#c9a227]/45 bg-[#260518]/90 px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#f5e6c8] placeholder:text-[#f5e6c8]/35 focus:border-[#e5c158] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-ieee-id"
                    className="mb-1 block font-[family-name:var(--font-cinzel)] text-[0.66rem] font-bold tracking-[0.14em] text-[#c9a227] uppercase"
                  >
                    IEEE ID (Opt.)
                  </label>
                  <input
                    id="reg-ieee-id"
                    type="text"
                    value={ieeeMemberId}
                    onChange={(e) => setIeeeMemberId(e.target.value)}
                    placeholder="100234567"
                    className="w-full border border-[#c9a227]/45 bg-[#260518]/90 px-3 py-2 font-[family-name:var(--font-garamond)] text-base text-[#f5e6c8] placeholder:text-[#f5e6c8]/35 focus:border-[#e5c158] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-3 border border-[#e5c158]/60 bg-[#7d1119]/65 px-3 py-1.5 font-[family-name:var(--font-garamond)] text-sm text-[#f5e6c8]"
              >
                {errorMsg}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#c9a227]/25 pt-4">
              <span className="font-[family-name:var(--font-garamond)] text-sm italic text-[#e5c158]">
                Registration Fee: <strong>₹{feeAmount}</strong> (UPI next)
              </span>
              <div className="flex w-full flex-wrap items-center justify-end gap-2.5 sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost min-h-[42px] flex-1 sm:flex-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-imperial min-h-[42px] flex-1 sm:flex-none"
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
