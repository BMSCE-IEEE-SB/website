"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { groupByDay, isRegisterable, type DayGroup, type WeekEvent } from "./scheduleUtils";
import { haptic, prefersReducedMotion } from "./motion";
import "./motion.css";
import "./ScheduleView.css";

export type EventsStatus = "loading" | "error" | "ok";

interface ScheduleViewProps {
  events: WeekEvent[];
  status: EventsStatus;
  onRetry: () => void;
  onRegister: (ev: WeekEvent) => void;
}

const FINE_QUERY = "(hover: hover) and (pointer: fine)";
const subscribeFine = (cb: () => void) => {
  const m = window.matchMedia(FINE_QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const getFine = () => window.matchMedia(FINE_QUERY).matches;
const getFineServer = () => false;

const css = (v: Record<string, string | number>) => v as React.CSSProperties;

function subtitle(groups: DayGroup[], total: number): string {
  const days = groups.filter((g) => g.day).map((g) => g.day!);
  const count = `${total} event${total === 1 ? "" : "s"}`;
  if (days.length === 0) return `Dates to be announced · ${count}`;
  const a = days[0];
  const b = days[days.length - 1];
  if (a.key === b.key) return `${a.month} ${a.date} · ${count}`;
  const tail = a.month === b.month ? `${b.date}` : `${b.month} ${b.date}`;
  return `${a.month} ${a.date} – ${tail} · ${count}`;
}

export default function ScheduleView({ events, status, onRetry, onRegister }: ScheduleViewProps) {
  const groups = groupByDay(events);
  const rootRef = useRef<HTMLElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const fine = useSyncExternalStore(subscribeFine, getFine, getFineServer);

  // Desktop hover: a poster that trails the cursor. Position is driven by rAF (no per-move re-render).
  const [preview, setPreview] = useState<{ src: string; title: string; on: boolean } | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0, cx: 0, cy: 0 });
  const previewOn = preview?.on ?? false;

  useEffect(() => {
    if (!fine || !previewOn) return;
    const el = previewRef.current;
    if (!el) return;
    const p = pointer.current;
    const target = (clientX: number, clientY: number) => {
      const w = el.offsetWidth || 240;
      const h = el.offsetHeight || 320;
      p.x = Math.min(clientX + 32, window.innerWidth - w - 16);
      p.y = Math.max(16, Math.min(clientY - h / 2, window.innerHeight - h - 16));
    };
    const onMove = (e: PointerEvent) => target(e.clientX, e.clientY);
    const off = () => setPreview((v) => (v ? { ...v, on: false } : v));
    let raf = 0;
    const tick = () => {
      p.cx += (p.x - p.cx) * 0.2;
      p.cy += (p.y - p.cy) * 0.2;
      el.style.transform = `translate3d(${p.cx.toFixed(1)}px, ${p.cy.toFixed(1)}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", off, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", off);
    };
  }, [fine, previewOn]);

  const showPreview = (e: React.PointerEvent, ev: WeekEvent) => {
    const src = ev.image?.trim();
    if (!src) return;
    const p = pointer.current;
    const w = 240;
    const h = 320;
    p.x = Math.min(e.clientX + 32, window.innerWidth - w - 16);
    p.y = Math.max(16, Math.min(e.clientY - h / 2, window.innerHeight - h - 16));
    // When moving between rows the poster glides over instead of jumping.
    if (!previewOn) {
      p.cx = p.x;
      p.cy = p.y;
    }
    setPreview({ src, title: ev.title, on: true });
  };
  const hidePreview = () => setPreview((v) => (v ? { ...v, on: false } : v));

  // Fade + rise on entry. With CSS scroll-driven animations this is a no-op (the CSS drives it); otherwise IO adds `.is-in`.
  useEffect(() => {
    const els = Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-rv]:not(.is-in)") ?? []);
    if (els.length === 0) return;
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      els.forEach((r) => r.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );
    els.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, [events, status]);

  return (
    <section id="ieee-schedule" ref={rootRef} className="iws" aria-label="IEEE Week 2026 full schedule">
      <div className="iws-inner">
        <header className="iws-head" data-rv>
          <div className="morph-eyebrow">
            <span className="morph-eyebrow__line" aria-hidden="true" />
            <span className="morph-eyebrow__text">The program</span>
            <span className="morph-eyebrow__line" aria-hidden="true" />
          </div>
          <h2 className="iws-title">Schedule</h2>
          <p className="iws-sub">{status === "ok" ? subtitle(groups, events.length) : "Dec 10 – 14"}</p>
        </header>

        {status === "loading" && (
          <div className="iws-skel-list" aria-busy="true" aria-label="Loading schedule">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="iws-skel-row" aria-hidden="true">
                <div className="iw-skel iws-skel iws-skel--time" />
                <div className="iws-skel-main">
                  <div className="iw-skel iws-skel iws-skel--title" />
                  <div className="iw-skel iws-skel iws-skel--meta" />
                </div>
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <div className="iws-state" role="alert">
            <p>We couldn&apos;t load the schedule. Check your connection and try again.</p>
            <button type="button" className="iws-btn iw-press" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}

        {status === "ok" && groups.length === 0 && (
          <div className="iws-state">
            <p>The schedule will be announced soon.</p>
          </div>
        )}

        {status === "ok" &&
          groups.map((g) => (
            <div className="iws-day" key={g.id} id={`iws-day-${g.id}`}>
              <h3 className="iws-day__title" data-rv>
                {g.day ? `${g.day.weekdayLong}, ${g.day.month} ${g.day.date}` : "Dates to be announced"}
              </h3>

              <ul className="iws-rows">
                {g.events.map((ev, i) => {
                  const closed = Boolean(ev.registration_status && ev.registration_status !== "open");
                  const ok = isRegisterable(ev) && !closed;
                  const img = ev.image?.trim();
                  const open = !fine && openId === String(ev.id);
                  const panelId = `iws-panel-${ev.id}`;
                  const time = ev.time?.trim() || "Time TBA";
                  const inner = (
                    <>
                      <span className="iws-row__time">{time}</span>
                      {img && ok ? (
                        // While a row is open the panel poster owns the shared-element name, so only one element carries it.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="iws-row__thumb" src={img} data-iw-poster={open ? undefined : String(ev.id)} alt="" loading="lazy" decoding="async" />
                      ) : (
                        fine && <span className="iws-row__thumb iws-row__thumb--empty" aria-hidden="true" />
                      )}
                      <span className="iws-row__main">
                        <span className="iws-row__title">{ev.title}</span>
                        <span className="iws-row__meta">{[ev.chapter?.trim(), ev.venue?.trim()].filter(Boolean).join(" · ")}</span>
                      </span>
                      {ok ? (
                        <span className="iws-row__cta" aria-hidden="true">
                          <span className="iws-row__cta-label">Register</span>
                          {fine ? (
                            <span className="iws-row__arrow">{"→"}</span>
                          ) : (
                            <svg className="iws-row__arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="m6 9 6 6 6-6" />
                            </svg>
                          )}
                        </span>
                      ) : (
                        <span className="iws-row__soon">{closed ? (ev.registration_status === "full" ? "Full" : "Closed") : "Soon"}</span>
                      )}
                    </>
                  );
                  return (
                    <li key={ev.id} className={`iws-row${ok ? "" : " is-soon"}`} data-open={open ? "true" : undefined} style={css({ "--i": Math.min(i, 3) })} data-rv>
                      {ok ? (
                        <button
                          type="button"
                          className="iws-row__hit"
                          aria-expanded={fine ? undefined : open}
                          aria-controls={fine ? undefined : panelId}
                          aria-label={fine ? `Register for ${ev.title}` : undefined}
                          onPointerEnter={fine && img && ok ? (e) => showPreview(e, ev) : undefined}
                          onPointerLeave={fine ? hidePreview : undefined}
                          onClick={() => {
                            if (fine) hidePreview();
                            if (fine) onRegister(ev);
                            else {
                              haptic(8);
                              setOpenId(open ? null : String(ev.id));
                            }
                          }}
                        >
                          {inner}
                        </button>
                      ) : (
                        <div className="iws-row__hit" aria-disabled="true">
                          {inner}
                        </div>
                      )}
                      {ok && !fine && (
                        <div className="iws-panel" id={panelId} role="region" aria-label={`${ev.title} details`}>
                          <div className="iws-panel__clip">
                            <div className="iws-panel__body">
                              {img && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img className="iws-panel__poster" src={img} data-iw-poster={open ? String(ev.id) : undefined} alt={`${ev.title} poster`} loading="lazy" decoding="async" />
                              )}
                              {(() => {
                                const d = ev.description?.replace(/\s*\(Fee:[^)]*\)/gi, "").trim();
                                return d ? <p className="iws-panel__desc">{d}</p> : null;
                              })()}
                              <button type="button" className="iws-btn iw-press" tabIndex={open ? 0 : -1} onClick={() => onRegister(ev)} aria-label={`Register for ${ev.title}`}>
                                Register
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
      </div>
      {fine &&
        preview &&
        createPortal(
          <div ref={previewRef} className={`iws-preview${preview.on ? " is-on" : ""}`} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.src} alt="" decoding="async" />
          </div>,
          document.body
        )}
    </section>
  );
}
