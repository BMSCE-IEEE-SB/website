'use client';

import { IEEE_WEEK_META } from '@/data/ieee-week';
import { BannerWaveDivider } from './BannerMotifs';

export interface ComingSoonPageProps {
  isActive: boolean;
  onReturnToGate: () => void;
}

export default function ComingSoonPage({
  isActive,
  onReturnToGate,
}: ComingSoonPageProps) {
  return (
    <div className={`page-stage-inner ${isActive ? 'visible' : ''}`}>
      <div className={`pavilion-finale ${isActive ? 'visible' : ''}`}>
        <article className="finale-card border border-[#F6B32B]/70 !bg-[#540228]/95">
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

          <span className="section-eyebrow sweep-text !text-[#F6B32B]">
            II · {IEEE_WEEK_META.theme}
          </span>

          <h2 className="finale-title sweep-text mt-3 !font-[family-name:var(--font-cinzel)] !text-[clamp(1.6rem,3.6vw,2.5rem)] !font-bold !tracking-[0.2em] !text-white uppercase [font-variant-ligatures:none] [font-feature-settings:'liga'_0,'dlig'_0,'kern'_0]">
            Coming Soon
          </h2>

          <div className="mt-2 mb-4 flex justify-center">
            <span className="sweep-text inline-block border border-[#F6B32B]/60 bg-[#1C5135] px-4 py-1 font-[family-name:var(--font-cinzel)] text-[0.72rem] font-bold tracking-[0.18em] text-white uppercase [font-variant-ligatures:none] [font-feature-settings:'liga'_0,'dlig'_0,'kern'_0]">
              Stay Tuned
            </span>
          </div>

          <div className="mx-auto mb-4 max-w-xs">
            <BannerWaveDivider variant="gold-accent" />
          </div>

          <p className="finale-closing sweep-text !text-white/90">
            The full IEEE Week 2026 event schedule and club collaborations are
            being unveiled soon. Stay tuned for announcements and registration
            updates.
          </p>

          <div className="finale-actions">
            <button
              type="button"
              onClick={onReturnToGate}
              className="btn-ghost min-h-[44px] border-[#F6B32B]/70 text-white hover:border-[#F6B32B] hover:text-[#F6B32B]"
            >
              Return to Gate
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
