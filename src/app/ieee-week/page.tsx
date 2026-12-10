"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Script from "next/script";
import FlexCarousel from "../../components/ieee-week/FlexCarousel";
import Dither from "../../components/Dither";
import RegistrationDrawer, {
  type PaymentConfig,
  type RegisterableEvent,
} from "../../components/ieee-week/RegistrationDrawer";
import ScheduleView, { type EventsStatus } from "../../components/ieee-week/ScheduleView";
import type { WeekEvent } from "../../components/ieee-week/scheduleUtils";
import { externalRegistrationUrl, openExternalRegistration } from "../../components/ieee-week/externalRegistration";
import { haptic, posterTransition } from "../../components/ieee-week/motion";
import "../../components/ieee-week/motion.css";
import "../../components/ieee-week/ieee-week-mobile.css";
import { V6_BODY_HTML } from "./v6Markup";

/** The on-screen poster <img> for an event (deck card or schedule thumb), if any is visible. */
function findPoster(id: unknown): HTMLElement | null {
  if (id === undefined || id === null) return null;
  const els = document.querySelectorAll<HTMLElement>(`[data-iw-poster="${CSS.escape(String(id))}"]`);
  for (const el of Array.from(els)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth) {
      return el;
    }
  }
  return null;
}

const DitherCanvas = Dither as unknown as React.ComponentType<Record<string, unknown>>;
const FlexCarouselView = FlexCarousel as unknown as React.ComponentType<Record<string, unknown>>;

export default function HomePage() {
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);
  const [bgMountNode, setBgMountNode] = useState<HTMLElement | null>(null);
  const [v3Active, setV3Active] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [regOpen, setRegOpen] = useState(false);
  const [events, setEvents] = useState<WeekEvent[]>([]);
  const [status, setStatus] = useState<EventsStatus>("loading");
  const [fetchTick, setFetchTick] = useState(0);
  const [scheduleNode, setScheduleNode] = useState<HTMLElement | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | undefined>(undefined);
  const [selectedEvent, setSelectedEvent] = useState<RegisterableEvent | null>(null);
  const lastCardRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/events/week", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("bad status"))))
      .then((data) => {
        if (cancelled) return;
        if (!Array.isArray(data?.events)) throw new Error("bad payload");
        setEvents(data.events);
        if (data?.paymentConfig) setPaymentConfig(data.paymentConfig);
        setStatus("ok");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [fetchTick]);

  const retryEvents = useCallback(() => {
    setStatus("loading");
    setFetchTick((n) => n + 1);
  }, []);

  const openRegister = useCallback((ev: WeekEvent) => {
    if (ev.registration_status && ev.registration_status !== "open") return;
    haptic(10);
    const external = externalRegistrationUrl(ev);
    if (external) {
      openExternalRegistration(external);
      return;
    }
    posterTransition(
      findPoster(ev.id),
      () => {
        setSelectedEvent(ev);
        setRegOpen(true);
      },
      "open"
    );
  }, []);

  const closeDrawer = useCallback(() => {
    posterTransition(findPoster(selectedEvent?.id), () => setRegOpen(false), "close");
  }, [selectedEvent]);

  const carouselItems = useMemo(
    () =>
      events
        .filter((ev) => Boolean(ev.image?.trim()))
        .map((ev) => ({
          src: ev.image!.trim(),
          alt: ev.title,
          title: ev.title,
          event: ev,
        })),
    [events]
  );

  useEffect(() => {
    const bgEl = document.querySelector<HTMLElement>(
      "#v3-experience .gradient-waves-wrapper"
    );
    if (bgEl) {
      bgEl.innerHTML = "";
      // eslint-disable-next-line react-hooks/set-state-in-effect -- DOM nodes from the injected markup only exist after mount
      setBgMountNode(bgEl);
    }

    const syncV3 = () => {
      setV3Active(document.body.classList.contains("v3-active"));
    };
    syncV3();
    const observer = new MutationObserver(syncV3);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });

    setScheduleNode(document.getElementById("ieee-schedule-mount"));

    const el = document.getElementById("v6-morph-flex-carousel");
    if (el) {
      el.innerHTML = "";
      el.style.width = "100%";
      el.style.height = "clamp(340px, 64vh, 640px)";
      el.style.margin = "0";
      el.style.position = "relative";
      setMountNode(el);
    }

    const track = document.getElementById("morph-scroll-track");
    const stickyStage = document.getElementById("morph-sticky-stage");
    const aboutLayer = document.getElementById("morph-about-layer");
    const eventsSection = document.getElementById("events-showcase-section");
    const heroSection = document.getElementById("hero");
    const canvasWrapper = document.querySelector<HTMLElement>(
      "#v3-experience .canvas-wrapper"
    );
    const heroScrollCue = document.getElementById("hero-scroll-cue");
    const aboutToEventsBtn = document.getElementById("about-to-events-btn");
    const toWordmarkBtn = document.getElementById("morph-to-wordmark-btn");

    if (aboutLayer) {
      aboutLayer.style.transition = "none";
      aboutLayer.style.willChange = "opacity, transform";
    }
    if (heroSection) {
      heroSection.style.transition = "none";
      heroSection.style.willChange = "opacity, transform";
    }
    if (canvasWrapper) {
      canvasWrapper.style.transition = "none";
      canvasWrapper.style.willChange = "opacity, transform";
    }

    const smoothstep = (edge0: number, edge1: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    let targetProgress = 0;
    let smoothProgress = 0;
    let rafId = 0;
    let lastInteractive: boolean | null = null;
    let lastTime = performance.now();

    const applyProgress = (p: number) => {
      // The wordmark leaves completely before the theme text starts to appear. Overlapping them put two
      // half-faded layers of text on top of each other mid-scroll.
      const heroOut = smoothstep(0.02, 0.34, p);
      const heroOpacity = 1 - heroOut;
      const heroScale = 1 - heroOut * 0.04;
      const heroY = -heroOut * 24;

      // About settles by 0.74 and then holds still before the events section arrives
      const aboutIn = smoothstep(0.36, 0.74, p);
      const aboutY = (1 - aboutIn) * 28;
      const interactive = aboutIn > 0.5;

      if (aboutLayer) {
        aboutLayer.style.opacity = aboutIn.toFixed(4);
        aboutLayer.style.transform = `translate3d(0, ${aboutY.toFixed(2)}px, 0)`;
        if (interactive !== lastInteractive) {
          aboutLayer.style.pointerEvents = interactive ? "auto" : "none";
          aboutLayer.setAttribute("aria-hidden", interactive ? "false" : "true");
          lastInteractive = interactive;
        }
      }

      if (heroSection) {
        heroSection.style.opacity = heroOpacity.toFixed(4);
        heroSection.style.transform = `translate3d(0, ${heroY.toFixed(2)}px, 0) scale(${heroScale.toFixed(4)})`;
      }
      if (canvasWrapper) {
        canvasWrapper.style.opacity = heroOpacity.toFixed(4);
        canvasWrapper.style.transform = `translate3d(0, ${heroY.toFixed(2)}px, 0) scale(${heroScale.toFixed(4)})`;
      }

      const setHeroVisible = (window as unknown as { __setV3HeroVisible?: (v: boolean) => void }).__setV3HeroVisible;
      if (typeof setHeroVisible === "function") {
        setHeroVisible(heroOpacity > 0.01);
      }
    };

    const tickScroll = (now: number) => {
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      const alpha = 1 - Math.exp(-9 * dt);
      const diff = targetProgress - smoothProgress;

      if (Math.abs(diff) < 0.0005) {
        smoothProgress = targetProgress;
        applyProgress(smoothProgress);
        rafId = 0;
        return;
      }

      smoothProgress += diff * alpha;
      applyProgress(smoothProgress);
      rafId = requestAnimationFrame(tickScroll);
    };

    const syncTarget = (immediate = false) => {
      if (!track) return;
      const rect = track.getBoundingClientRect();
      // Measure against the sticky stage (svh): innerHeight changes when a phone's URL bar hides
      const stageHeight = stickyStage?.offsetHeight || window.innerHeight;
      const maxScroll = Math.max(1, track.offsetHeight - stageHeight);
      targetProgress = Math.min(1, Math.max(0, -rect.top / maxScroll));

      if (immediate) {
        smoothProgress = targetProgress;
        applyProgress(smoothProgress);
        return;
      }

      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tickScroll);
      }
    };

    // Phones: tuck the fixed top pills away while scrolling down, bring them back on scroll up
    let lastY = window.scrollY;
    const onScroll = () => {
      syncTarget(false);
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 6) {
        document.body.classList.toggle("iw-chrome-away", y > lastY && y > 120);
        lastY = y;
      }
    };
    let lastWidth = window.innerWidth;
    const onResize = () => {
      setIsMobile(window.innerWidth < 768);
      // Height-only resizes are the phone toolbar: ease to the new value instead of jumping
      const widthChanged = window.innerWidth !== lastWidth;
      lastWidth = window.innerWidth;
      syncTarget(widthChanged);
    };

    setIsMobile(window.innerWidth < 768);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    syncTarget(true);

    const onScrollCue = () => {
      if (!track) return;
      const targetY =
        track.offsetTop +
        Math.max(0, track.offsetHeight - window.innerHeight) * 0.88;
      window.scrollTo({ top: targetY, behavior: "smooth" });
    };

    const onAboutToEvents = () => {
      if (!eventsSection) return;
      window.scrollTo({ top: eventsSection.offsetTop, behavior: "smooth" });
    };

    const onScheduleClick = (e: Event) => {
      const t = (e.target as HTMLElement | null)?.closest("[data-schedule-link]");
      if (!t) return;
      const sched = document.getElementById("ieee-schedule");
      if (sched) {
        const top = sched.getBoundingClientRect().top + window.scrollY - 12;
        window.scrollTo({ top, behavior: "smooth" });
      }
    };
    document.addEventListener("click", onScheduleClick);

    const onBackToHero = () => {
      if (!track) return;
      window.scrollTo({ top: track.offsetTop, behavior: "smooth" });
    };

    heroScrollCue?.addEventListener("click", onScrollCue);
    aboutToEventsBtn?.addEventListener("click", onAboutToEvents);
    toWordmarkBtn?.addEventListener("click", onBackToHero);

    return () => {
      observer.disconnect();
      document.removeEventListener("click", onScheduleClick);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      document.body.classList.remove("iw-chrome-away");
      window.removeEventListener("resize", onResize);
      heroScrollCue?.removeEventListener("click", onScrollCue);
      aboutToEventsBtn?.removeEventListener("click", onAboutToEvents);
      toWordmarkBtn?.removeEventListener("click", onBackToHero);
    };
  }, []);

  // The legacy v6 runtime (public/v6-gradient-waves-morph.js) has no teardown: its animation loops, window
  // listeners, <body> classes and global stylesheet survive client-side navigation, and it cannot re-run
  // on a return visit (the page then sticks on the boot screen). So leaving this page by client-side
  // routing (a <Link> or browser Back/Forward) reloads the destination for a clean document.
  useEffect(() => {
    const startPath = window.location.pathname;
    return () => {
      window.setTimeout(() => {
        if (window.location.pathname !== startPath) window.location.reload();
      }, 50);
    };
  }, []);

  useEffect(() => {
    const el = document.getElementById("v6-morph-flex-carousel");
    if (!mountNode || !el) return;
    el.style.height = isMobile ? "" : "clamp(340px, 64vh, 640px)";
  }, [mountNode, isMobile]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-css-tags -- static stylesheet for the injected v6 markup */}
      <link rel="stylesheet" href="/v6-gradient-waves-morph.css" />
      <div dangerouslySetInnerHTML={{ __html: V6_BODY_HTML }} />
      {bgMountNode &&
        createPortal(
          <DitherCanvas
            backgroundColor="#3a0818"
            waveColor="#0b5d3b"
            palette={["#3a0818", "#4a0b21", "#731736", "#0b5d3b"]}
            waveSpeed={0.03}
            disableAnimation={!v3Active}
            enableMouseInteraction={true}
            mouseRadius={isMobile ? 0.16 : 0.06}
            pixelSize={1}
            scale={1.5}
            dpr={1}
          />,
          bgMountNode
        )}
      {mountNode &&
        createPortal(
          status === "loading" ? (
            <div className="flex h-full w-full items-center justify-center text-sm uppercase tracking-widest text-[#f4c44e]/75">
              Loading events...
            </div>
          ) : status === "error" ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-sm text-[#f4c44e]/85">
              <span>Couldn&apos;t load events.</span>
              <button type="button" className="iw-btn iw-btn--gold iw-press" onClick={retryEvents}>
                Retry
              </button>
            </div>
          ) : carouselItems.length > 0 ? (
            <div className="w-full h-full cursor-pointer">
              <FlexCarouselView
                items={carouselItems}
                preset="liquid"
                intro="rise"
                captureWheel={false}
                cardHeight={isMobile ? 0.62 : 0.82}
                gap={isMobile ? 16 : 32}
                maxVisibleCards={4}
                lensWidth={isMobile ? 2 : 1.2}
                reach={isMobile ? 0 : 0.28}
                bend={isMobile ? 0 : undefined}
                tilt={isMobile ? 0 : undefined}
                dispersion={isMobile ? 0 : undefined}
                squeeze={isMobile ? 0 : 0.2}
                onChange={(idx: number) => {
                  // A detent tick per poster that snaps into the centre (skip the initial settle)
                  if (lastCardRef.current !== null && lastCardRef.current !== idx) haptic(6);
                  lastCardRef.current = idx;
                }}
                onSelect={(_idx: number, item: { event?: RegisterableEvent }) => {
                  if (item?.event?.registration_status && item.event.registration_status !== "open") return;
                  haptic(10);
                  const external = externalRegistrationUrl(item?.event);
                  if (external) {
                    openExternalRegistration(external);
                    return;
                  }
                  setSelectedEvent(item?.event ?? null);
                  setRegOpen(true);
                }}
              />
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm uppercase tracking-widest text-[#f4c44e]/75">
              Events coming soon
            </div>
          ),
          mountNode
        )}
      {scheduleNode &&
        createPortal(
          <ScheduleView events={events} status={status} onRetry={retryEvents} onRegister={openRegister} />,
          scheduleNode
        )}
      <RegistrationDrawer
        isOpen={regOpen}
        onClose={closeDrawer}
        sharedPosterName="iw-poster"
        events={events}
        selectedEvent={selectedEvent}
        paymentConfig={paymentConfig}
      />
      <Script src="/v6-gradient-waves-morph.js" strategy="afterInteractive" />
    </>
  );
}
