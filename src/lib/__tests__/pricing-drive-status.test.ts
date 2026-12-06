/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mutable stand-ins so each test can flip demo mode / the DB row.
// The admin-portal DB flag (membership_config.is_drive_open) is the ONLY
// switch now — there is no code flag to mock.
const state = vi.hoisted(() => ({
  demo: false,
  demoOpen: undefined as boolean | undefined,
  dbOpen: null as boolean | null,
  dbError: false,
}));

vi.mock('@/data/site', () => ({
  FALLBACK_BASE_FEE: 1850,
  FALLBACK_PG_BASE_FEE: 1850,
  FALLBACK_CART_CHAPTERS: [],
}));

vi.mock('@/lib/supabase', () => ({
  isDemoMode: () => state.demo,
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () =>
            state.dbError
              ? { data: null, error: new Error('db down') }
              : { data: state.dbOpen === null ? null : { is_drive_open: state.dbOpen }, error: null },
        }),
      }),
    }),
  },
}));

import { loadDriveStatus, loadPricing } from '@/lib/pricing';

describe('loadDriveStatus (DB/demo flag is the only switch)', () => {
  beforeEach(() => {
    state.demo = false;
    state.demoOpen = undefined;
    state.dbOpen = null;
    state.dbError = false;
    // Demo settings are read from localStorage when a window exists
    // (pricing.ts uses the bare `localStorage` global, so stub both).
    const storage = {
      getItem: () =>
        state.demoOpen === undefined ? null : JSON.stringify({ isDriveOpen: state.demoOpen }),
    };
    (globalThis as any).window = { localStorage: storage };
    (globalThis as any).localStorage = storage;
  });

  it('DB open -> open', async () => {
    state.dbOpen = true;
    await expect(loadDriveStatus()).resolves.toBe(true);
  });

  it('DB closed -> closed', async () => {
    state.dbOpen = false;
    await expect(loadDriveStatus()).resolves.toBe(false);
  });

  it('DB error -> closed (fail closed)', async () => {
    state.dbError = true;
    await expect(loadDriveStatus()).resolves.toBe(false);
  });

  it('missing config row -> closed', async () => {
    state.dbOpen = null;
    await expect(loadDriveStatus()).resolves.toBe(false);
  });

  it('demo: demo setting open -> open; absent -> closed', async () => {
    state.demo = true;
    state.demoOpen = true;
    await expect(loadDriveStatus()).resolves.toBe(true);
    state.demoOpen = undefined;
    await expect(loadDriveStatus()).resolves.toBe(false);
  });

  it('loadPricing carries the same DB flag into Pricing.isDriveOpen', async () => {
    // Demo branch exercises the same resolved value without a chapters query.
    state.demo = true;
    state.demoOpen = true;
    await expect(loadPricing()).resolves.toMatchObject({ isDriveOpen: true });
    state.demoOpen = false;
    await expect(loadPricing()).resolves.toMatchObject({ isDriveOpen: false });
  });
});
