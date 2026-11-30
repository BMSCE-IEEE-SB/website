'use client';

import React from 'react';
import { IEEE_WEEK_CHAPTERS, type IeeeWeekChapter } from '@/data/ieee-week';

export interface ChapterNavProps {
  activePage: number;
  progress: number;
  onSelectPage: (index: IeeeWeekChapter['index']) => void;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

export function ChapterNav({
  activePage,
  progress,
  onSelectPage,
}: ChapterNavProps) {
  const clampedProgress = clamp(progress, 0, 1);

  return (
    <nav
      id="chapter-nav"
      aria-label="Chronicle chapters"
      style={
        {
          '--chapter-progress': `${(clampedProgress * 100).toFixed(2)}%`,
        } as React.CSSProperties
      }
    >
      <div className="chapter-rail" aria-hidden="true">
        <div className="chapter-rail-fill" id="chapter-rail-fill" />
      </div>

      {IEEE_WEEK_CHAPTERS.map((chapter) => {
        const isActive = activePage === chapter.index;
        return (
          <button
            key={chapter.id}
            type="button"
            className={`chapter-btn${isActive ? ' active' : ''}`}
            aria-current={isActive ? 'step' : undefined}
            aria-label={`Jump to ${chapter.shortLabel} (${chapter.label})`}
            onClick={() => onSelectPage(chapter.index)}
          >
            <span className="chapter-label">{chapter.shortLabel}</span>
            <span className="chapter-mobile-label">{chapter.label}</span>
            <span className="chapter-dot" aria-hidden="true" />
          </button>
        );
      })}
    </nav>
  );
}
