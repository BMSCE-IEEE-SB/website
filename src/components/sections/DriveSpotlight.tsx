'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { loadDriveStatus } from '@/lib/pricing';

/**
 * Picks which homepage section to show from the live drive state:
 * membership open → the Join (pricing) section; closed → the Xtreme
 * spotlight. Sections arrive as server-rendered props so this stays a thin
 * client island on an otherwise static page. Seeds closed and swaps once
 * the database value resolves (same pattern as Header/Hero).
 */
export default function DriveSpotlight({ open, closed }: { open: ReactNode; closed: ReactNode }) {
  const [driveOpen, setDriveOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    loadDriveStatus()
      .then((value) => { if (alive) setDriveOpen(value); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return <>{driveOpen ? open : closed}</>;
}
