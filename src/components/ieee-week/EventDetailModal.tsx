'use client';

import { useEffect, useRef } from 'react';
import type { IeeeWeekEvent } from '@/data/ieee-week';

export interface EventDetailModalProps {
  event: IeeeWeekEvent | null;
  isRegistered: boolean;
  onRegisterEvent: (event: IeeeWeekEvent) => void;
  onClose: () => void;
}

export default function EventDetailModal({
  event,
  isRegistered,
  onRegisterEvent,
  onClose,
}: EventDetailModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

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
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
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

  return (
    <div
      id="chronicle-modal"
      className="open fixed inset-0 z-[70] flex items-center justify-center bg-[#14020d]/80 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chronicle-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        data-inner-scroll="true"
        className="modal-panel relative max-h-[88dvh] w-full max-w-[580px] overflow-y-auto border-[1.5px] border-[#c9a227] bg-[linear-gradient(160deg,rgba(38,5,24,0.97)_0%,rgba(61,10,40,0.95)_100%)] p-6 shadow-[0_28px_80px_rgba(0,0,0,0.78),0_0_40px_rgba(201,162,39,0.2)] outline outline-1 outline-[#c9a227]/45 outline-offset-[6px] sm:p-9"
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M 2 9 L 2 2 L 9 2" fill="none" stroke="#e5c158" strokeWidth="0.6" strokeOpacity="0.7" />
          <path d="M 91 2 L 98 2 L 98 9" fill="none" stroke="#e5c158" strokeWidth="0.6" strokeOpacity="0.7" />
          <path d="M 2 91 L 2 98 L 9 98" fill="none" stroke="#e5c158" strokeWidth="0.6" strokeOpacity="0.7" />
          <path d="M 91 98 L 98 98 L 98 91" fill="none" stroke="#e5c158" strokeWidth="0.6" strokeOpacity="0.7" />
        </svg>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close chronicle detail"
          className="modal-close absolute top-3.5 right-4 flex h-8 w-8 items-center justify-center border border-[#c9a227]/45 bg-transparent text-lg leading-none text-[#e5c158] transition-colors hover:border-[#e5c158] hover:bg-[#c9a227]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5c158]"
        >
          &times;
        </button>

        <div className="mb-3 flex flex-wrap items-center gap-2.5 pr-10">
          <span className="modal-badge inline-block border border-[#F6B32B]/75 bg-[#1C5135]/95 px-3 py-1 font-[family-name:var(--font-cinzel)] text-[0.7rem] font-bold tracking-[0.18em] text-[#F9EED3]">
            {event.collaboratingClubs.length > 0
              ? `${event.organisingClub} × ${event.collaboratingClubs.join(' × ')}`
              : event.organisingClub}{' '}
            &middot; {event.dayLabel}
          </span>
          <span className="font-[family-name:var(--font-cinzel)] text-[0.68rem] tracking-[0.14em] text-[#F6B32B] uppercase">
            {event.badge} &middot; {event.track}
          </span>
        </div>

        <h3
          id="chronicle-modal-title"
          className="modal-title mb-1.5 font-[family-name:var(--font-cinzel)] text-2xl font-bold tracking-[0.04em] text-[#f5e6c8] sm:text-[1.75rem]"
        >
          {event.title}
        </h3>

        <p className="modal-meta mb-4 font-[family-name:var(--font-garamond)] text-base italic text-[#e5c158]">
          {event.meta || `${event.time} · ${event.venue}`} &middot; Entry Fee ₹{event.feeInr}
        </p>

        <svg className="mb-4 h-4 w-48 overflow-visible" viewBox="0 0 240 12" aria-hidden="true">
          <path
            d="M 2 6 Q 68 1 120 6 T 238 6"
            fill="none"
            stroke="#c9a227"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <polygon points="120,2 124,6 120,10 116,6" fill="#e5c158" />
        </svg>

        <p className="modal-desc mb-5 font-[family-name:var(--font-garamond)] text-[1.06rem] leading-[1.65] text-[#f5e6c8]/85">
          {event.description}
        </p>

        {event.highlights.length > 0 && (
          <div className="border-t border-[#c9a227]/25 pt-4">
            <p className="mb-2.5 font-[family-name:var(--font-cinzel)] text-[0.68rem] font-bold tracking-[0.2em] text-[#c9a227] uppercase">
              Chronicle Highlights
            </p>
            <ul className="space-y-1.5">
              {event.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 font-[family-name:var(--font-garamond)] text-[0.98rem] leading-snug text-[#f5e6c8]/90"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#3aa76d] ring-1 ring-[#e5c158]/70"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#c9a227]/25 pt-4">
          <button
            type="button"
            onClick={() => onRegisterEvent(event)}
            className="btn-imperial"
          >
            {isRegistered
              ? 'Registered · View / Update'
              : `Register · ₹${event.feeInr}`}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
