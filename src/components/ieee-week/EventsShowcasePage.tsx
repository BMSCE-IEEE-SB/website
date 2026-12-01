'use client';

import { useMemo, useState } from 'react';
import {
  IEEE_WEEK_CLUBS,
  IEEE_WEEK_EVENTS,
  type IeeeWeekClub,
  type IeeeWeekEvent,
} from '@/data/ieee-week';
import { BannerWaveDivider } from './BannerMotifs';
import { EventPosterCard } from './EventPosterCard';

export interface EventsShowcasePageProps {
  mode: 'ieee-sb' | 'collaborations';
  isActive: boolean;
  registeredEventIds: readonly string[];
  onExploreCollaborations?: () => void;
}

function doesEventMatchClub(event: IeeeWeekEvent, club: IeeeWeekClub): boolean {
  if (club.id === 'ieee-sb') {
    return (
      event.organisingClub === 'IEEE SB' &&
      event.collaboratingClubs.length === 0
    );
  }
  if (club.id === 'rotaract') {
    return event.collaboratingClubs.includes('Rotaract');
  }
  if (club.id === 'inksanity') {
    return event.collaboratingClubs.includes('Inksanity');
  }
  if (club.id === 'ieee-pels') {
    return event.collaboratingClubs.includes('IEEE PELS');
  }
  if (club.id === 'ieee-pes') {
    return event.collaboratingClubs.includes('IEEE PES');
  }
  if (club.id === 'ieee-cs') {
    return event.collaboratingClubs.includes('IEEE CS');
  }
  if (club.id === 'ieee-wie') {
    return event.collaboratingClubs.includes('IEEE WIE');
  }
  if (club.id === 'other') {
    return event.collaboratingClubs.includes('Other Collaborations');
  }
  return false;
}

const IEEE_SB_CLUB = IEEE_WEEK_CLUBS.find((c) => c.id === 'ieee-sb');
const COLLAB_CLUBS = IEEE_WEEK_CLUBS.filter((c) => c.isCollaboration);

export default function EventsShowcasePage({
  mode,
  isActive,
  registeredEventIds,
  onExploreCollaborations,
}: EventsShowcasePageProps) {
  const [selectedClubId, setSelectedClubId] = useState<string>('ALL');

  const ieeeSbEvents = useMemo(() => {
    if (!IEEE_SB_CLUB) return [];
    return IEEE_WEEK_EVENTS.filter((ev) => doesEventMatchClub(ev, IEEE_SB_CLUB));
  }, []);

  const collaborationEvents = useMemo(() => {
    if (selectedClubId === 'ALL') {
      // One representative event card per collaboration club in the 2-per-row grid
      const seen = new Set<string>();
      const cards: IeeeWeekEvent[] = [];
      for (const club of COLLAB_CLUBS) {
        const match = IEEE_WEEK_EVENTS.find(
          (ev) => doesEventMatchClub(ev, club) && !seen.has(ev.id)
        );
        if (match) {
          seen.add(match.id);
          cards.push(match);
        }
      }
      return cards;
    }

    const activeClub = COLLAB_CLUBS.find((c) => c.id === selectedClubId);
    if (!activeClub) return [];
    return IEEE_WEEK_EVENTS.filter((ev) => doesEventMatchClub(ev, activeClub));
  }, [selectedClubId]);

  const activeCollabClub =
    selectedClubId === 'ALL'
      ? null
      : COLLAB_CLUBS.find((c) => c.id === selectedClubId) ?? null;

  if (mode === 'ieee-sb') {
    return (
      <div className={`page-stage-inner ${isActive ? 'visible' : ''}`}>
        <div className="mb-5 text-center">
          <span className="section-eyebrow sweep-text !text-[#F6B32B]">
            II · IEEE STUDENT BRANCH
          </span>
          <h2 className="section-heading sweep-text text-[1.4rem] text-[#F9EED3] sm:text-[2.1rem]">
            IEEE SB Flagship Events
          </h2>
          <p className="mx-auto mt-1.5 max-w-xl font-[family-name:var(--font-garamond)] text-base text-[#F9EED3]/90 sm:text-lg">
            {IEEE_SB_CLUB?.description} Hover a poster to enlarge or click to
            flip for event details.
          </p>
          <div className="mx-auto mt-2 max-w-sm">
            <BannerWaveDivider variant="crimson-to-spruce" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {ieeeSbEvents.map((event) => (
            <EventPosterCard
              key={event.id}
              event={event}
              isRegistered={registeredEventIds.includes(event.id)}
            />
          ))}
        </div>

        {onExploreCollaborations && (
          <div className="mt-6 flex justify-center pb-4">
            <button
              type="button"
              onClick={onExploreCollaborations}
              className="btn-imperial min-h-[44px] gap-2.5 text-xs tracking-[0.18em]"
            >
              <span>Explore Collaborations</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`page-stage-inner ${isActive ? 'visible' : ''}`}>
      <div className="mb-5 text-center">
        <span className="section-eyebrow sweep-text !text-[#F6B32B]">
          III · COLLABORATIONS
        </span>
        <h2 className="section-heading sweep-text text-[1.4rem] text-[#F9EED3] sm:text-[2.1rem]">
          Chapter &amp; Club Collaborations
        </h2>
        <p className="mx-auto mt-1.5 max-w-xl font-[family-name:var(--font-garamond)] text-base text-[#F9EED3]/90 sm:text-lg">
          Joint sessions across IEEE chapters and campus partners. Hover a
          poster to enlarge or click to flip for details.
        </p>
        <div className="mx-auto mt-2 max-w-sm">
          <BannerWaveDivider variant="crimson-to-spruce" />
        </div>

        {/* Collaboration Filter Pills */}
        <div
          className="chronicle-session-rail mt-4 flex touch-pan-x flex-nowrap gap-1.5 overflow-x-auto pb-1.5 sm:flex-wrap sm:justify-center"
          data-horizontal-scroll="true"
          role="group"
          aria-label="Filter by collaborating club"
        >
          <button
            type="button"
            onClick={() => setSelectedClubId('ALL')}
            className={`min-h-[38px] shrink-0 border px-3 py-1.5 font-[family-name:var(--font-cinzel)] text-[0.65rem] font-bold tracking-[0.12em] uppercase transition-colors ${
              selectedClubId === 'ALL'
                ? 'border-[#F6B32B] bg-[#540228] text-[#F6B32B]'
                : 'border-[#F9EED3]/25 bg-[#1C5135]/70 text-[#F9EED3]/90 hover:border-[#F6B32B]'
            }`}
          >
            All Collaborations
          </button>
          {COLLAB_CLUBS.map((club) => (
            <button
              key={club.id}
              type="button"
              onClick={() => setSelectedClubId(club.id)}
              className={`min-h-[38px] shrink-0 border px-3 py-1.5 font-[family-name:var(--font-cinzel)] text-[0.65rem] font-bold tracking-[0.1em] uppercase transition-colors ${
                selectedClubId === club.id
                  ? 'border-[#F6B32B] bg-[#540228] text-[#F6B32B]'
                  : 'border-[#F9EED3]/25 bg-[#1C5135]/70 text-[#F9EED3]/90 hover:border-[#F6B32B]'
              }`}
            >
              {club.shortName}
            </button>
          ))}
        </div>
      </div>

      {activeCollabClub && (
        <div className="mb-4 border border-[#F6B32B]/50 bg-[#540228]/80 px-4 py-3 text-center">
          <h3 className="font-[family-name:var(--font-cinzel)] text-base font-bold tracking-[0.06em] text-[#F6B32B] sm:text-lg">
            {activeCollabClub.name}
          </h3>
          <p className="mt-0.5 font-[family-name:var(--font-garamond)] text-sm text-[#F9EED3]/90 sm:text-base">
            {activeCollabClub.description}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 pb-8 md:grid-cols-2">
        {collaborationEvents.map((event) => (
          <EventPosterCard
            key={event.id}
            event={event}
            isRegistered={registeredEventIds.includes(event.id)}
          />
        ))}
      </div>
    </div>
  );
}
