'use client';

import { useState, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { IeeeWeekEvent } from '@/data/ieee-week';

export interface EventPosterCardProps {
  event: IeeeWeekEvent;
  isRegistered?: boolean;
}

export function EventPosterCard({
  event,
  isRegistered = false,
}: EventPosterCardProps) {
  const router = useRouter();
  const [isFlipped, setIsFlipped] = useState(false);

  const isCollab = event.collaboratingClubs.length > 0;
  const clubLabel = isCollab
    ? `${event.organisingClub} × ${event.collaboratingClubs.join(' × ')}`
    : event.organisingClub;

  const toggleFlip = () => {
    setIsFlipped((prev) => !prev);
  };

  const handlePosterKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleFlip();
    }
  };

  return (
    <article className="flex flex-col border border-[#F6B32B]/70 bg-[#540228]/90 p-3 shadow-lg transition-colors duration-300 hover:border-[#F6B32B]">
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isFlipped}
        aria-label={`${event.title} poster. ${
          isFlipped
            ? 'Showing event details. Activate to flip back to poster.'
            : 'Activate to flip for event details.'
        }`}
        onClick={toggleFlip}
        onKeyDown={handlePosterKeyDown}
        className="poster-flip-scene group h-[290px] w-full cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F6B32B] sm:h-[310px]"
      >
        <div
          className={`poster-flip-card relative h-full w-full ${
            isFlipped ? 'is-flipped' : ''
          }`}
        >
          {/* Front Face: Typographic / Image Poster */}
          <div
            aria-hidden={isFlipped}
            className="poster-flip-face poster-flip-face--front flex overflow-hidden border border-[#F6B32B]/70 bg-[#540228]"
          >
            <div
              className={`poster-artwork relative flex h-full w-full flex-col justify-between p-4 transition-transform duration-500 ease-out group-hover:scale-105 sm:p-5 ${
                isCollab
                  ? 'bg-[linear-gradient(145deg,#540228_0%,#1C5135_62%,#0f301f_100%)]'
                  : 'bg-[linear-gradient(145deg,#540228_0%,#650439_52%,#905101_100%)]'
              }`}
            >
              {event.image && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={event.image}
                    alt={`${event.title} poster`}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgba(84,2,40,0.72)_0%,rgba(28,81,53,0.58)_55%,rgba(59,1,28,0.88)_100%)]"
                    aria-hidden="true"
                  />
                </>
              )}

              {/* Decorative Inner Frame */}
              <div
                className="pointer-events-none absolute inset-2.5 border border-[#F6B32B]/35"
                aria-hidden="true"
              />

              {/* Top Bar */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span className="border border-[#F6B32B]/70 bg-[#1C5135]/95 px-2.5 py-0.5 font-[family-name:var(--font-cinzel)] text-[0.6rem] font-bold tracking-[0.14em] text-[#F9EED3] uppercase">
                  {clubLabel}
                </span>
                <span className="font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.1em] text-[#F6B32B] uppercase">
                  {event.dayLabel} &middot; {event.time}
                </span>
              </div>

              {/* Centerpiece */}
              <div className="relative z-10 my-auto py-2 text-center">
                <span className="inline-block border border-[#540228]/40 bg-[#F6B32B] px-2.5 py-0.5 font-[family-name:var(--font-cinzel)] text-[0.6rem] font-black tracking-[0.18em] text-[#540228] uppercase">
                  {event.badge}
                </span>
                <h3 className="mt-2 font-[family-name:var(--font-cinzel)] text-lg font-black leading-tight tracking-[0.04em] text-[#F9EED3] drop-shadow sm:text-xl">
                  {event.title}
                </h3>
                <p className="mt-1 font-[family-name:var(--font-garamond)] text-sm italic text-[#F9EED3]/90 sm:text-base">
                  {event.track}
                </p>
              </div>

              {/* Bottom Bar */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#F6B32B]/35 pt-2">
                <span className="font-[family-name:var(--font-cinzel)] text-[0.64rem] font-bold tracking-[0.1em] text-[#F6B32B]">
                  {event.venue} &middot; ₹{event.feeInr}
                </span>
                <span className="font-[family-name:var(--font-cinzel)] text-[0.58rem] font-semibold tracking-[0.14em] text-[#F9EED3]/85 uppercase">
                  {isRegistered ? 'Pass Saved ✓ · ' : ''}Click to flip &#8635;
                </span>
              </div>
            </div>
          </div>

          {/* Back Face: Dedicated Event Poster Slot + Summary */}
          <div
            aria-hidden={!isFlipped}
            className="poster-flip-face poster-flip-face--back flex flex-col border border-[#F6B32B] bg-[#F9EED3] p-3 text-[#540228] sm:p-3.5"
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#905101]/25 pb-1.5">
              <span className="border border-[#1C5135] bg-[#1C5135] px-2 py-0.5 font-[family-name:var(--font-cinzel)] text-[0.55rem] font-bold tracking-[0.12em] text-[#F9EED3] uppercase">
                {clubLabel}
              </span>
              <span className="font-[family-name:var(--font-cinzel)] text-[0.55rem] font-bold tracking-[0.12em] text-[#905101] uppercase">
                Click to flip back &#8635;
              </span>
            </div>

            <div className="mt-2 flex min-h-0 flex-1 items-stretch gap-2.5 sm:gap-3">
              {/* Dedicated Event Poster Slot (3:4 portrait poster aspect ratio) */}
              <div className="poster-back-slot relative h-full shrink-0 overflow-hidden">
                {event.posterUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={event.posterUrl}
                    alt={`${event.title} poster`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-between p-2 text-center">
                    <span className="inline-block border border-[#905101]/45 bg-[#1C5135] px-1.5 py-0.5 font-[family-name:var(--font-cinzel)] text-[0.48rem] font-bold tracking-[0.12em] text-[#F9EED3] uppercase">
                      {event.organisingClub}
                    </span>

                    <div className="my-auto px-0.5">
                      <p className="line-clamp-3 font-[family-name:var(--font-cinzel)] text-[0.62rem] font-black leading-tight text-[#540228] sm:text-[0.68rem]">
                        {event.title}
                      </p>
                    </div>

                    <span className="w-full border-t border-[#D99326]/55 pt-1 font-[family-name:var(--font-cinzel)] text-[0.46rem] font-bold tracking-[0.12em] text-[#905101] uppercase">
                      Poster Coming Soon
                    </span>
                  </div>
                )}
              </div>

              {/* Event Summary & Key Info */}
              <div className="flex min-w-0 flex-1 flex-col justify-between overflow-hidden">
                <div>
                  <h3 className="line-clamp-2 font-[family-name:var(--font-cinzel)] text-[0.82rem] font-black leading-snug text-[#540228] sm:text-[0.9rem]">
                    {event.title}
                  </h3>

                  <div className="mt-1 grid grid-cols-1 gap-y-0.5 border-y border-[#905101]/20 py-1 text-[0.65rem] font-semibold leading-tight text-[#1C5135] sm:text-[0.68rem]">
                    <span className="truncate">
                      {event.dateLabel} &middot; {event.time}
                    </span>
                    <span className="truncate">
                      {event.venue} &middot; ₹{event.feeInr}
                    </span>
                  </div>

                  <p className="mt-1.5 line-clamp-4 font-[family-name:var(--font-garamond)] text-[0.82rem] leading-snug text-[#3a1224] sm:line-clamp-5 sm:text-[0.86rem]">
                    {event.summary}
                  </p>
                </div>

                {event.highlights.length > 0 && (
                  <p className="mt-1 truncate border-t border-[#905101]/15 pt-1 font-[family-name:var(--font-cinzel)] text-[0.52rem] font-bold tracking-[0.08em] text-[#905101] uppercase">
                    {event.highlights[0]}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Single Action Button Under Each Card */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          router.push(`/ieee-week/events/${event.id}`);
        }}
        className="btn-imperial mt-3 min-h-[44px] w-full justify-center text-xs tracking-[0.16em]"
      >
        Event Details
      </button>
    </article>
  );
}
