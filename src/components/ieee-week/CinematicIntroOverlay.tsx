'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface CinematicIntroOverlayProps {
  reducedMotion: boolean;
  onComplete: () => void;
}

const KEYBOARD_ROWS: readonly (readonly string[])[] = [
  ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', 'BACK'],
  ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'],
  ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', 'ENT'],
  ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'SHIFT'],
  ['CTRL', 'FN', 'ALT', 'SPACE', 'ALT', 'CTRL', '◀', '▲', '▶'],
];

const HOME_ROW_INDEX = 2;

const HOME_ROW_LOCK: readonly { col: number; char: string }[] = [
  { col: 1, char: 'I' },
  { col: 2, char: 'E' },
  { col: 3, char: 'E' },
  { col: 4, char: 'E' },
  { col: 6, char: 'W' },
  { col: 7, char: 'E' },
  { col: 8, char: 'E' },
  { col: 9, char: 'K' },
];

const VENT_INDICES = Array.from({ length: 28 }, (_, i) => i);

const TOTAL_KEY_COUNT = KEYBOARD_ROWS.reduce(
  (sum, row) => sum + row.length,
  0
);

function getKeyFlex(label: string): number | undefined {
  if (label === 'SPACE') return 4.5;
  if (label === 'SHIFT' || label === 'BACK' || label === 'ENT') return 1.8;
  if (label === 'CAPS' || label === 'TAB') return 1.4;
  return undefined;
}

export function CinematicIntroOverlay({
  reducedMotion,
  onComplete,
}: CinematicIntroOverlayProps) {
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('BOOTING IEEE WEEK 2026...');
  const [shimmerIndices, setShimmerIndices] = useState<Set<number>>(
    () => new Set()
  );
  const [lockedCols, setLockedCols] = useState<Record<number, string>>({});
  const [pulseCol, setPulseCol] = useState<number | null>(null);
  const [zoomingOut, setZoomingOut] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [bloomOpacity, setBloomOpacity] = useState(0);

  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  const skipBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const finishIntro = useCallback(
    (immediate = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearAllTimers();

      if (immediate) {
        onCompleteRef.current();
        return;
      }

      setZoomingOut(true);
      setBloomOpacity(0.92);

      timersRef.current.push(
        window.setTimeout(() => {
          setFadingOut(true);
          setBloomOpacity(0);
        }, 280)
      );

      timersRef.current.push(
        window.setTimeout(() => {
          onCompleteRef.current();
        }, 1080)
      );
    },
    [clearAllTimers]
  );

  // Immediately skip when prefers-reduced-motion is active
  useEffect(() => {
    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced) {
      timersRef.current.push(
        window.setTimeout(() => {
          finishIntro(true);
        }, 0)
      );
      return () => {
        clearAllTimers();
      };
    }

    skipBtnRef.current?.focus();

    const startTime = performance.now();
    const duration = 5050;

    const updateProgress = (now: number) => {
      if (finishedRef.current) return;
      const p = Math.min(1, Math.max(0, (now - startTime) / duration));
      setProgress(Math.round(p * 100));
      if (p < 1) {
        rafRef.current = window.requestAnimationFrame(updateProgress);
      } else {
        setStatusText('READY · LAUNCHING EXPERIENCE');
      }
    };

    rafRef.current = window.requestAnimationFrame(updateProgress);

    // Shimmer phase (~1.9s warm mechanical backlight sweep)
    for (let step = 0; step < 16; step++) {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          const next = new Set<number>();
          for (let j = 0; j < 8; j++) {
            next.add(Math.floor(Math.random() * TOTAL_KEY_COUNT));
          }
          setShimmerIndices(next);
        }, step * 115)
      );
    }

    timersRef.current.push(
      window.setTimeout(() => {
        if (finishedRef.current) return;
        setShimmerIndices(new Set());
      }, 1920)
    );

    // Lock onto I E E E   W E E K deliberately key by key
    HOME_ROW_LOCK.forEach((item, i) => {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          setLockedCols((prev) => ({ ...prev, [item.col]: item.char }));
          setPulseCol(item.col);
          timersRef.current.push(
            window.setTimeout(() => {
              setPulseCol((curr) => (curr === item.col ? null : curr));
            }, 190)
          );
        }, 2050 + i * 295)
      );
    });

    timersRef.current.push(
      window.setTimeout(() => {
        finishIntro(false);
      }, 5500)
    );

    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers, finishIntro, reducedMotion]);

  // Allow Enter or Escape to skip the intro at any time
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        finishIntro(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finishIntro]);

  if (reducedMotion) return null;

  let runningKeyIndex = 0;

  return (
    <>
      <div
        className={`intro-overlay${zoomingOut ? ' zoom-out' : ''}`}
        style={{ opacity: fadingOut ? 0 : 1 }}
        role="dialog"
        aria-modal="true"
        aria-label="Loading BMSCE IEEE Week 2026"
      >
        <button
          ref={skipBtnRef}
          type="button"
          onClick={() => finishIntro(false)}
          className="intro-skip-btn"
        >
          Skip Intro &rarr;
        </button>

        <div className="intro-laptop-wrapper">
          <div className="intro-laptop-chassis">
            <div className="intro-vent-row" aria-hidden="true">
              <div className="flex h-full flex-1 gap-1.5">
                {VENT_INDICES.map((idx) => (
                  <div key={idx} className="intro-vent-slot" />
                ))}
              </div>
              <div className="ml-3 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-amber-400/45 bg-[#0f1116] shadow-inner">
                <div className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_#f4c44e]" />
              </div>
            </div>

            <div className="intro-keyboard-well" aria-hidden="true">
              {KEYBOARD_ROWS.map((row, rIdx) => (
                <div key={rIdx} className="intro-kb-row">
                  {row.map((label, cIdx) => {
                    const globalIdx = runningKeyIndex++;
                    const isHomeRow = rIdx === HOME_ROW_INDEX;
                    const lockedChar = isHomeRow ? lockedCols[cIdx] : undefined;
                    const isLocked = lockedChar !== undefined;
                    const isShimmer = !isLocked && shimmerIndices.has(globalIdx);
                    const isPulse = isHomeRow && pulseCol === cIdx;
                    const flex = getKeyFlex(label);

                    const classNames = ['intro-keycap'];
                    if (isShimmer) classNames.push('shimmer');
                    if (isLocked) classNames.push('locked-word');
                    if (isPulse) classNames.push('pulse-hit');

                    return (
                      <div
                        key={`${rIdx}-${cIdx}`}
                        className={classNames.join(' ')}
                        style={flex ? { flex } : undefined}
                      >
                        {isLocked ? lockedChar : label === 'SPACE' ? '' : label}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="intro-trackpad" aria-hidden="true" />
          </div>

          <div
            className="intro-usb-dongle"
            title="Wireless Receiver"
            aria-hidden="true"
          />
        </div>

        <div className="mt-7 w-[min(80vw,360px)] text-center">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] tracking-[0.18em] text-amber-200/80">
            <span>{statusText}</span>
            <span>{progress}%</span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-label="IEEE Week 2026 intro progress"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-400 shadow-[0_0_12px_#f4c44e]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div
        className="intro-bloom"
        style={{ opacity: bloomOpacity }}
        aria-hidden="true"
      />
    </>
  );
}
