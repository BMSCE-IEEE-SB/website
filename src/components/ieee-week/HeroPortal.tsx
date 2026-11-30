'use client';

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { IEEE_WEEK_META, type IeeeWeekSceneState } from '@/data/ieee-week';

export interface HeroPortalHandle {
  syncFrame: (timeSec: number) => void;
}

export interface HeroPortalProps {
  sceneStateRef: React.MutableRefObject<IeeeWeekSceneState>;
  reducedMotion: boolean;
  onEnterClick?: () => void;
  onExploreEventsClick?: () => void;
}

interface DustParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  if (edge0 < edge1) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  const t = clamp((edge0 - x) / (edge0 - edge1), 0, 1);
  return t * t * (3 - 2 * t);
}

export const HeroPortal = forwardRef<HeroPortalHandle, HeroPortalProps>(
  function HeroPortal(
    { sceneStateRef, reducedMotion, onEnterClick, onExploreEventsClick },
    ref
  ) {
    const portalRef = useRef<HTMLDivElement | null>(null);
    const heroSectionRef = useRef<HTMLElement | null>(null);
    const backdropRef = useRef<HTMLDivElement | null>(null);
    const dustCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const frameRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const scrollCueWrapRef = useRef<HTMLDivElement | null>(null);
    const scrollCueRef = useRef<HTMLButtonElement | null>(null);

    const reducedMotionRef = useRef<boolean>(reducedMotion);
    const syncFnRef = useRef<((timeSec: number) => void) | null>(null);

    useEffect(() => {
      reducedMotionRef.current = reducedMotion;
    }, [reducedMotion]);

    useImperativeHandle(
      ref,
      () => ({
        syncFrame: (timeSec: number) => {
          syncFnRef.current?.(timeSec);
        },
      }),
      []
    );

    const titleWords = useMemo(() => {
      let charIndex = 0;
      return IEEE_WEEK_META.title.split(' ').map((word) => ({
        word,
        chars: Array.from(word).map((ch) => {
          const delay = (0.22 + charIndex * 0.09).toFixed(3);
          charIndex += 1;
          return { ch, delay: `${delay}s` };
        }),
      }));
    }, []);

    useEffect(() => {
      const dustCanvas = dustCanvasRef.current;
      const dustCtx = dustCanvas ? dustCanvas.getContext('2d') : null;
      const particles: DustParticle[] = [];
      const PARTICLE_COUNT = 14;

      let width = 0;
      let height = 0;
      let lastTimeSec = 0;
      let hasSeededParticles = false;

      const resizeDustCanvas = (): void => {
        if (!dustCanvas) return;
        width = dustCanvas.width = Math.max(
          1,
          dustCanvas.clientWidth || window.innerWidth
        );
        height = dustCanvas.height = Math.max(
          1,
          dustCanvas.clientHeight || window.innerHeight
        );

        if (!hasSeededParticles) {
          hasSeededParticles = true;
          for (let i = 0; i < PARTICLE_COUNT; i++) {
            particles.push({
              x: Math.random() * width,
              y: Math.random() * height,
              r: 0.9 + Math.random() * 2.1,
              vx: (Math.random() - 0.5) * 0.14,
              vy: -0.09 - Math.random() * 0.18,
              phase: Math.random() * Math.PI * 2,
              alpha: 0.18 + Math.random() * 0.42,
            });
          }
        }
      };

      resizeDustCanvas();
      window.addEventListener('resize', resizeDustCanvas, { passive: true });

      let resizeObserver: ResizeObserver | null = null;
      if (dustCanvas && typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resizeDustCanvas);
        resizeObserver.observe(dustCanvas);
      }

      const drawDustFrame = (timeSec: number, backdropOpacity: number): void => {
        if (!dustCanvas || !dustCtx || backdropOpacity <= 0.01) return;

        const dtScale =
          lastTimeSec === 0
            ? 1
            : clamp((timeSec - lastTimeSec) * 60, 0, 3);
        lastTimeSec = timeSec;

        dustCtx.clearRect(0, 0, width, height);

        const isReduced = reducedMotionRef.current;
        for (const pt of particles) {
          if (!isReduced) {
            pt.x +=
              (pt.vx + Math.sin(timeSec * 0.6 + pt.phase) * 0.12) * dtScale;
            pt.y += pt.vy * dtScale;

            if (pt.y < -10) {
              pt.y = height + 10;
              pt.x = Math.random() * width;
            }
            if (pt.x < -10) pt.x = width + 10;
            if (pt.x > width + 10) pt.x = -10;
          }

          const twinkle = isReduced
            ? 0.85
            : 0.65 + 0.35 * Math.sin(timeSec * 1.1 + pt.phase);
          dustCtx.beginPath();
          dustCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          dustCtx.fillStyle = `rgba(246, 179, 43, ${(pt.alpha * twinkle).toFixed(3)})`;
          dustCtx.shadowColor = 'rgba(246, 179, 43, 0.75)';
          dustCtx.shadowBlur = 6;
          dustCtx.fill();
        }
      };

      const syncFrame = (timeSec: number): void => {
        const portal = portalRef.current;
        const backdrop = backdropRef.current;
        const dust = dustCanvasRef.current;
        const frame = frameRef.current;
        const content = contentRef.current;
        const scrollCueWrap = scrollCueWrapRef.current;
        const scrollCue = scrollCueRef.current;

        if (!portal) return;

        const tPortal = clamp(sceneStateRef.current.portalProgress, 0, 1);

        if (tPortal >= 0.99) {
          portal.style.visibility = 'hidden';
          portal.style.pointerEvents = 'none';
          return;
        }

        portal.style.visibility = 'visible';
        portal.style.pointerEvents = 'auto';

        const isReduced = reducedMotionRef.current;

        const frameScale = isReduced ? 1 : 1 + 1.65 * tPortal * tPortal;
        const frameOpacity =
          tPortal < 0.65 ? 1 : 1 - smoothstep(0.65, 1.0, tPortal);
        if (frame) {
          frame.style.transform = `scale(${frameScale.toFixed(4)})`;
          frame.style.opacity = frameOpacity.toFixed(4);
        }

        const contentScale = isReduced ? 1 : 1 + 0.42 * tPortal;
        const contentY = isReduced ? 0 : -26 * tPortal;
        const contentOpacity = 1 - smoothstep(0.02, 0.42, tPortal);

        if (content) {
          content.style.transform = `scale(${contentScale.toFixed(4)}) translateY(${contentY.toFixed(2)}px)`;
          content.style.opacity = contentOpacity.toFixed(4);
        }

        const cueOpacity = 1 - smoothstep(0.0, 0.16, tPortal);
        const cueVisible = cueOpacity > 0.02;
        if (scrollCueWrap) {
          scrollCueWrap.style.opacity = cueOpacity.toFixed(4);
          scrollCueWrap.style.visibility = cueVisible ? 'visible' : 'hidden';
          scrollCueWrap.style.pointerEvents = cueVisible ? 'auto' : 'none';
        }
        if (scrollCue) {
          scrollCue.style.pointerEvents = tPortal < 0.02 ? 'auto' : 'none';
        }

        const backdropOpacity = 1 - smoothstep(0.08, 0.7, tPortal);
        if (backdrop) {
          backdrop.style.opacity = backdropOpacity.toFixed(4);
        }
        if (dust) {
          dust.style.opacity = backdropOpacity.toFixed(4);
        }

        drawDustFrame(timeSec, backdropOpacity);
      };

      syncFnRef.current = syncFrame;
      syncFrame(0);

      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          heroSectionRef.current?.classList.add('visible');
        });
      });

      return () => {
        syncFnRef.current = null;
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        window.removeEventListener('resize', resizeDustCanvas);
        resizeObserver?.disconnect();
      };
    }, [sceneStateRef]);

    return (
      <div id="hero-portal" ref={portalRef}>
        <div
          className="hero-backdrop"
          id="hero-backdrop"
          ref={backdropRef}
          aria-hidden="true"
        />
        <canvas
          id="gold-dust-canvas"
          ref={dustCanvasRef}
          aria-hidden="true"
        />

        <section className="hero" id="hero" ref={heroSectionRef}>
          <div className="hero-frame" id="hero-frame" ref={frameRef}>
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
                x="10"
                y="10"
                width="calc(100% - 20px)"
                height="calc(100% - 20px)"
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
              {/* Top-Left */}
              <path d="M 16 68 Q 16 16 68 16" className="corner-ornament" />
              <path
                d="M 24 52 L 24 24 L 52 24"
                className="corner-ornament--inner"
              />
              <circle cx="32" cy="32" r="2.2" className="corner-dot" />
              {/* Top-Right */}
              <path d="M 932 16 Q 984 16 984 68" className="corner-ornament" />
              <path
                d="M 948 24 L 976 24 L 976 52"
                className="corner-ornament--inner"
              />
              <circle cx="968" cy="32" r="2.2" className="corner-dot" />
              {/* Bottom-Left */}
              <path d="M 16 932 Q 16 984 68 984" className="corner-ornament" />
              <path
                d="M 24 948 L 24 976 L 52 976"
                className="corner-ornament--inner"
              />
              <circle cx="32" cy="968" r="2.2" className="corner-dot" />
              {/* Bottom-Right */}
              <path
                d="M 932 984 Q 984 984 984 932"
                className="corner-ornament"
              />
              <path
                d="M 948 976 L 976 976 L 976 948"
                className="corner-ornament--inner"
              />
              <circle cx="968" cy="968" r="2.2" className="corner-dot" />
            </svg>
          </div>

          <div className="hero-content" id="hero-content" ref={contentRef}>
            <p className="hero-kicker sweep-text">{IEEE_WEEK_META.kicker}</p>

            <h1
              className="hero-title"
              id="hero-title"
              aria-label={IEEE_WEEK_META.title}
            >
              {titleWords.map((wordObj, wIdx) => (
                <React.Fragment key={`${wordObj.word}-${wIdx}`}>
                  <span className="word" aria-hidden="true">
                    {wordObj.chars.map((charObj, cIdx) => (
                      <span
                        key={`${wIdx}-${cIdx}`}
                        className="char"
                        style={{ animationDelay: charObj.delay }}
                      >
                        {charObj.ch}
                      </span>
                    ))}
                  </span>
                  {wIdx < titleWords.length - 1 ? ' ' : null}
                </React.Fragment>
              ))}
            </h1>

            <div className="hero-theme-wrap">
              <p className="hero-theme ink-bleed" id="hero-theme">
                {IEEE_WEEK_META.theme}
              </p>
            </div>

            <svg
              className="hero-divider"
              id="hero-divider"
              viewBox="0 0 300 24"
              aria-hidden="true"
            >
              <path
                d="M 10 12 Q 80 3 150 12 T 290 12"
                className="brush-main"
              />
              <path
                d="M 45 16 Q 150 9 255 16"
                className="brush-wisp"
              />
              <polygon
                points="150,7 155,12 150,17 145,12"
                className="brush-center"
              />
            </svg>

            <p className="hero-dates sweep-text" id="hero-dates">
              {IEEE_WEEK_META.dates}
            </p>

            <div className="hero-hashtag-row">
              <span className="hero-hashtag sweep-text" id="hero-hashtag">
                {IEEE_WEEK_META.hashtag}
              </span>
            </div>

            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={onExploreEventsClick ?? onEnterClick}
                className="btn-imperial min-h-[38px] !px-4 !py-2 !text-[0.7rem] !tracking-[0.14em]"
              >
                Explore Clubs &amp; Events
              </button>
            </div>

            <div className="scroll-cue-wrap" ref={scrollCueWrapRef}>
              <button
                type="button"
                className="scroll-cue sweep-text"
                id="scroll-cue"
                ref={scrollCueRef}
                onClick={onEnterClick}
              >
                Scroll to enter the chronicle
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }
);

HeroPortal.displayName = 'HeroPortal';
