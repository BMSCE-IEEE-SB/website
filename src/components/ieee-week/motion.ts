import { flushSync } from 'react-dom';

/** Shared motion helpers for IEEE Week. CSS tokens live in ./motion.css (import it where you animate). */

export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
export const DUR = { fast: 160, base: 280, slow: 520 } as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Light haptic tick on supporting phones (Android Chrome). Silently no-ops elsewhere. */
export function haptic(ms: number | number[] = 10): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator && !prefersReducedMotion()) {
      navigator.vibrate(ms);
    }
  } catch {
    /* ignore */
  }
}

type VT = { finished: Promise<void>; ready?: Promise<void> };
type DocWithVT = Document & { startViewTransition?: (cb: () => void | Promise<void>) => VT };

/**
 * Run a DOM/state update inside a View Transition when the browser supports it
 * (and the user has not asked for reduced motion); otherwise just run it.
 * Shared elements are paired by CSS `view-transition-name`.
 */
export function withViewTransition(update: () => void): void {
  const doc = typeof document !== 'undefined' ? (document as DocWithVT) : null;
  if (!doc || typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
    update();
    return;
  }
  doc.startViewTransition(update);
}

/**
 * Poster <-> drawer shared-element transition. `el` is the on-page poster <img>.
 * Only one element may hold the view-transition-name at a time, so on open the name is on `el`
 * for the old snapshot and removed before the new DOM renders (the drawer poster takes it over);
 * on close the drawer holds it in the old snapshot and `el` gets it after the update.
 * Without support / reduced motion / an element, `update` simply runs.
 */
export function posterTransition(
  el: HTMLElement | null,
  update: () => void,
  phase: 'open' | 'close',
  name = 'iw-poster'
): void {
  const doc = typeof document !== 'undefined' ? (document as DocWithVT) : null;
  if (!el || !doc || typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
    update();
    return;
  }
  let cleared = false;
  const clear = () => {
    if (cleared) return;
    cleared = true;
    el.style.removeProperty('view-transition-name');
  };
  if (phase === 'open') el.style.setProperty('view-transition-name', name);
  const t = doc.startViewTransition(() => {
    if (phase === 'open') clear();
    flushSync(update);
    if (phase === 'close') {
      cleared = false;
      el.style.setProperty('view-transition-name', name);
    }
  });
  t.ready?.catch(() => {});
  t.finished.catch(() => {}).then(clear);
  window.setTimeout(clear, 800);
}
