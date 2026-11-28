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
  function HeroPortal({ sceneStateRef, reducedMotion, onEnterClick }, ref) {
    const portalRef = useRef<HTMLDivElement | null>(null);
    const heroSectionRef = useRef<HTMLElement | null>(null);
    const backdropRef = useRef<HTMLDivElement | null>(null);
    const dustCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const frameRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const scrollCueWrapRef = useRef<HTMLDivElement | null>(null);
    const scrollCueRef = useRef<HTMLButtonElement | null>(null);
    const curtainLeftRef = useRef<HTMLDivElement | null>(null);
    const curtainCenterRef = useRef<HTMLDivElement | null>(null);
    const curtainRightRef = useRef<HTMLDivElement | null>(null);
    const hankoSplatRef = useRef<HTMLSpanElement | null>(null);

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
          const delay = (0.18 + charIndex * 0.075).toFixed(3);
          charIndex += 1;
          return { ch, delay: `${delay}s` };
        }),
      }));
    }, []);

    useEffect(() => {
      const dustCanvas = dustCanvasRef.current;
      const dustCtx = dustCanvas ? dustCanvas.getContext('2d') : null;
      const particles: DustParticle[] = [];
      const PARTICLE_COUNT = 42;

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
              vx: (Math.random() - 0.5) * 0.22,
              vy: -0.15 - Math.random() * 0.32,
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
            : 0.65 + 0.35 * Math.sin(timeSec * 1.8 + pt.phase);
          dustCtx.beginPath();
          dustCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          dustCtx.fillStyle = `rgba(229, 193, 88, ${(pt.alpha * twinkle).toFixed(3)})`;
          dustCtx.shadowColor = 'rgba(201, 162, 39, 0.75)';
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
        const curtainLeft = curtainLeftRef.current;
        const curtainCenter = curtainCenterRef.current;
        const curtainRight = curtainRightRef.current;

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
          scrollCueWrap.style.transform = `translateX(-50%) scale(${contentScale.toFixed(4)}) translateY(${(contentY * 1.4).toFixed(2)}px)`;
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

        const cloudOpacity = 1 - smoothstep(0.65, 1.0, tPortal);
        const cloudScale = isReduced ? 1 : 1 + tPortal * 0.25;
        const curtainShiftX = isReduced ? 0 : 34 * tPortal;
        const curtainShiftY = isReduced ? 0 : -1.5 * tPortal;

        if (curtainLeft) {
          curtainLeft.style.transform = `translate(${(-curtainShiftX).toFixed(3)}vw, ${curtainShiftY.toFixed(3)}vh) scale(${cloudScale.toFixed(4)})`;
          curtainLeft.style.opacity = cloudOpacity.toFixed(4);
        }
        if (curtainRight) {
          curtainRight.style.transform = `translate(${curtainShiftX.toFixed(3)}vw, ${curtainShiftY.toFixed(3)}vh) scale(${cloudScale.toFixed(4)})`;
          curtainRight.style.opacity = cloudOpacity.toFixed(4);
        }
        if (curtainCenter) {
          curtainCenter.style.transform = `translate(0px, ${curtainShiftY.toFixed(3)}vh) scale(${cloudScale.toFixed(4)})`;
          curtainCenter.style.opacity = cloudOpacity.toFixed(4);
        }

        drawDustFrame(timeSec, backdropOpacity);
      };

      syncFnRef.current = syncFrame;
      syncFrame(0);

      // Trigger Hero calligraphy entrance & Hanko seal gold splatter
      const timeouts: number[] = [];
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          heroSectionRef.current?.classList.add('visible');

          const splatContainer = hankoSplatRef.current;
          if (splatContainer && !reducedMotionRef.current) {
            const triggerId = window.setTimeout(() => {
              if (reducedMotionRef.current) return;
              const count = 22;
              const spreadX = 140;
              const spreadY = 110;
              for (let i = 0; i < count; i++) {
                const particle = document.createElement('span');
                particle.className = 'splat';
                const angle = Math.random() * Math.PI * 2;
                const distRatio = 0.35 + Math.random() * 0.65;
                const dx = Math.cos(angle) * (spreadX * 0.5) * distRatio;
                const dy = Math.sin(angle) * (spreadY * 0.5) * distRatio;
                const rot = Math.random() * 360;
                const size = (2 + Math.random() * 6).toFixed(1);
                const dur = (0.72 + Math.random() * 0.48).toFixed(2);
                particle.style.cssText = `--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;--rot:${rot.toFixed(0)}deg;--sz:${size}px;--dur:${dur}s;`;
                splatContainer.appendChild(particle);

                const cleanupId = window.setTimeout(() => {
                  particle.remove();
                }, 1250);
                timeouts.push(cleanupId);
              }
            }, 2100);
            timeouts.push(triggerId);
          }
        });
      });

      return () => {
        syncFnRef.current = null;
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        for (const id of timeouts) {
          window.clearTimeout(id);
        }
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
              <div
                className="hanko-seal hero-hanko splat-anchor"
                aria-label={`${IEEE_WEEK_META.hankoTop} ${IEEE_WEEK_META.hankoSub} Seal`}
              >
                <span>{IEEE_WEEK_META.hankoTop}</span>
                <span className="hanko-sub">{IEEE_WEEK_META.hankoSub}</span>
                <span
                  ref={hankoSplatRef}
                  className="splat-layer"
                  aria-hidden="true"
                />
              </div>
            </div>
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

          <div className="cloud-bank" aria-hidden="true">
            <div
              className="cloud-curtain-left"
              id="cloud-curtain-left"
              ref={curtainLeftRef}
            >
              <div className="cloud-blob cloud-1" />
              <div className="cloud-blob cloud-2" />
            </div>
            <div
              className="cloud-curtain-center"
              id="cloud-curtain-center"
              ref={curtainCenterRef}
            >
              <div className="cloud-blob cloud-3" />
            </div>
            <div
              className="cloud-curtain-right"
              id="cloud-curtain-right"
              ref={curtainRightRef}
            >
              <div className="cloud-blob cloud-4" />
              <div className="cloud-blob cloud-5" />
            </div>
          </div>
        </section>
      </div>
    );
  }
);

HeroPortal.displayName = 'HeroPortal';
