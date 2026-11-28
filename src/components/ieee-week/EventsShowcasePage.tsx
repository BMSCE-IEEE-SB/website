'use client';

import { useRef, useState } from 'react';
import { IEEE_WEEK_DAYS, type IeeeWeekEvent } from '@/data/ieee-week';

export interface EventsShowcasePageProps {
  isActive: boolean;
  registeredEventIds: readonly string[];
  onInspectEvent: (event: IeeeWeekEvent) => void;
  onRegisterEvent: (event: IeeeWeekEvent) => void;
}

export default function EventsShowcasePage({
  isActive,
  registeredEventIds,
  onInspectEvent,
  onRegisterEvent,
}: EventsShowcasePageProps) {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [selectedEventIndex, setSelectedEventIndex] = useState(0);
  const [switchDirection, setSwitchDirection] = useState<1 | -1>(1);

  const dayTabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sessionTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeDay = IEEE_WEEK_DAYS[selectedDayIndex] ?? IEEE_WEEK_DAYS[0];
  const dayEvents = activeDay?.events ?? [];
  const safeEventIndex =
    selectedEventIndex < dayEvents.length ? selectedEventIndex : 0;
  const activeEvent = dayEvents[safeEventIndex] ?? dayEvents[0];

  const scrollSessionPillIntoView = (eventIdx: number) => {
    requestAnimationFrame(() => {
      sessionTabRefs.current[eventIdx]?.scrollIntoView({
        behavior: 'smooth',
        inline: 'nearest',
        block: 'nearest',
      });
    });
  };

  const selectDayIndex = (nextDayIndex: number) => {
    if (nextDayIndex === selectedDayIndex) return;
    setSwitchDirection(nextDayIndex > selectedDayIndex ? 1 : -1);
    setSelectedDayIndex(nextDayIndex);
    setSelectedEventIndex(0);
    scrollSessionPillIntoView(0);
  };

  const selectEventInDay = (nextEventIndex: number) => {
    if (nextEventIndex < 0 || nextEventIndex >= dayEvents.length) return;
    if (nextEventIndex === safeEventIndex) return;
    setSwitchDirection(nextEventIndex > safeEventIndex ? 1 : -1);
    setSelectedEventIndex(nextEventIndex);
    scrollSessionPillIntoView(nextEventIndex);
  };

  const handleDayTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const count = IEEE_WEEK_DAYS.length;
    if (count === 0) return;

    let nextIndex: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIndex = (selectedDayIndex + 1) % count;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIndex = (selectedDayIndex - 1 + count) % count;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      e.stopPropagation();
      selectDayIndex(nextIndex);
      dayTabRefs.current[nextIndex]?.focus();
    }
  };

  const handleSessionTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const count = dayEvents.length;
    if (count <= 1) return;

    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (safeEventIndex + 1) % count;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (safeEventIndex - 1 + count) % count;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      e.stopPropagation();
      selectEventInDay(nextIndex);
      sessionTabRefs.current[nextIndex]?.focus();
    }
  };

  if (!activeDay || !activeEvent) return null;

  const isActiveEventRegistered = registeredEventIds.includes(activeEvent.id);

  return (
    <div className={`page-stage-inner ${isActive ? 'visible' : ''}`}>
      <div className="mb-2.5 text-center lg:mb-4">
        <span className="section-eyebrow sweep-text">II · THE CHRONICLE</span>
        <h2 className="section-heading sweep-text text-[1.28rem] sm:text-[1.95rem]">
          Five Days of the Green Paradigm
        </h2>
        <svg
          className="brush-divider mx-auto mt-1 h-4 w-[min(240px,62vw)]"
          viewBox="0 0 320 24"
          aria-hidden="true"
        >
          <path d="M 12 12 Q 88 4 160 12 T 308 12" className="brush-main" />
          <path d="M 52 17 Q 160 10 268 17" className="brush-wisp" />
          <polygon points="160,7 165,12 160,17 155,12" className="brush-center" />
        </svg>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-2.5 lg:grid-cols-12 lg:gap-5">
        {/* Left Column / Top Mobile Bar: Day 01–05 Schedule Selector */}
        <div
          role="tablist"
          aria-label="Five days of IEEE Week 2026"
          aria-orientation="vertical"
          onKeyDown={handleDayTabKeyDown}
          className="grid grid-cols-5 gap-1.5 lg:col-span-4 lg:flex lg:flex-col lg:justify-between lg:gap-2"
        >
          {IEEE_WEEK_DAYS.map((day, index) => {
            const isSelected = index === selectedDayIndex;
            const eventCountLabel =
              day.events.length === 1
                ? '1 Event'
                : `${day.events.length} Events`;

            return (
              <button
                key={day.dayNumber}
                ref={(el) => {
                  dayTabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`chronicle-day-tab-${day.dayNumber}`}
                aria-selected={isSelected}
                aria-controls="chronicle-spotlight-panel"
                aria-label={`${day.dayLabel} — ${day.theme} (${eventCountLabel})`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => selectDayIndex(index)}
                className={`chronicle-item ${isSelected ? 'active' : ''} min-h-[48px] flex-col justify-center px-1 py-1.5 text-center lg:min-h-0 lg:flex-row lg:justify-between lg:px-3.5 lg:py-2.5 lg:text-left`}
              >
                <div className="flex flex-col items-center gap-0.5 lg:min-w-0 lg:flex-1 lg:flex-row lg:items-center lg:gap-3">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center border font-[family-name:var(--font-cinzel)] text-[0.66rem] font-black tracking-[0.06em] transition-colors lg:h-9 lg:w-9 lg:text-xs ${
                      isSelected
                        ? 'border-[#e5c158] bg-[linear-gradient(145deg,#a81c26_0%,#7d1119_100%)] text-[#e5c158] shadow-[0_0_12px_rgba(201,162,39,0.4)]'
                        : 'border-[#c9a227]/55 bg-[#7d1119]/45 text-[#c9a227]'
                    }`}
                    aria-hidden="true"
                  >
                    {day.dayNumber}
                  </span>

                  <div className="min-w-0 lg:flex-1">
                    <div className="flex items-center justify-center gap-1.5 lg:justify-start">
                      <span className="font-[family-name:var(--font-garamond)] text-[0.7rem] italic text-[#e5c158] lg:text-[0.84rem]">
                        <span className="lg:hidden">{day.shortDate}</span>
                        <span className="hidden lg:inline">{day.dayLabel}</span>
                      </span>
                      <span className="hidden border border-[#c9a227]/55 bg-[#1a5c3a]/75 px-1.5 py-0.5 font-[family-name:var(--font-cinzel)] text-[0.54rem] font-bold tracking-[0.1em] text-[#f5e6c8] lg:inline-block">
                        {eventCountLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 hidden truncate font-[family-name:var(--font-cinzel)] text-[0.82rem] font-bold tracking-[0.02em] text-[#f5e6c8] lg:block">
                      {day.theme}
                    </p>
                  </div>
                </div>

                <span
                  className={`hidden shrink-0 font-[family-name:var(--font-garamond)] text-sm transition-transform lg:inline-block ${
                    isSelected
                      ? 'translate-x-0.5 text-[#e5c158]'
                      : 'text-[#c9a227]/45'
                  }`}
                  aria-hidden="true"
                >
                  &rarr;
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Column: Selected Day's Multi-Event Folio */}
        <article
          id="chronicle-spotlight-panel"
          role="tabpanel"
          aria-labelledby={`chronicle-day-tab-${activeDay.dayNumber}`}
          className="chronicle-detail lg:col-span-8"
        >
          <svg
            className="border-svg"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect
              x="2"
              y="2"
              width="calc(100% - 4px)"
              height="calc(100% - 4px)"
              pathLength={1000}
              className="border-rect"
            />
            <rect
              x="9"
              y="9"
              width="calc(100% - 18px)"
              height="calc(100% - 18px)"
              pathLength={1000}
              className="border-rect--inner"
            />
          </svg>

          <svg
            className="border-svg"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M 16 62 Q 16 16 62 16" className="corner-ornament" />
            <path d="M 24 46 L 24 24 L 46 24" className="corner-ornament--inner" />
            <circle cx="32" cy="32" r="2.2" className="corner-dot" />

            <path d="M 938 16 Q 984 16 984 62" className="corner-ornament" />
            <path d="M 954 24 L 976 24 L 976 46" className="corner-ornament--inner" />
            <circle cx="968" cy="32" r="2.2" className="corner-dot" />

            <path d="M 16 938 Q 16 984 62 984" className="corner-ornament" />
            <path d="M 24 954 L 24 976 L 46 976" className="corner-ornament--inner" />
            <circle cx="32" cy="968" r="2.2" className="corner-dot" />

            <path d="M 938 984 Q 984 984 984 938" className="corner-ornament" />
            <path d="M 954 976 L 976 976 L 976 954" className="corner-ornament--inner" />
            <circle cx="968" cy="968" r="2.2" className="corner-dot" />
          </svg>

          <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between gap-2.5 sm:gap-3">
            {/* Day Header + Horizontally Scrollable Multi-Event Rail */}
            <div className="min-w-0 border-b border-[#c9a227]/25 pb-2.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-[family-name:var(--font-cinzel)] text-[0.62rem] font-bold tracking-[0.16em] text-[#c9a227] uppercase sm:text-[0.65rem]">
                  {activeDay.dayLabel} &middot; {activeDay.theme}
                </span>

                <div className="flex items-center gap-2">
                  <span className="font-[family-name:var(--font-garamond)] text-xs italic text-[#e5c158]">
                    Session {safeEventIndex + 1} of {dayEvents.length}
                  </span>
                  {dayEvents.length > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous session on this day"
                        onClick={() =>
                          selectEventInDay(
                            (safeEventIndex - 1 + dayEvents.length) %
                              dayEvents.length
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center border border-[#c9a227]/45 bg-[#260518]/80 text-sm text-[#e5c158] transition-colors hover:border-[#e5c158] hover:bg-[#c9a227]/15"
                      >
                        &lsaquo;
                      </button>
                      <button
                        type="button"
                        aria-label="Next session on this day"
                        onClick={() =>
                          selectEventInDay(
                            (safeEventIndex + 1) % dayEvents.length
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center border border-[#c9a227]/45 bg-[#260518]/80 text-sm text-[#e5c158] transition-colors hover:border-[#e5c158] hover:bg-[#c9a227]/15"
                      >
                        &rsaquo;
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div
                role="tablist"
                aria-label={`${activeDay.dayLabel} sessions`}
                data-horizontal-scroll="true"
                onKeyDown={handleSessionTabKeyDown}
                className="chronicle-session-rail flex snap-x snap-mandatory touch-pan-x flex-nowrap gap-2 overflow-x-auto pb-1.5"
              >
                {dayEvents.map((session, sIdx) => {
                  const isSessionActive = sIdx === safeEventIndex;
                  const isSessionRegistered = registeredEventIds.includes(
                    session.id
                  );
                  return (
                    <button
                      key={session.id}
                      ref={(el) => {
                        sessionTabRefs.current[sIdx] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isSessionActive}
                      tabIndex={isSessionActive ? 0 : -1}
                      onClick={() => selectEventInDay(sIdx)}
                      className={`flex min-h-[52px] min-w-[162px] max-w-[196px] shrink-0 snap-start flex-col justify-between border px-2.5 py-2 text-left transition-all sm:min-w-[172px] sm:max-w-[205px] sm:px-3 ${
                        isSessionActive
                          ? 'border-[#e5c158] bg-[#1a5c3a]/70 text-[#f5e6c8] shadow-[0_0_14px_rgba(201,162,39,0.22)]'
                          : 'border-[#c9a227]/35 bg-[#260518]/70 text-[#f5e6c8]/75 hover:border-[#c9a227]/75 hover:text-[#f5e6c8]'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-1.5">
                        <span className="font-[family-name:var(--font-cinzel)] text-[0.58rem] font-bold tracking-[0.12em] text-[#e5c158]">
                          {String(sIdx + 1).padStart(2, '0')} &middot;{' '}
                          {session.time}
                        </span>
                        {isSessionRegistered && (
                          <span
                            className="h-2 w-2 rounded-full bg-[#3aa76d] ring-1 ring-[#e5c158]/80"
                            title="Registered"
                            aria-label="Registered"
                          />
                        )}
                      </div>
                      <p className="truncate font-[family-name:var(--font-garamond)] text-[0.9rem] leading-tight font-semibold">
                        {session.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Session Spotlight with key-triggered motion transition */}
            <div
              key={`${activeDay.dayNumber}-${activeEvent.id}`}
              style={
                {
                  '--spotlight-offset': `${switchDirection * 22}px`,
                } as React.CSSProperties
              }
              className="chronicle-spotlight-enter flex flex-1 flex-col justify-between"
            >
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="event-badge">{activeEvent.badge}</span>
                    <span className="font-[family-name:var(--font-cinzel)] text-[0.64rem] tracking-[0.14em] text-[#c9a227] uppercase sm:text-[0.68rem]">
                      {activeEvent.track}
                    </span>
                    {isActiveEventRegistered && (
                      <span className="border border-[#3aa76d] bg-[#1a5c3a]/80 px-2 py-0.5 font-[family-name:var(--font-cinzel)] text-[0.56rem] font-bold tracking-[0.14em] text-[#f5e6c8] uppercase">
                        Registered &#10003;
                      </span>
                    )}
                    <span className="border border-[#c9a227]/60 bg-[#260518]/80 px-2 py-0.5 font-[family-name:var(--font-cinzel)] text-[0.58rem] font-bold tracking-[0.12em] text-[#e5c158]">
                      ₹{activeEvent.feeInr}
                    </span>
                  </div>
                  <span className="font-[family-name:var(--font-garamond)] text-[0.88rem] italic text-[#e5c158] sm:text-[0.92rem]">
                    {activeEvent.time} &middot; {activeEvent.venue}
                  </span>
                </div>

                <div className="event-title-wrap mb-2">
                  <h3 className="font-[family-name:var(--font-cinzel)] text-lg font-bold leading-tight text-[#f5e6c8] sm:text-2xl">
                    {activeEvent.title}
                  </h3>
                  <svg
                    className="event-title-underline"
                    viewBox="0 0 240 8"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 2 5 Q 70 1 140 5 T 238 4"
                      style={{ strokeDashoffset: isActive ? 0 : 260 }}
                    />
                  </svg>
                </div>

                <p className="font-[family-name:var(--font-garamond)] text-[0.95rem] leading-[1.48] text-[#f5e6c8]/85 sm:text-[0.98rem] sm:leading-[1.52]">
                  {activeEvent.summary}
                </p>

                {activeEvent.highlights.length > 0 && (
                  <ul className="chronicle-highlights">
                    {activeEvent.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#c9a227]/25 pt-3">
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => onRegisterEvent(activeEvent)}
                    className="btn-imperial min-h-[44px] flex-1 sm:flex-none"
                  >
                    {isActiveEventRegistered
                      ? 'Update Pass'
                      : `Register · ₹${activeEvent.feeInr}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectEvent(activeEvent)}
                    className="btn-ghost min-h-[44px] flex-1 sm:flex-none"
                  >
                    Inspect Details
                  </button>
                </div>

                <div className="hidden items-center gap-2.5 sm:flex">
                  <span className="font-[family-name:var(--font-garamond)] text-sm italic text-[#f5e6c8]/65">
                    Day {activeDay.dayNumber} &middot; {dayEvents.length}{' '}
                    Sessions
                  </span>
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#c9a227]/75 bg-[linear-gradient(145deg,#a81c26_0%,#7d1119_100%)] font-[family-name:var(--font-cinzel)] text-[0.65rem] font-black text-[#e5c158] outline outline-1 outline-[#c9a227]/35 outline-offset-2"
                    style={{
                      filter: 'url(#ink-rough)',
                      transform: 'rotate(-4deg)',
                    }}
                    aria-hidden="true"
                  >
                    {activeDay.dayNumber}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
