'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import gsap from 'gsap';
import './ieee-week.css';
import { ChapterNav } from './ChapterNav';
import { ChronicleMenu } from './ChronicleMenu';
import EventsShowcasePage from './EventsShowcasePage';
import { HeroPortal, type HeroPortalHandle } from './HeroPortal';
import InvocationPage from './InvocationPage';
import ManifestoPage from './ManifestoPage';
import {
  SeigaihaWebGLCanvas,
  type SeigaihaWebGLHandle,
} from './SeigaihaWebGLCanvas';
import type {
  IeeeWeekChapter,
  IeeeWeekEventRegistration,
  IeeeWeekSceneState,
} from '@/data/ieee-week';

type PageIndex = IeeeWeekChapter['index'];

const PAGE_PROGRESS_MAP: Record<PageIndex, number> = {
  0: 0,
  1: 0.25,
  2: 0.5,
  3: 0.75,
  4: 1,
};

const clampPageIndex = (value: number): PageIndex => {
  if (value <= 0) return 0;
  if (value === 1) return 1;
  if (value === 2) return 2;
  if (value === 3) return 3;
  return 4;
};

const REG_STORAGE_KEY = 'ieee_week_2026_event_regs_v2';
const REG_EVENT_NAME = 'ieee-week-reg-update';
const EMPTY_EVENT_IDS: readonly string[] = [];

let cachedRawReg: string | null = null;
let cachedRegIds: readonly string[] = EMPTY_EVENT_IDS;

function getRegisteredEventIdsSnapshot(): readonly string[] {
  if (typeof window === 'undefined') return EMPTY_EVENT_IDS;
  try {
    const raw = window.localStorage.getItem(REG_STORAGE_KEY);
    if (raw === cachedRawReg) return cachedRegIds;
    cachedRawReg = raw;
    if (!raw) {
      cachedRegIds = EMPTY_EVENT_IDS;
      return cachedRegIds;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedRegIds = Array.isArray(parsed)
      ? parsed.map((r) => (r as IeeeWeekEventRegistration).eventId)
      : EMPTY_EVENT_IDS;
    return cachedRegIds;
  } catch {
    cachedRegIds = EMPTY_EVENT_IDS;
    return EMPTY_EVENT_IDS;
  }
}

function getServerRegisteredEventIdsSnapshot(): readonly string[] {
  return EMPTY_EVENT_IDS;
}

function subscribeRegisteredEventIds(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onStoreChange();
  window.addEventListener('storage', handler);
  window.addEventListener(REG_EVENT_NAME, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(REG_EVENT_NAME, handler);
  };
}

export default function IeeeWeekExperience() {
  const [activePage, setActivePage] = useState<PageIndex>(0);
  const [navProgress, setNavProgress] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [webglLost, setWebglLost] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  const registeredEventIds = useSyncExternalStore(
    subscribeRegisteredEventIds,
    getRegisteredEventIdsSnapshot,
    getServerRegisteredEventIdsSnapshot
  );

  const sceneStateRef = useRef<IeeeWeekSceneState>({
    portalProgress: 0,
    pageProgress: 0,
    mouseX: 0,
    mouseY: 0,
  });
  const targetMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const webglRef = useRef<SeigaihaWebGLHandle>(null);
  const heroPortalRef = useRef<HeroPortalHandle>(null);
  const manifestoRef = useRef<HTMLElement>(null);
  const ieeeSbRef = useRef<HTMLElement>(null);
  const collaborationsRef = useRef<HTMLElement>(null);
  const invocationRef = useRef<HTMLElement>(null);

  const activePageRef = useRef<PageIndex>(0);
  const modalOpenRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);
  const isTransitioningRef = useRef<boolean>(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const lockTimerRef = useRef<number | null>(null);
  const wheelAccumRef = useRef<number>(0);
  const wheelResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      reducedMotionRef.current = mq.matches;
      setReducedMotion(mq.matches);
      if (mq.matches) {
        targetMouseRef.current = { x: 0, y: 0 };
        sceneStateRef.current.mouseX = 0;
        sceneStateRef.current.mouseY = 0;
      }
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const openMenu = useCallback(() => {
    modalOpenRef.current = true;
    setMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    modalOpenRef.current = false;
    setMenuOpen(false);
  }, []);

  const getStageElement = useCallback((page: PageIndex): HTMLElement | null => {
    if (page === 1) return manifestoRef.current;
    if (page === 2) return ieeeSbRef.current;
    if (page === 3) return collaborationsRef.current;
    if (page === 4) return invocationRef.current;
    return null;
  }, []);

  // Ensure stages start hidden on mount
  useEffect(() => {
    const stages = [
      manifestoRef.current,
      ieeeSbRef.current,
      collaborationsRef.current,
      invocationRef.current,
    ];
    for (const stage of stages) {
      if (stage) {
        gsap.set(stage, { autoAlpha: 0, y: 24, scale: 0.96 });
      }
    }
  }, []);

  const goToPage = useCallback(
    (target: PageIndex) => {
      if (modalOpenRef.current) return;
      if (isTransitioningRef.current) return;

      const fromPage = activePageRef.current;
      if (target === fromPage) return;

      timelineRef.current?.kill();
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }

      isTransitioningRef.current = true;
      activePageRef.current = target;
      setActivePage(target);
      setNavProgress(PAGE_PROGRESS_MAP[target]);

      const isReduced = reducedMotionRef.current;
      const isPortalTransition = fromPage === 0 || target === 0;
      const sceneDuration = isReduced ? 0.15 : isPortalTransition ? 1.45 : 1.2;
      const lockMs = isReduced ? 150 : isPortalTransition ? 1350 : 1120;

      const targetPortal = target === 0 ? 0 : 1;
      const targetProgress = PAGE_PROGRESS_MAP[target];
      const outgoingEl = getStageElement(fromPage);
      const incomingEl = getStageElement(target);
      const direction = target > fromPage ? 1 : -1;

      const tl = gsap.timeline({
        onComplete: () => {
          if (lockTimerRef.current !== null) {
            window.clearTimeout(lockTimerRef.current);
            lockTimerRef.current = null;
          }
          if (incomingEl) {
            gsap.set(incomingEl, { clearProps: 'filter' });
          }
          if (outgoingEl) {
            gsap.set(outgoingEl, { clearProps: 'filter' });
          }
          isTransitioningRef.current = false;
        },
      });
      timelineRef.current = tl;

      tl.to(
        sceneStateRef.current,
        {
          portalProgress: targetPortal,
          pageProgress: targetProgress,
          duration: sceneDuration,
          ease: isReduced ? 'none' : 'sine.inOut',
        },
        0
      );

      if (outgoingEl) {
        tl.to(
          outgoingEl,
          {
            autoAlpha: 0,
            y: isReduced ? 0 : -48 * direction,
            scale: isReduced ? 1 : 0.95,
            filter: isReduced ? 'none' : 'blur(6px)',
            duration: isReduced ? 0.1 : 0.68,
            ease: 'sine.inOut',
          },
          0
        );
      }

      if (incomingEl) {
        const enterDelay = isReduced
          ? 0.04
          : fromPage === 0
            ? 0.42
            : 0.24;
        tl.fromTo(
          incomingEl,
          {
            autoAlpha: 0,
            y: isReduced ? 0 : 52 * direction,
            scale: isReduced ? 1 : 0.95,
            filter: isReduced ? 'none' : 'blur(6px)',
          },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            filter: isReduced ? 'none' : 'blur(0px)',
            duration: isReduced ? 0.12 : 1.05,
            ease: 'power2.out',
          },
          enterDelay
        );
      }

      lockTimerRef.current = window.setTimeout(() => {
        isTransitioningRef.current = false;
        lockTimerRef.current = null;
      }, lockMs);
    },
    [getStageElement]
  );

  // Unified GSAP ticker loop driving both HeroPortal & SeigaihaWebGLCanvas
  useEffect(() => {
    let lastPortalProgress = sceneStateRef.current.portalProgress;

    const onTick = (timeSec: number) => {
      const state = sceneStateRef.current;
      if (reducedMotionRef.current) {
        state.mouseX = 0;
        state.mouseY = 0;
      } else {
        state.mouseX += (targetMouseRef.current.x - state.mouseX) * 0.045;
        state.mouseY += (targetMouseRef.current.y - state.mouseY) * 0.045;
      }

      if (state.portalProgress < 0.995 || lastPortalProgress < 0.995) {
        heroPortalRef.current?.syncFrame(timeSec);
      }
      lastPortalProgress = state.portalProgress;

      webglRef.current?.renderFrame(timeSec);
    };

    gsap.ticker.add(onTick);
    return () => {
      gsap.ticker.remove(onTick);
      timelineRef.current?.kill();
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }
    };
  }, []);

  // Mouse parallax, wheel, touch swipe, and keyboard page navigation
  useEffect(() => {
    const canInnerStageScroll = (dir: 1 | -1): boolean => {
      const stage = getStageElement(activePageRef.current);
      if (!stage) return false;
      const overflowY = stage.scrollHeight - stage.clientHeight;
      if (overflowY <= 6) return false;
      if (dir > 0) {
        return stage.scrollTop + stage.clientHeight < stage.scrollHeight - 4;
      }
      return stage.scrollTop > 4;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reducedMotionRef.current) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      targetMouseRef.current.x = nx;
      targetMouseRef.current.y = ny;
    };

    const handleWheel = (e: WheelEvent) => {
      if (modalOpenRef.current) return;
      if (Math.abs(e.deltaY) < 2) return;

      const targetEl = e.target instanceof Element ? e.target : null;
      if (targetEl?.closest('[data-inner-scroll="true"]')) return;

      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
      if (canInnerStageScroll(dir)) return;

      if (isTransitioningRef.current) {
        wheelAccumRef.current = 0;
        return;
      }

      wheelAccumRef.current += e.deltaY;
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelAccumRef.current = 0;
        wheelResetTimerRef.current = null;
      }, 180);

      if (Math.abs(wheelAccumRef.current) >= 48) {
        const stepDir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        const nextPage = clampPageIndex(activePageRef.current + stepDir);
        if (nextPage !== activePageRef.current) {
          goToPage(nextPage);
        }
      }
    };

    let touchStartY = 0;
    let touchStartX = 0;
    let touchInsideHorizontalRail = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      const targetEl = e.target instanceof Element ? e.target : null;
      touchInsideHorizontalRail = Boolean(
        targetEl?.closest('[data-horizontal-scroll="true"]')
      );
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (modalOpenRef.current || isTransitioningRef.current) return;
      if (e.changedTouches.length !== 1) return;

      const touchEndY = e.changedTouches[0].clientY;
      const touchEndX = e.changedTouches[0].clientX;
      const dy = touchStartY - touchEndY;
      const dx = touchStartX - touchEndX;

      if (touchInsideHorizontalRail && Math.abs(dx) > 12) return;
      if (Math.abs(dx) > Math.abs(dy) * 0.9) return;
      if (Math.abs(dy) < 36) return;

      const dir: 1 | -1 = dy > 0 ? 1 : -1;
      if (canInnerStageScroll(dir)) return;

      const nextPage = clampPageIndex(activePageRef.current + dir);
      if (nextPage !== activePageRef.current) {
        goToPage(nextPage);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (modalOpenRef.current || e.defaultPrevented) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        const nextPage = clampPageIndex(activePageRef.current + 1);
        if (nextPage !== activePageRef.current) {
          goToPage(nextPage);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        const prevPage = clampPageIndex(activePageRef.current - 1);
        if (prevPage !== activePageRef.current) {
          goToPage(prevPage);
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = null;
      }
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [getStageElement, goToPage]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#540228] bg-gradient-to-b from-[#540228] to-[#470222] text-[#F9EED3]">
      {webglLost && (
        <div
          className="hero-backdrop fixed inset-0 z-0"
          aria-hidden="true"
        />
      )}

      {/* Layer 1: Three.js WebGL Seigaiha Atmosphere */}
      <SeigaihaWebGLCanvas
        ref={webglRef}
        sceneStateRef={sceneStateRef}
        reducedMotion={reducedMotion}
        onContextLostChange={setWebglLost}
      />

      {/* Layer 2: Calm Full-Screen Editorial Stages */}
      <section
        ref={manifestoRef}
        aria-label="I · The Manifesto"
        aria-hidden={activePage !== 1}
        className={`page-stage ${activePage === 1 ? 'is-active visible' : ''}`}
      >
        <ManifestoPage
          isActive={activePage === 1}
          onNextPage={() => goToPage(2)}
        />
      </section>

      <section
        ref={ieeeSbRef}
        aria-label="II · IEEE Student Branch Events"
        aria-hidden={activePage !== 2}
        className={`page-stage ${activePage === 2 ? 'is-active visible' : ''}`}
      >
        <EventsShowcasePage
          mode="ieee-sb"
          isActive={activePage === 2}
          registeredEventIds={registeredEventIds}
          onExploreCollaborations={() => goToPage(3)}
        />
      </section>

      <section
        ref={collaborationsRef}
        aria-label="III · Society & Club Collaborations"
        aria-hidden={activePage !== 3}
        className={`page-stage ${activePage === 3 ? 'is-active visible' : ''}`}
      >
        <EventsShowcasePage
          mode="collaborations"
          isActive={activePage === 3}
          registeredEventIds={registeredEventIds}
        />
      </section>

      <section
        ref={invocationRef}
        aria-label="IV · Invocation"
        aria-hidden={activePage !== 4}
        className={`page-stage ${activePage === 4 ? 'is-active visible' : ''}`}
      >
        <InvocationPage
          isActive={activePage === 4}
          registeredCount={registeredEventIds.length}
          onBrowseEvents={() => goToPage(2)}
          onReturnToGate={() => goToPage(0)}
        />
      </section>

      {/* Layer 3: Opening Hero Portal (Page 0) */}
      <HeroPortal
        ref={heroPortalRef}
        sceneStateRef={sceneStateRef}
        reducedMotion={reducedMotion}
        onEnterClick={() => goToPage(1)}
        onExploreEventsClick={() => goToPage(2)}
      />

      {/* Layer 4: Responsive Chapter Navigation & 3-Bar Chronicle Menu */}
      <ChapterNav
        activePage={activePage}
        progress={navProgress}
        onSelectPage={goToPage}
      />

      <ChronicleMenu
        activePage={activePage}
        isOpen={menuOpen}
        onOpen={openMenu}
        onClose={closeMenu}
        onSelectPage={goToPage}
      />
    </div>
  );
}
