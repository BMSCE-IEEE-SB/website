'use client';

import { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  IEEE_WEEK_CHAPTERS,
  IEEE_WEEK_EVENTS,
  IEEE_WEEK_META,
  type IeeeWeekChapter,
  type IeeeWeekEvent,
} from '@/data/ieee-week';

export interface ChronicleMenuProps {
  activePage: IeeeWeekChapter['index'];
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelectPage: (index: IeeeWeekChapter['index']) => void;
}

function getClubLabel(event: IeeeWeekEvent): string {
  if (event.collaboratingClubs.length === 0) {
    return event.organisingClub;
  }
  return `${event.organisingClub} × ${event.collaboratingClubs.join(' · ')}`;
}

export function ChronicleMenu({
  activePage,
  isOpen,
  onOpen,
  onClose,
  onSelectPage,
}: ChronicleMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const eventsByDay = useMemo(() => {
    const groups = new Map<string, IeeeWeekEvent[]>();
    for (const event of IEEE_WEEK_EVENTS) {
      const existing = groups.get(event.dayLabel);
      if (existing) {
        existing.push(event);
      } else {
        groups.set(event.dayLabel, [event]);
      }
    }
    return Array.from(groups.entries());
  }, []);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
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
  }, [isOpen, onClose]);

  if (activePage < 1) {
    return null;
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={onOpen}
        aria-label="Open IEEE Week navigation menu"
        aria-expanded={isOpen}
        aria-controls="ieee-week-menu-drawer"
        className="fixed top-4 right-4 z-40 flex min-h-[42px] min-w-[42px] items-center justify-center border border-[#F6B32B] bg-[#540228] text-[#F6B32B] shadow-[0_6px_20px_rgba(10,1,7,0.55)] transition-colors hover:bg-[#6b0634] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6B32B] motion-reduce:transition-none sm:top-6 sm:right-6"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#14020d]/75 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <div
            ref={panelRef}
            id="ieee-week-menu-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="IEEE Week navigation"
            data-inner-scroll="true"
            className="flex h-full w-full max-w-md flex-col overflow-y-auto overscroll-contain border-l-2 border-[#F6B32B] bg-[#540228] text-[#F9EED3] shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#F6B32B]/35 bg-[#540228]/95 px-5 py-4 backdrop-blur-md">
              <div>
                <p className="font-[family-name:var(--font-cinzel)] text-[0.65rem] font-bold tracking-[0.22em] text-[#F6B32B] uppercase">
                  {IEEE_WEEK_META.title}
                </p>
                <p className="font-[family-name:var(--font-garamond)] text-sm text-[#F9EED3]/80">
                  {IEEE_WEEK_META.theme}
                </p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="flex min-h-[42px] min-w-[42px] items-center justify-center border border-[#F6B32B]/70 bg-[#3d0a28] text-[#F6B32B] transition-colors hover:border-[#F6B32B] hover:bg-[#6b0634] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6B32B] motion-reduce:transition-none"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </svg>
              </button>
            </div>

            <div className="space-y-6 px-5 py-5">
              <section aria-labelledby="menu-chapters-heading">
                <h2
                  id="menu-chapters-heading"
                  className="mb-2.5 font-[family-name:var(--font-cinzel)] text-[0.68rem] font-bold tracking-[0.2em] text-[#F6B32B] uppercase"
                >
                  Chronicle Sections
                </h2>
                <div className="space-y-2">
                  {IEEE_WEEK_CHAPTERS.map((chapter) => {
                    const isCurrent = activePage === chapter.index;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectPage(chapter.index);
                        }}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={`flex min-h-[44px] w-full items-center justify-between border px-3.5 py-2 text-left transition-colors motion-reduce:transition-none ${
                          isCurrent
                            ? 'border-[#F6B32B] bg-[#1C5135] text-[#F9EED3]'
                            : 'border-[#F6B32B]/35 bg-[#3d0a28]/80 text-[#F9EED3]/90 hover:border-[#F6B32B] hover:bg-[#6b0634]/70'
                        }`}
                      >
                        <span className="font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.14em] uppercase">
                          {chapter.shortLabel}
                        </span>
                        <span className="font-[family-name:var(--font-garamond)] text-sm text-[#F6B32B]">
                          {chapter.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section aria-labelledby="menu-events-heading">
                <div className="mb-2.5 flex items-center justify-between">
                  <h2
                    id="menu-events-heading"
                    className="font-[family-name:var(--font-cinzel)] text-[0.68rem] font-bold tracking-[0.2em] text-[#F6B32B] uppercase"
                  >
                    All IEEE Week Events
                  </h2>
                  <span className="font-[family-name:var(--font-cinzel)] text-[0.62rem] tracking-[0.14em] text-[#F9EED3]/70">
                    {IEEE_WEEK_EVENTS.length} SESSIONS
                  </span>
                </div>

                <div className="space-y-4">
                  {eventsByDay.map(([dayLabel, dayEvents]) => (
                    <div key={dayLabel} className="space-y-1.5">
                      <p className="border-b border-[#F6B32B]/25 pb-1 font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.16em] text-[#F6B32B]/90 uppercase">
                        {dayLabel}
                      </p>
                      <ul className="space-y-1.5">
                        {dayEvents.map((event) => (
                          <li key={event.id}>
                            <Link
                              href={`/ieee-week/events/${event.id}`}
                              onClick={onClose}
                              className="group block border border-[#F6B32B]/25 bg-[#3d0a28]/70 px-3 py-2.5 transition-colors hover:border-[#F6B32B] hover:bg-[#1C5135]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6B32B] motion-reduce:transition-none"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-[family-name:var(--font-cinzel)] text-xs font-bold tracking-[0.06em] text-[#F9EED3] group-hover:text-[#F6B32B]">
                                  {event.title}
                                </span>
                                <span className="shrink-0 font-[family-name:var(--font-cinzel)] text-[0.62rem] tracking-[0.1em] text-[#F6B32B]">
                                  &rarr;
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.75rem] text-[#F9EED3]/75">
                                <span className="font-semibold text-[#F6B32B]/95">
                                  {getClubLabel(event)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{event.time}</span>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
