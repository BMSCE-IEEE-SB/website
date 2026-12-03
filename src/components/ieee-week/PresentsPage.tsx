'use client';

import { useEffect, useRef } from 'react';
import {
  createWaveEngineState,
  renderInteractiveWaves,
  resizeWaveEngineState,
  type PointerState,
  type WaveEngineState,
} from './heroWaveCanvas';

export interface PresentsPageProps {
  isActive: boolean;
  introDone: boolean;
  reducedMotion: boolean;
  onNextPage: () => void;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

export default function PresentsPage({
  isActive,
  introDone,
  reducedMotion,
  onNextPage,
}: PresentsPageProps) {
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cloudLeftRef = useRef<HTMLButtonElement | null>(null);
  const cloudRightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = waveCanvasRef.current;
    const ctx = canvas ? canvas.getContext('2d', { alpha: true }) : null;
    if (!canvas || !ctx) return;

    let waveState: WaveEngineState = createWaveEngineState(
      Math.max(1, window.innerWidth),
      Math.max(1, window.innerHeight)
    );
    waveState = resizeWaveEngineState(
      waveState,
      canvas,
      Math.max(1, window.innerWidth),
      Math.max(1, window.innerHeight)
    );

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
    let rafId = 0;
    let lastTimeMs = performance.now();

    const handleResize = () => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      waveState = resizeWaveEngineState(waveState, canvas, vw, vh);
      if (reducedMotion) {
        renderInteractiveWaves(ctx, waveState, 0, 0.016, pointerState, true);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType === 'touch') return;
      const now = performance.now();
      const dtMs = Math.max(8, now - lastPointerTimeMs);
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);

      if (lastPointerTimeMs > 0) {
        pointerState.vx = clamp(
          ((e.clientX - pointerState.x) / dtMs) * 1000,
          -1800,
          1800
        );
        pointerState.vy = clamp(
          ((e.clientY - pointerState.y) / dtMs) * 1000,
          -1800,
          1800
        );
      }

      pointerState.x = e.clientX;
      pointerState.y = e.clientY;
      pointerState.normX = (e.clientX / vw) * 2 - 1;
      pointerState.normY = (e.clientY / vh) * 2 - 1;
      pointerState.active = true;
      lastPointerTimeMs = now;
    };

    const handlePointerLeave = () => {
      pointerState.active = false;
      pointerState.vx = 0;
      pointerState.vy = 0;
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    if (reducedMotion) {
      renderInteractiveWaves(ctx, waveState, 0, 0.016, pointerState, true);
    } else if (isActive) {
      const tick = (now: number) => {
        const dt = clamp((now - lastTimeMs) * 0.001, 0.001, 0.05);
        lastTimeMs = now;
        const timeSec = now * 0.001;

        renderInteractiveWaves(
          ctx,
          waveState,
          timeSec,
          dt,
          pointerState,
          false
        );

        const lx =
          pointerState.normX * 10 + Math.sin(timeSec * 0.8 + 0.4) * 6;
        const ly =
          pointerState.normY * 7 + Math.cos(timeSec * 0.65 + 0.4) * 4;
        if (cloudLeftRef.current) {
          cloudLeftRef.current.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
        }

        const rx =
          pointerState.normX * -10 + Math.sin(timeSec * 0.75 + 2.3) * -6;
        const ry =
          pointerState.normY * 7 + Math.cos(timeSec * 0.6 + 2.3) * 4;
        if (cloudRightRef.current) {
          cloudRightRef.current.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
        }

        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [isActive, reducedMotion]);

  const handleToggleHoliday = () => {
    window.dispatchEvent(new CustomEvent('ieee-week-holiday-toggle'));
  };

  return (
    <div
      className={`presents-stage relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-4 pt-12 pb-20 sm:pt-16 sm:pb-28${introDone && isActive ? ' is-revealed' : ''}`}
    >
      {/* Subtle Crimson Radial Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(244, 196, 78, 0.14) 0%, rgba(74, 11, 33, 0.16) 52%, rgba(28, 4, 13, 0.36) 100%)',
        }}
      />

      {/* Top-Left Stylized Gold Cloud (Easter Egg Trigger) */}
      <button
        ref={cloudLeftRef}
        type="button"
        onClick={handleToggleHoliday}
        aria-label="Toggle festive holiday overlay"
        className="presents-cloud-btn presents-cloud--tl group absolute top-[12%] left-[5%] z-20 w-24 cursor-pointer border-0 bg-transparent p-0 will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4c44e] sm:w-44"
      >
        <svg
          className="h-auto w-full opacity-85 transition-opacity duration-300 group-hover:opacity-100"
          viewBox="0 0 200 90"
          fill="none"
          aria-hidden="true"
        >
          <path
            className="presents-cloud-glow transition-opacity duration-300"
            d="M22 65 C10 65 8 48 22 45 C24 30 45 22 60 32 C68 14 102 12 114 28 C128 20 154 28 156 45 C172 45 178 65 160 68 C135 72 45 72 22 65 Z"
            stroke="#ffe28a"
            strokeWidth="9"
            strokeLinejoin="round"
            opacity="0"
          />
          <path
            d="M22 65 C10 65 8 48 22 45 C24 30 45 22 60 32 C68 14 102 12 114 28 C128 20 154 28 156 45 C172 45 178 65 160 68 C135 72 45 72 22 65 Z"
            stroke="#f4c44e"
            strokeWidth="2.4"
            fill="rgba(244,196,78,0.1)"
          />
          <path
            d="M40 55 C52 46 72 48 82 56 M102 48 C114 38 134 40 144 50"
            stroke="#ffe28a"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Top-Right Stylized Gold Cloud */}
      <div
        ref={cloudRightRef}
        aria-hidden="true"
        className="presents-cloud--tr pointer-events-none absolute top-[14%] right-[5%] z-10 w-24 will-change-transform sm:w-44"
      >
        <svg
          className="h-auto w-full opacity-80"
          viewBox="0 0 200 90"
          fill="none"
        >
          <path
            d="M178 65 C190 65 192 48 178 45 C176 30 155 22 140 32 C132 14 98 12 86 28 C72 20 46 28 44 45 C28 45 22 65 40 68 C65 72 155 72 178 65 Z"
            stroke="#f4c44e"
            strokeWidth="2.4"
            fill="rgba(244,196,78,0.1)"
          />
          <path
            d="M160 55 C148 46 128 48 118 56 M98 48 C86 38 66 40 56 50"
            stroke="#ffe28a"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Center Royal Typography */}
      <div className="presents-content relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center justify-center text-center will-change-transform">
        <h1 className="font-cinzel flex flex-col items-center justify-center gap-1 pl-[0.13em] text-[28px] font-extrabold leading-[1.16] tracking-[0.13em] sm:gap-2 sm:pl-[0.15em] sm:text-5xl sm:tracking-[0.15em] md:text-[62px]">
          <span className="presents-gold-text inline-block">BMSCE IEEE</span>
          <span className="presents-gold-text inline-block">
            STUDENT BRANCH
          </span>
        </h1>

        <div className="mt-4 flex items-center justify-center gap-3 sm:mt-6 sm:gap-5">
          <span className="h-[1px] w-8 bg-gradient-to-r from-transparent to-[#f4c44e]/80 sm:w-16" />
          <span className="font-cinzel pl-[0.38em] text-xs font-bold uppercase tracking-[0.38em] text-[#ffe28a]/90 sm:text-base md:text-lg">
            PRESENTS
          </span>
          <span className="h-[1px] w-8 bg-gradient-to-l from-transparent to-[#f4c44e]/80 sm:w-16" />
        </div>
      </div>

      {/* Bottom Layered Emerald & Gold Cloud Waves */}
      <div className="hero-bottom-waves pointer-events-none" aria-hidden="true">
        <canvas ref={waveCanvasRef} className="hero-wave-canvas" />
      </div>

      {/* Bottom Scroll Prompt */}
      <div className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 sm:bottom-5">
        <button
          type="button"
          onClick={onNextPage}
          aria-label="Scroll or click to enter IEEE Week 2026"
          className="presents-scroll-cue inline-block cursor-pointer whitespace-nowrap rounded-full border border-amber-400/30 bg-[#1c1917]/82 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-200 shadow-lg backdrop-blur-sm transition-colors hover:border-amber-300/60 hover:bg-[#1c1917] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:px-4 sm:text-[11px] sm:tracking-[0.24em]"
        >
          <span className="sm:hidden">Swipe / Scroll ↓</span>
          <span className="hidden sm:inline">
            Scroll / Drag / Arrow Keys ↓
          </span>
        </button>
      </div>
    </div>
  );
}
