'use client';

import Link from 'next/link';
import { IEEE_WEEK_INVOCATION } from '@/data/ieee-week';
import { BannerWaveDivider } from './BannerMotifs';

export interface InvocationPageProps {
  isActive: boolean;
  registeredCount: number;
  onBrowseEvents: () => void;
  onReturnToGate: () => void;
}

export default function InvocationPage({
  isActive,
  registeredCount,
  onBrowseEvents,
  onReturnToGate,
}: InvocationPageProps) {
  return (
    <div className={`page-stage-inner ${isActive ? 'visible' : ''}`}>
      <div className={`pavilion-finale ${isActive ? 'visible' : ''}`}>
        <article className="finale-card">
          <svg className="border-svg" preserveAspectRatio="none" aria-hidden="true">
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

          <span className="section-eyebrow sweep-text">{IEEE_WEEK_INVOCATION.eyebrow}</span>

          <h2 className="finale-title sweep-text mt-3">{IEEE_WEEK_INVOCATION.title}</h2>
          <p className="finale-sub sweep-text">{IEEE_WEEK_INVOCATION.subtitle}</p>
          <p className="finale-hashtag sweep-text">{IEEE_WEEK_INVOCATION.hashtag}</p>
          <div className="mx-auto mb-4 max-w-xs">
            <BannerWaveDivider variant="gold-accent" />
          </div>
          <p className="finale-closing sweep-text">{IEEE_WEEK_INVOCATION.closingNote}</p>

          <div className="finale-actions">
            <button type="button" onClick={onBrowseEvents} className="btn-imperial">
              {registeredCount > 0
                ? `Registered (${registeredCount}) · Explore Events`
                : 'Explore Events & Register'}
            </button>
            <button type="button" onClick={onReturnToGate} className="btn-ghost">
              Return to Gate
            </button>
            <Link href="/" className="btn-ghost">
              Back to BMSCE IEEE
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}
