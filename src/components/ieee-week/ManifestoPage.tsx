'use client';

import type { ReactNode } from 'react';
import { IEEE_WEEK_MANIFESTO } from '@/data/ieee-week';
import { BannerWaveDivider } from './BannerMotifs';

export interface ManifestoPageProps {
  isActive: boolean;
  onNextPage: () => void;
}

function formatManifestoParagraph(text: string): ReactNode {
  const highlights = [
    {
      phrase: 'The Green Paradigm',
      className: 'font-semibold italic text-[#1C5135]',
    },
    {
      phrase: 'BMSCE IEEE Student Branch',
      className: 'font-bold text-[#905101]',
    },
  ] as const;

  const pattern = new RegExp(
    `(${highlights.map((h) => h.phrase).join('|')})`,
    'g'
  );
  const parts = text.split(pattern);

  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    const match = highlights.find((h) => h.phrase === part);
    if (!match) return part;
    return (
      <span key={`${part}-${idx}`} className={match.className}>
        {part}
      </span>
    );
  });
}

export default function ManifestoPage({ isActive, onNextPage }: ManifestoPageProps) {
  return (
    <div className={`page-stage-inner ${isActive ? 'visible' : ''}`}>
      <div className={`pavilion-manifesto ${isActive ? 'visible' : ''}`}>
        <div className="manifesto-heading-wrap">
          <span className="section-eyebrow sweep-text !text-[#F6B32B]">
            {IEEE_WEEK_MANIFESTO.eyebrow}
          </span>
          <div className="section-heading-row">
            <h2 className="section-heading sweep-text !text-[#F9EED3]">
              {IEEE_WEEK_MANIFESTO.title}
            </h2>
          </div>
          <div className="mx-auto mt-2 max-w-xs">
            <BannerWaveDivider variant="gold-accent" />
          </div>
        </div>

        {/* Warm Scroll-Parchment Editorial Surface breaking up dark crimson backgrounds */}
        <article className="relative border-2 border-[#F6B32B] bg-[#F9EED3] p-6 text-[#540228] shadow-[0_24px_60px_rgba(0,0,0,0.48)] outline outline-1 outline-[#905101]/50 -outline-offset-8 sm:p-10">
          <div className="mx-auto max-w-[660px] space-y-4 text-left sm:text-center">
            {IEEE_WEEK_MANIFESTO.paragraphs.map((paragraph, index) => (
              <p
                key={paragraph}
                className={`about-line-${index + 1} sweep-text font-[family-name:var(--font-garamond)] text-[1.06rem] leading-[1.68] text-[#3a1224] sm:text-[1.16rem]`}
              >
                {formatManifestoParagraph(paragraph)}
              </p>
            ))}

            <div className="pt-2">
              <BannerWaveDivider variant="light-section" />
            </div>

            <div
              className="flex flex-wrap items-center justify-center gap-2.5 pt-2"
              aria-label="Paradigm pillars"
            >
              {IEEE_WEEK_MANIFESTO.pillars.map((pillar) => (
                <span
                  key={pillar}
                  className="sweep-text border border-[#1C5135]/40 bg-[#1C5135] px-3.5 py-1.5 font-[family-name:var(--font-cinzel)] text-[0.7rem] font-bold tracking-[0.14em] text-[#F9EED3] uppercase"
                >
                  {pillar}
                </span>
              ))}
            </div>
          </div>
        </article>

        <div className="mt-5 flex justify-center sm:mt-6">
          <button
            type="button"
            onClick={onNextPage}
            className="btn-imperial min-h-[44px] gap-2.5 text-xs tracking-[0.18em]"
          >
            <span>Explore Clubs & Events</span>
            <span aria-hidden="true">&rarr;</span>
          </button>
        </div>
      </div>
    </div>
  );
}
