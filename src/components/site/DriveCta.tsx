'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { loadDriveStatus } from '@/lib/pricing';

/**
 * A call-to-action whose label/link depends on the membership drive state.
 * Seeds closed (fail-closed) and swaps once the database value resolves —
 * the same pattern Header/Hero already use — so prerendered pages can follow
 * the admin-portal toggle without a redeploy.
 */
export default function DriveCta({
  openLabel,
  openHref,
  closedLabel,
  closedHref,
  className = 'btn btn-primary btn-lg',
}: {
  openLabel: string;
  openHref: string;
  closedLabel: string;
  closedHref: string;
  className?: string;
}) {
  const [driveOpen, setDriveOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    loadDriveStatus()
      .then((open) => { if (alive) setDriveOpen(open); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <Link href={driveOpen ? openHref : closedHref} className={className}>
      {driveOpen ? openLabel : closedLabel} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}
