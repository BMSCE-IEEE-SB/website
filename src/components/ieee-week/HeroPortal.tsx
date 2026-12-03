'use client';

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { IEEE_WEEK_META, type IeeeWeekSceneState } from '@/data/ieee-week';
import {
  createWaveEngineState,
  renderInteractiveWaves,
  resizeWaveEngineState,
  type PointerState,
  type WaveEngineState,
} from './heroWaveCanvas';

export interface HeroPortalHandle {
  syncFrame: (timeSec: number) => void;
}

export interface HeroPortalProps {
  sceneStateRef: React.MutableRefObject<IeeeWeekSceneState>;
  reducedMotion: boolean;
  introDone: boolean;
  isActive?: boolean;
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

function CornerStud({ corner }: { corner: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <div className={`hero-frame-stud hero-frame-stud--${corner}`} aria-hidden="true">
      <svg viewBox="0 0 48 48" className="hero-frame-stud-svg" focusable="false">
        <rect
          x="1"
          y="1"
          width="46"
          height="46"
          rx="2"
          fill="#3b1a04"
          stroke="#261002"
          strokeWidth="1.5"
        />
        {/* 4 pyramid/diamond bevel facets */}
        <polygon points="4,4 44,4 31,17 17,17" fill="#fbd86f" />
        <polygon points="4,4 17,17 17,31 4,44" fill="#df9b28" />
        <polygon points="44,4 44,44 31,31 31,17" fill="#a86112" />
        <polygon points="4,44 17,31 31,31 44,44" fill="#6f3906" />
        {/* Crisp facet ridge lines */}
        <path
          d="M4 4 L17 17 M44 4 L31 17 M4 44 L17 31 M44 44 L31 31"
          stroke="#4d2404"
          strokeWidth="1.1"
          fill="none"
        />
        <rect
          x="4"
          y="4"
          width="40"
          height="40"
          fill="none"
          stroke="#ffe99c"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        {/* Central raised square/diamond boss */}
        <rect
          x="16.5"
          y="16.5"
          width="15"
          height="15"
          rx="1.5"
          fill="#c97d18"
          stroke="#3b1a04"
          strokeWidth="1.2"
        />
        <polygon points="18,18 30,18 24,24" fill="#ffe99c" />
        <polygon points="18,18 24,24 18,30" fill="#ebad38" />
        <polygon points="30,18 30,30 24,24" fill="#a65f11" />
        <polygon points="18,30 24,24 30,30" fill="#773f07" />
      </svg>
    </div>
  );
}

function ScrollFinial({
  side,
  position,
}: {
  side: 'left' | 'right';
  position: 'top' | 'bottom';
}) {
  const gradientId = `scroll-gold-${side}-${position}`;
  return (
    <svg
      viewBox="0 0 44 32"
      className={`hero-scroll-finial hero-scroll-finial--${position}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8b4d08" />
          <stop offset="28%" stopColor="#f6b32b" />
          <stop offset="52%" stopColor="#ffe794" />
          <stop offset="78%" stopColor="#d4891c" />
          <stop offset="100%" stopColor="#6c3905" />
        </linearGradient>
      </defs>
      {position === 'top' ? (
        <g stroke="#361804" strokeWidth="1.4" strokeLinejoin="round">
          <ellipse cx="22" cy="8.5" rx="7.5" ry="5.5" fill={`url(#${gradientId})`} />
          <rect x="7" y="13" width="30" height="8" rx="4" fill={`url(#${gradientId})`} />
          <rect x="4" y="20.5" width="36" height="8.5" rx="4" fill={`url(#${gradientId})`} />
          <line x1="9" y1="22.5" x2="35" y2="22.5" stroke="#ffe99c" strokeOpacity="0.45" strokeWidth="0.9" />
          <line x1="6" y1="29" x2="38" y2="29" stroke="#240e02" strokeWidth="1.6" />
        </g>
      ) : (
        <g stroke="#361804" strokeWidth="1.4" strokeLinejoin="round">
          <line x1="6" y1="3" x2="38" y2="3" stroke="#240e02" strokeWidth="1.6" />
          <rect x="4" y="3" width="36" height="8.5" rx="4" fill={`url(#${gradientId})`} />
          <line x1="9" y1="5" x2="35" y2="5" stroke="#ffe99c" strokeOpacity="0.4" strokeWidth="0.9" />
          <rect x="7" y="11" width="30" height="8" rx="4" fill={`url(#${gradientId})`} />
          <ellipse cx="22" cy="23.5" rx="7.5" ry="5.5" fill={`url(#${gradientId})`} />
        </g>
      )}
    </svg>
  );
}

function ScrollRoller({ side }: { side: 'left' | 'right' }) {
  const patternId = `roller-seigaiha-${side}`;
  return (
    <div className={`hero-scroll-roller hero-scroll-roller--${side}`} aria-hidden="true">
      <ScrollFinial side={side} position="top" />
      <div className="hero-scroll-cylinder">
        <svg className="hero-scroll-cylinder-svg" aria-hidden="true" focusable="false">
          <defs>
            <pattern
              id={patternId}
              width="24"
              height="14"
              patternUnits="userSpaceOnUse"
            >
              <g fill="none" stroke="#f4be48" strokeOpacity="0.88" strokeWidth="1.15">
                <path d="M 0 14 A 12 12 0 0 1 24 14" />
                <path d="M 4 14 A 8 8 0 0 1 20 14" />
                <path d="M 8 14 A 4 4 0 0 1 16 14" />
                <path d="M -12 7 A 12 12 0 0 1 12 7" />
                <path d="M -8 7 A 8 8 0 0 1 8 7" />
                <path d="M 12 7 A 12 12 0 0 1 36 7" />
                <path d="M 16 7 A 8 8 0 0 1 32 7" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
      </div>
      <ScrollFinial side={side} position="bottom" />
    </div>
  );
}

function ScrollCornerFretwork({ corner }: { corner: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={`hero-scroll-fret hero-scroll-fret--${corner}`}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M 3 27 L 3 3 L 27 3 M 3 11 L 14 11 L 14 18 L 8 18 L 8 14.5 M 11 3 L 11 22 L 22 22 L 22 14.5 L 18 14.5 L 18 18.5 M 19.5 3 L 19.5 8.5 L 27 8.5"
        fill="none"
        stroke="#7a4208"
        strokeWidth="1.8"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M 5.5 24 L 5.5 5.5 L 24 5.5"
        fill="none"
        stroke="#905101"
        strokeOpacity="0.55"
        strokeWidth="1"
        strokeLinecap="square"
      />
    </svg>
  );
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

interface FloatingCloudPhysics {
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  rot: number;
  glow: number;
  phase: number;
  lastTransform: string;
  lastGlow: string;
}

function HeroLineCloud({
  variant,
  className,
  svgRef,
  glowRef,
}: {
  variant: 'a' | 'b';
  className: string;
  svgRef?: React.Ref<SVGSVGElement>;
  glowRef?: React.Ref<SVGPathElement>;
}) {
  return (
    <svg
      ref={svgRef}
      viewBox="0 0 180 96"
      className={`hero-line-cloud ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {variant === 'a' ? (
        <g
          fill="rgba(246, 179, 43, 0.035)"
          stroke="#f6b32b"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            ref={glowRef}
            d="M 14 66 C 14 55 25 49 36 52 C 39 39 54 32 67 38 C 74 22 98 18 112 31 C 124 27 138 35 139 48 C 151 47 164 54 164 64 C 164 73 153 79 140 77 L 30 77 C 19 77 14 72 14 66 Z"
            fill="none"
            stroke="#f9eed3"
            strokeWidth="7"
            opacity="0"
          />
          <path
            d="M 14 66 C 14 55 25 49 36 52 C 39 39 54 32 67 38 C 74 22 98 18 112 31 C 124 27 138 35 139 48 C 151 47 164 54 164 64 C 164 73 153 79 140 77 L 30 77 C 19 77 14 72 14 66 Z"
            strokeWidth="1.5"
            strokeOpacity="0.62"
          />
          <path
            d="M 42 63 C 42 56 51 53 56 58 C 60 62 56 68 50 67 C 46 66 45 62 49 60"
            fill="none"
            stroke="#d99326"
            strokeWidth="1.2"
            strokeOpacity="0.72"
          />
          <path
            d="M 82 54 C 82 42 98 38 106 47 C 112 54 105 64 96 62 C 89 61 88 54 94 52"
            fill="none"
            stroke="#f6b32b"
            strokeWidth="1.25"
            strokeOpacity="0.68"
          />
          <path
            d="M 124 64 C 129 58 141 59 144 65 C 146 70 139 73 134 70"
            fill="none"
            stroke="#d99326"
            strokeWidth="1.1"
            strokeOpacity="0.62"
          />
        </g>
      ) : (
        <g
          fill="rgba(246, 179, 43, 0.035)"
          stroke="#f6b32b"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            ref={glowRef}
            d="M 16 62 C 18 51 31 47 41 52 C 47 35 68 30 82 40 C 92 26 116 26 127 42 C 140 40 156 48 158 60 C 160 70 148 76 135 74 L 33 74 C 21 74 14 69 16 62 Z"
            fill="none"
            stroke="#f9eed3"
            strokeWidth="7"
            opacity="0"
          />
          <path
            d="M 16 62 C 18 51 31 47 41 52 C 47 35 68 30 82 40 C 92 26 116 26 127 42 C 140 40 156 48 158 60 C 160 70 148 76 135 74 L 33 74 C 21 74 14 69 16 62 Z"
            strokeWidth="1.45"
            strokeOpacity="0.58"
          />
          <path
            d="M 55 58 C 58 49 72 47 77 55 C 81 61 74 67 67 65 C 62 63 62 57 67 56"
            fill="none"
            stroke="#f6b32b"
            strokeWidth="1.2"
            strokeOpacity="0.68"
          />
          <path
            d="M 103 55 C 107 47 121 48 124 56 C 127 63 119 68 113 65 C 109 63 110 58 114 57"
            fill="none"
            stroke="#d99326"
            strokeWidth="1.15"
            strokeOpacity="0.65"
          />
        </g>
      )}
    </svg>
  );
}

export const HeroPortal = forwardRef<HeroPortalHandle, HeroPortalProps>(
  function HeroPortal(
    {
      sceneStateRef,
      reducedMotion,
      introDone,
      isActive = true,
      onEnterClick,
      onExploreEventsClick,
    },
    ref
  ) {
    const portalRef = useRef<HTMLDivElement | null>(null);
    const heroSectionRef = useRef<HTMLElement | null>(null);
    const backdropRef = useRef<HTMLDivElement | null>(null);
    const cloudsLayerRef = useRef<HTMLDivElement | null>(null);
    const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const cloudTlRef = useRef<SVGSVGElement | null>(null);
    const cloudTlGlowRef = useRef<SVGPathElement | null>(null);
    const cloudTrRef = useRef<SVGSVGElement | null>(null);
    const cloudTrGlowRef = useRef<SVGPathElement | null>(null);
    const cloudMlRef = useRef<SVGSVGElement | null>(null);
    const cloudMlGlowRef = useRef<SVGPathElement | null>(null);
    const cloudMrRef = useRef<SVGSVGElement | null>(null);
    const cloudMrGlowRef = useRef<SVGPathElement | null>(null);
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
      const waveCanvas = waveCanvasRef.current;
      const waveCtx = waveCanvas ? waveCanvas.getContext('2d', { alpha: true }) : null;
      const particles: DustParticle[] = [];
      const PARTICLE_COUNT = 14;

      let width = 0;
      let height = 0;
      let lastTimeSec = 0;
      let hasSeededParticles = false;
      let lastWaveTimeSec = 0;
      let hasDrawnStaticWave = false;

      const pointerState: PointerState = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        normX: 0,
        normY: 0,
      };
      let lastPointerTimeMs = 0;

      let waveState: WaveEngineState | null =
        waveCanvas && waveCtx
          ? createWaveEngineState(
              Math.max(1, window.innerWidth),
              Math.max(1, window.innerHeight)
            )
          : null;

      const floatingCloudStates: Record<'tl' | 'tr' | 'ml' | 'mr', FloatingCloudPhysics> = {
        tl: { dx: 0, dy: 0, vx: 0, vy: 0, rot: 0, glow: 0, phase: 0.4, lastTransform: '', lastGlow: '' },
        tr: { dx: 0, dy: 0, vx: 0, vy: 0, rot: 0, glow: 0, phase: 2.3, lastTransform: '', lastGlow: '' },
        ml: { dx: 0, dy: 0, vx: 0, vy: 0, rot: 0, glow: 0, phase: 1.4, lastTransform: '', lastGlow: '' },
        mr: { dx: 0, dy: 0, vx: 0, vy: 0, rot: 0, glow: 0, phase: 3.1, lastTransform: '', lastGlow: '' },
      };

      const resizeCanvases = (): void => {
        const vw = Math.max(1, window.innerWidth);
        const vh = Math.max(1, window.innerHeight);

        if (dustCanvas) {
          width = dustCanvas.width = Math.max(1, dustCanvas.clientWidth || vw);
          height = dustCanvas.height = Math.max(1, dustCanvas.clientHeight || vh);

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
        }

        if (waveCanvas && waveState) {
          waveState = resizeWaveEngineState(waveState, waveCanvas, vw, vh);
          hasDrawnStaticWave = false;
        }
      };

      resizeCanvases();
      window.addEventListener('resize', resizeCanvases, { passive: true });

      const handlePointerMove = (e: PointerEvent): void => {
        if (reducedMotionRef.current) return;
        const now = performance.now();
        const dtMs = lastPointerTimeMs > 0 ? Math.max(4, now - lastPointerTimeMs) : 16;
        const dtSec = dtMs * 0.001;
        const nx = e.clientX;
        const ny = e.clientY;
        if (pointerState.active) {
          pointerState.vx = clamp((nx - pointerState.x) / dtSec, -1400, 1400);
          pointerState.vy = clamp((ny - pointerState.y) / dtSec, -1400, 1400);
        }
        pointerState.x = nx;
        pointerState.y = ny;
        pointerState.normX = (nx / Math.max(1, window.innerWidth) - 0.5) * 2;
        pointerState.normY = (ny / Math.max(1, window.innerHeight) - 0.5) * 2;
        pointerState.active = true;
        lastPointerTimeMs = now;
      };

      const handlePointerLeave = (): void => {
        pointerState.active = false;
        pointerState.vx = 0;
        pointerState.vy = 0;
      };

      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      window.addEventListener('pointerleave', handlePointerLeave, { passive: true });

      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resizeCanvases);
        if (dustCanvas) resizeObserver.observe(dustCanvas);
        if (waveCanvas) resizeObserver.observe(waveCanvas);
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
        const cloudsLayer = cloudsLayerRef.current;
        if (cloudsLayer) {
          const cloudScale = isReduced ? 1 : 1 + 0.14 * tPortal;
          const cloudY = isReduced ? 0 : 18 * tPortal;
          cloudsLayer.style.transform = `scale(${cloudScale.toFixed(4)}) translateY(${cloudY.toFixed(2)}px)`;
        }
        if (dust) {
          dust.style.opacity = backdropOpacity.toFixed(4);
        }

        drawDustFrame(timeSec, backdropOpacity);

        // Update floating line-art clouds + interactive bottom-rack wave canvas
        const dt =
          lastWaveTimeSec === 0
            ? 0.016
            : clamp(timeSec - lastWaveTimeSec, 0.001, 0.05);
        lastWaveTimeSec = timeSec;

        const vw = Math.max(1, window.innerWidth);
        const vh = Math.max(1, window.innerHeight);
        const isMob = vw < 768;
        const cloudSpecs: Array<{
          key: 'tl' | 'tr' | 'ml' | 'mr';
          el: SVGSVGElement | null;
          glowEl: SVGPathElement | null;
          ax: number;
          ay: number;
          dir: number;
        }> = [
          { key: 'tl', el: cloudTlRef.current, glowEl: cloudTlGlowRef.current, ax: vw * 0.14, ay: vh * 0.15, dir: 1 },
          { key: 'tr', el: cloudTrRef.current, glowEl: cloudTrGlowRef.current, ax: vw * 0.86, ay: vh * 0.17, dir: -1 },
          { key: 'ml', el: cloudMlRef.current, glowEl: cloudMlGlowRef.current, ax: vw * 0.1, ay: vh * 0.45, dir: 1 },
          { key: 'mr', el: cloudMrRef.current, glowEl: cloudMrGlowRef.current, ax: vw * 0.9, ay: vh * 0.41, dir: -1 },
        ];

        for (let i = 0; i < cloudSpecs.length; i++) {
          const spec = cloudSpecs[i];
          if (!spec.el) continue;
          const st = floatingCloudStates[spec.key];
          if (isReduced) {
            if (st.lastTransform !== '') {
              spec.el.style.transform = '';
              st.lastTransform = '';
            }
            if (spec.glowEl && st.lastGlow !== '0') {
              spec.glowEl.setAttribute('opacity', '0');
              st.lastGlow = '0';
            }
            continue;
          }

          let tx = pointerState.normX * 16 + Math.sin(timeSec * 0.85 + st.phase) * 7 * spec.dir;
          let ty = pointerState.normY * 11 + Math.cos(timeSec * 0.7 + st.phase) * 5;
          let tGlow = 0;

          if (pointerState.active) {
            const dx = spec.ax + st.dx - pointerState.x;
            const dy = spec.ay + st.dy - pointerState.y;
            const dist = Math.hypot(dx, dy);
            const radius = isMob ? 190 : 290;
            if (dist < radius && dist > 0.1) {
              const f = Math.pow(1 - dist / radius, 1.35);
              tx += (dx / dist) * f * 48 + clamp(pointerState.vx * 0.04, -26, 26) * f;
              ty += (dy / dist) * f * 32 + clamp(pointerState.vy * 0.03, -18, 18) * f;
              tGlow = f;
            }
          }

          st.vx += ((tx - st.dx) * 24 - st.vx * 5.2) * dt;
          st.vy += ((ty - st.dy) * 24 - st.vy * 5.2) * dt;
          st.dx += st.vx * dt;
          st.dy += st.vy * dt;
          st.rot = lerp(st.rot, clamp(st.vx * 0.075, -10, 10), 1 - Math.exp(-8 * dt));
          st.glow = lerp(st.glow, tGlow, 1 - Math.exp(-8 * dt));

          const tr = `translate3d(${st.dx.toFixed(1)}px, ${st.dy.toFixed(1)}px, 0) rotate(${st.rot.toFixed(2)}deg)`;
          if (tr !== st.lastTransform) {
            spec.el.style.transform = tr;
            st.lastTransform = tr;
          }
          if (spec.glowEl) {
            const gOp = st.glow > 0.03 ? (st.glow * 0.55).toFixed(2) : '0';
            if (gOp !== st.lastGlow) {
              spec.glowEl.setAttribute('opacity', gOp);
              st.lastGlow = gOp;
            }
          }
        }

        if (waveCtx && waveState && backdropOpacity > 0.01) {
          if (!isReduced || !hasDrawnStaticWave) {
            renderInteractiveWaves(waveCtx, waveState, timeSec, dt, pointerState, isReduced);
            if (isReduced) {
              hasDrawnStaticWave = true;
            }
          }
        }
      };

      syncFnRef.current = syncFrame;
      syncFrame(0);

      return () => {
        syncFnRef.current = null;
        window.removeEventListener('resize', resizeCanvases);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerleave', handlePointerLeave);
        resizeObserver?.disconnect();
      };
    }, [sceneStateRef]);

    useEffect(() => {
      const heroEl = heroSectionRef.current;
      if (!heroEl) return;

      if (!introDone || !isActive) {
        heroEl.classList.remove('visible');
        return;
      }

      if (reducedMotionRef.current) {
        heroEl.classList.add('visible');
        return;
      }

      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          heroSectionRef.current?.classList.add('visible');
        });
      });

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }, [introDone, isActive]);

    return (
      <div id="hero-portal" ref={portalRef}>
        <div
          className="hero-backdrop"
          id="hero-backdrop"
          ref={backdropRef}
          aria-hidden="true"
        >
          <div className="hero-clouds-layer" ref={cloudsLayerRef}>
            <HeroLineCloud
              variant="a"
              className="hero-line-cloud--tl"
              svgRef={cloudTlRef}
              glowRef={cloudTlGlowRef}
            />
            <HeroLineCloud
              variant="b"
              className="hero-line-cloud--tr"
              svgRef={cloudTrRef}
              glowRef={cloudTrGlowRef}
            />
            <HeroLineCloud
              variant="b"
              className="hero-line-cloud--ml"
              svgRef={cloudMlRef}
              glowRef={cloudMlGlowRef}
            />
            <HeroLineCloud
              variant="a"
              className="hero-line-cloud--mr"
              svgRef={cloudMrRef}
              glowRef={cloudMrGlowRef}
            />
            <div className="hero-bottom-waves">
              <canvas
                ref={waveCanvasRef}
                className="hero-bottom-wave-canvas"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
        <canvas
          id="gold-dust-canvas"
          ref={dustCanvasRef}
          aria-hidden="true"
        />

        <section className="hero" id="hero" ref={heroSectionRef}>
          <div className="hero-frame" id="hero-frame" ref={frameRef} aria-hidden="true">
            <div className="hero-frame-rail hero-frame-rail--top" />
            <div className="hero-frame-rail hero-frame-rail--bottom" />
            <div className="hero-frame-rail hero-frame-rail--left" />
            <div className="hero-frame-rail hero-frame-rail--right" />
            <svg
              className="hero-frame-inner-svg"
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <rect
                x="0.5"
                y="0.5"
                width="999"
                height="999"
                rx="2"
                pathLength="1000"
                vectorEffect="non-scaling-stroke"
                className="border-rect--inner"
              />
            </svg>
            <CornerStud corner="tl" />
            <CornerStud corner="tr" />
            <CornerStud corner="bl" />
            <CornerStud corner="br" />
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
              <div className="hero-scroll-banner">
                <ScrollRoller side="left" />
                <div className="hero-scroll-parchment">
                  <svg
                    className="hero-scroll-parchment-svg"
                    viewBox="0 0 560 120"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <defs>
                      <linearGradient
                        id="hero-scroll-parchment-grad"
                        x1="0%"
                        y1="0%"
                        x2="0%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor="#fdf6e3" />
                        <stop offset="50%" stopColor="#f9eed3" />
                        <stop offset="100%" stopColor="#f3e4bf" />
                      </linearGradient>
                      <linearGradient
                        id="hero-scroll-edge-shade"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="0%"
                      >
                        <stop offset="0%" stopColor="#4f2604" stopOpacity="0.38" />
                        <stop offset="3.5%" stopColor="#7a4208" stopOpacity="0.16" />
                        <stop offset="10%" stopColor="#7a4208" stopOpacity="0" />
                        <stop offset="90%" stopColor="#7a4208" stopOpacity="0" />
                        <stop offset="96.5%" stopColor="#7a4208" stopOpacity="0.16" />
                        <stop offset="100%" stopColor="#4f2604" stopOpacity="0.38" />
                      </linearGradient>
                      <radialGradient
                        id="hero-scroll-paper-grain"
                        cx="50%"
                        cy="50%"
                        r="60%"
                      >
                        <stop offset="0%" stopColor="#f9eed3" stopOpacity="0.32" />
                        <stop offset="68%" stopColor="#f3e2bb" stopOpacity="0.06" />
                        <stop offset="100%" stopColor="#c48a34" stopOpacity="0.16" />
                      </radialGradient>
                    </defs>
                    {/* Straight horizontal parchment silhouette tucked behind rollers */}
                    <path
                      d="M -4 10 L 564 10 L 564 110 L -4 110 Z"
                      fill="url(#hero-scroll-parchment-grad)"
                      stroke="#d99326"
                      strokeWidth="5.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M -4 10 L 564 10 L 564 110 L -4 110 Z"
                      fill="url(#hero-scroll-paper-grain)"
                    />
                    <path
                      d="M -4 10 L 564 10 L 564 110 L -4 110 Z"
                      fill="url(#hero-scroll-edge-shade)"
                      stroke="#3b1a04"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    {/* Crisp straight horizontal inner double golden-brown trim */}
                    <path
                      d="M -2 16 L 562 16"
                      fill="none"
                      stroke="#905101"
                      strokeWidth="1.35"
                      strokeOpacity="0.92"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d="M -2 19.5 L 562 19.5"
                      fill="none"
                      stroke="#7a4208"
                      strokeWidth="0.95"
                      strokeOpacity="0.72"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d="M -2 104 L 562 104"
                      fill="none"
                      stroke="#905101"
                      strokeWidth="1.35"
                      strokeOpacity="0.92"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d="M -2 100.5 L 562 100.5"
                      fill="none"
                      stroke="#7a4208"
                      strokeWidth="0.95"
                      strokeOpacity="0.72"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  <ScrollCornerFretwork corner="tl" />
                  <ScrollCornerFretwork corner="tr" />
                  <ScrollCornerFretwork corner="bl" />
                  <ScrollCornerFretwork corner="br" />
                  <div className="hero-scroll-sheen" aria-hidden="true" />
                  <p className="hero-theme ink-bleed" id="hero-theme">
                    {IEEE_WEEK_META.theme}
                  </p>
                </div>
                <ScrollRoller side="right" />
              </div>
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

            <div className="mt-3 flex justify-center">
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
