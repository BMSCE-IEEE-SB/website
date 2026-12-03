"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Script from "next/script";
import FlexCarousel from "../../components/ieee-week/FlexCarousel";
import Dither from "../../components/Dither";
import RegistrationDrawer, {
  type PaymentConfig,
  type RegisterableEvent,
} from "../../components/ieee-week/RegistrationDrawer";
import { V6_BODY_HTML } from "./v6Markup";

const DitherCanvas = Dither as unknown as React.ComponentType<Record<string, unknown>>;
const FlexCarouselView = FlexCarousel as unknown as React.ComponentType<Record<string, unknown>>;

export default function HomePage() {
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);
  const [bgMountNode, setBgMountNode] = useState<HTMLElement | null>(null);
  const [v3Active, setV3Active] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [regOpen, setRegOpen] = useState(false);
  const [events, setEvents] = useState<RegisterableEvent[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | undefined>(undefined);
  const [selectedEvent, setSelectedEvent] = useState<RegisterableEvent | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/events/week", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.events)) {
          setEvents(data.events);
        }
        if (!cancelled && data?.paymentConfig) {
          setPaymentConfig(data.paymentConfig);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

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
      const heroOut = smoothstep(0.02, 0.55, p);
      const heroOpacity = 1 - heroOut;
      const heroScale = 1 - heroOut * 0.04;
      const heroY = -heroOut * 24;

      // About settles by 0.75 and then holds still before the events section arrives
      const aboutIn = smoothstep(0.28, 0.75, p);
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

    const onScroll = () => syncTarget(false);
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

    const onBackToHero = () => {
      if (!track) return;
      window.scrollTo({ top: track.offsetTop, behavior: "smooth" });
    };

    heroScrollCue?.addEventListener("click", onScrollCue);
    aboutToEventsBtn?.addEventListener("click", onAboutToEvents);
    toWordmarkBtn?.addEventListener("click", onBackToHero);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      heroScrollCue?.removeEventListener("click", onScrollCue);
      aboutToEventsBtn?.removeEventListener("click", onAboutToEvents);
      toWordmarkBtn?.removeEventListener("click", onBackToHero);
    };
  }, []);

  return (
    <>
      <link rel="stylesheet" href="/v6-gradient-waves-morph.css" />
      <div dangerouslySetInnerHTML={{ __html: V6_BODY_HTML }} />
      {bgMountNode &&
        createPortal(
          <DitherCanvas
            backgroundColor={[0.10, 0.01, 0.045]}
            waveColor={[0.078, 0.420, 0.271]}
            waveSpeed={0.03}
            disableAnimation={!v3Active}
            enableMouseInteraction={true}
            mouseRadius={0.06}
            colorNum={4}
            pixelSize={isMobile ? 2 : 1}
            scale={1.5}
            dpr={1}
          />,
          bgMountNode
        )}
      {mountNode &&
        createPortal(
          carouselItems.length > 0 ? (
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
                onSelect={(_idx: number, item: { event?: RegisterableEvent }) => {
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
      <RegistrationDrawer
        isOpen={regOpen}
        onClose={() => setRegOpen(false)}
        events={events}
        selectedEvent={selectedEvent}
        paymentConfig={paymentConfig}
      />
      <Script src="/v6-gradient-waves-morph.js" strategy="afterInteractive" />
    </>
  );
}
