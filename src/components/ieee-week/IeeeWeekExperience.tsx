'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import FlexCarousel from '@/components/reactbits/FlexCarousel';
import CinematicIntro from './CinematicIntro';
import GradientWavesCanvas from './GradientWavesCanvas';
import RegistrationDrawer from './RegistrationDrawer';
import { buildPosterItems, IEEE_EVENTS_13, type IeeeWeekPosterItem } from './events';
import './ieee-week.css';

const clamp = (val: number, min: number, max: number) => Math.min(Math.max(val, min), max);

export default function IeeeWeekExperience() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const [inIntro, setInIntro] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [carouselMounted, setCarouselMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IeeeWeekPosterItem | null>(null);

  const posterItems = useMemo(() => buildPosterItems(IEEE_EVENTS_13), []);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const track = trackRef.current;
      if (!track) return;
      const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
      const y = Math.max(
        window.scrollY || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0,
      );
      const p = clamp(y / maxScroll, 0, 1);
      scrollProgressRef.current = p;
      setScrollProgress(p);
      if (p >= 0.35) {
        setCarouselMounted(true);
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };

    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const scrollToCarousel = () => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    window.scrollTo({ top: maxScroll, behavior: 'smooth' });
  };

  const scrollToWordmark = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const layerOpacity = clamp((scrollProgress - 0.28) / 0.55, 0, 1);
  const heroBottomOpacity = clamp(1 - scrollProgress * 2.2, 0, 1);
  const carouselInteractive = scrollProgress > 0.55;

  return (
    <div className="ieee-week-shell">
      <CinematicIntro
        active={inIntro}
        onEnterV6={() => {
          window.scrollTo({ top: 0, behavior: 'instant' });
          setInIntro(false);
        }}
        onOpenRegister={() => {
          setSelectedItem(null);
          setDrawerOpen(true);
        }}
      />

      <GradientWavesCanvas scrollProgressRef={scrollProgressRef} />

      {/* Ornate Editorial Frame */}
      <div className="ieee-hero-frame" aria-hidden="true">
        <div className="ieee-hero-frame--inner" />
        <svg className="ieee-corner-ornament ieee-corner-tl" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="24" r="1.5" fill="currentColor" />
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-tr" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="24" r="1.5" fill="currentColor" />
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-bl" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="24" r="1.5" fill="currentColor" />
        </svg>
        <svg className="ieee-corner-ornament ieee-corner-br" viewBox="0 0 48 48" fill="none">
          <path d="M2 46V12C2 6.477 6.477 2 12 2H46" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 10L16 16L10 22L4 16L10 10Z" fill="currentColor" />
          <circle cx="24" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="24" r="1.5" fill="currentColor" />
        </svg>
      </div>

      {/* Subtle Floating SVG Filigree */}
      <div className="ieee-filigree-layer" aria-hidden="true">
        <svg className="ieee-filigree-accent ieee-filigree-left" viewBox="0 0 220 90" fill="none">
          <path
            d="M10 62C36 62 44 34 72 34C96 34 102 54 128 54C154 54 164 26 196 26"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M26 74C52 74 62 50 88 50C112 50 120 68 148 68C172 68 186 44 210 44"
            stroke="currentColor"
            strokeWidth="0.8"
            strokeDasharray="3 5"
            strokeLinecap="round"
          />
          <path d="M72 22L76 26L72 30L68 26L72 22Z" fill="currentColor" />
        </svg>
        <svg className="ieee-filigree-accent ieee-filigree-right" viewBox="0 0 220 90" fill="none">
          <path
            d="M210 28C184 28 176 56 148 56C124 56 118 36 92 36C66 36 56 64 24 64"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M194 16C168 16 158 40 132 40C108 40 100 22 72 22C48 22 34 46 10 46"
            stroke="currentColor"
            strokeWidth="0.8"
            strokeDasharray="3 5"
            strokeLinecap="round"
          />
          <path d="M148 60L152 64L148 68L144 64L148 60Z" fill="currentColor" />
        </svg>
      </div>

      {/* Top Navigation & Quick Register */}
      <div className="ieee-top-actions">
        <Link href="/" className="ieee-top-pill">
          &larr; BMSCE IEEE
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="ieee-top-pill"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'instant' });
              setInIntro(true);
            }}
          >
            &#8635; INTRO
          </button>
          <button
            type="button"
            className="ieee-top-pill"
            onClick={() => {
              setSelectedItem(null);
              setDrawerOpen(true);
            }}
          >
            #BMSCESBIEEEWEEK
          </button>
        </div>
      </div>

      {/* Scroll-Morph Track + Viewport-Fixed Stage */}
      <div ref={trackRef} id="morph-scroll-track" className="ieee-morph-track">
        <div className="ieee-morph-stage">
          <div
            className="ieee-hero-bottom"
            style={{
              opacity: heroBottomOpacity,
              pointerEvents: scrollProgress > 0.35 ? 'none' : 'auto',
            }}
          >
            <button
              type="button"
              className="ieee-bottom-scroll"
              onClick={scrollToCarousel}
              aria-label="Scroll to 13 IEEE Week events"
            >
              (SCROLL)
            </button>
            <p className="ieee-indicator">/2026</p>
          </div>

          <section
            className="ieee-carousel-layer"
            aria-label="IEEE Week 2026 Event Showcase"
            aria-hidden={!carouselInteractive}
            style={{
              opacity: layerOpacity,
              pointerEvents: carouselInteractive ? 'auto' : 'none',
            }}
          >
            <div className="ieee-carousel-stage">
              <div className="ieee-carousel-mount">
                {carouselMounted && (
                  <FlexCarousel
                    items={posterItems}
                    preset="liquid"
                    intro="rise"
                    cardHeight={0.54}
                    gap={16}
                    squeeze={0.2}
                    focusOnClick={false}
                    captions
                    fit="natural"
                    radius={0}
                    lensWidth={0.74}
                    lensHeight={1.18}
                    tilt={62}
                    roundness={1}
                    bend={0.34}
                    reach={0.38}
                    curl="twist"
                    dispersion={0.96}
                    liquid={0}
                    followCursor={false}
                    autoplay={false}
                    interval={4}
                    captureWheel={scrollProgress >= 0.85}
                    onSelect={(_idx, item) => {
                      setSelectedItem(item as IeeeWeekPosterItem);
                      setDrawerOpen(true);
                    }}
                  />
                )}
              </div>
            </div>

            <div className="ieee-controls-bar">
              <button
                type="button"
                className="ieee-wordmark-link"
                onClick={scrollToWordmark}
                aria-label="Scroll back to IEEE Week 2026 wordmark"
              >
                &uarr; Back to Hero
              </button>
              <span className="ieee-dot-sep" aria-hidden="true">
                &middot;
              </span>
              <span className="ieee-hint">Click centered poster to register</span>
            </div>
          </section>
        </div>
      </div>

      <RegistrationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        events={posterItems}
        selectedItem={selectedItem}
      />
    </div>
  );
}
