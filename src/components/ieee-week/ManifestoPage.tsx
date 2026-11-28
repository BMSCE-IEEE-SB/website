'use client';

import type { ReactNode } from 'react';
import { IEEE_WEEK_MANIFESTO } from '@/data/ieee-week';

export interface ManifestoPageProps {
  isActive: boolean;
  onNextPage: () => void;
}

function formatManifestoParagraph(text: string): ReactNode {
  const greenPhrase = 'The Green Paradigm';
  const branchPhrase = 'BMSCE IEEE Student Branch';

  if (text.includes(greenPhrase) && text.includes(branchPhrase)) {
    const [beforeGreen, afterGreen] = text.split(greenPhrase);
    const [between, afterBranch] = afterGreen.split(branchPhrase);
    return (
      <>
        {beforeGreen}
        <span className="about-green">{greenPhrase}</span>
        {between}
        <span className="about-highlight">{branchPhrase}</span>
        {afterBranch}
      </>
    );
  }

  return text;
}

export default function ManifestoPage({ isActive, onNextPage }: ManifestoPageProps) {
  return (
    <div className={`page-stage-inner ${isActive ? 'visible' : ''}`}>
      <div className={`pavilion-manifesto ${isActive ? 'visible' : ''}`}>
        <div className="manifesto-heading-wrap">
          <span className="section-eyebrow sweep-text">{IEEE_WEEK_MANIFESTO.eyebrow}</span>
          <div className="section-heading-row">
            <h2 className="section-heading sweep-text">{IEEE_WEEK_MANIFESTO.title}</h2>
            <div className="hanko-seal section-hanko" aria-hidden="true">
              <span>BMSCE</span>
              <span className="hanko-sub">IEEE</span>
            </div>
          </div>
          <svg className="brush-divider" viewBox="0 0 320 24" aria-hidden="true">
            <path d="M 12 12 Q 88 4 160 12 T 308 12" className="brush-main" />
            <path d="M 52 17 Q 160 10 268 17" className="brush-wisp" />
            <polygon points="160,7 165,12 160,17 155,12" className="brush-center" />
          </svg>
        </div>

        <article className="about-card">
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

          <div className="about-body">
            {IEEE_WEEK_MANIFESTO.paragraphs.map((paragraph, index) => (
              <p
                key={paragraph}
                className={`about-line about-line-${index + 1} sweep-text`}
              >
                {formatManifestoParagraph(paragraph)}
              </p>
            ))}

            <div className="manifesto-pillars sm:px-10" aria-label="Paradigm pillars">
              {IEEE_WEEK_MANIFESTO.pillars.map((pillar) => (
                <span key={pillar} className="manifesto-pillar sweep-text">
                  {pillar}
                </span>
              ))}
            </div>
          </div>

          <div className="hanko-seal about-hanko hidden sm:inline-flex" aria-hidden="true">
            <span>DEC</span>
            <span className="hanko-sub">10–14</span>
          </div>
        </article>

        <div className="mt-5 flex justify-center sm:mt-6">
          <button
            type="button"
            onClick={onNextPage}
            className="btn-ghost sweep-text gap-2.5 text-xs tracking-[0.18em]"
          >
            <span>Explore the Chronicle</span>
            <span aria-hidden="true">&rarr;</span>
          </button>
        </div>
      </div>
    </div>
  );
}
