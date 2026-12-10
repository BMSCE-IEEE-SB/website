'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { loadDriveStatus, loadDriveYear } from '@/lib/pricing';
import { MEMBERSHIP_DRIVE_YEAR } from '@/config/membership';

/**
 * The drive-dependent block at the top of /membership: the "drive has ended"
 * pill (closed only) and the primary CTA. Seeds closed and swaps once the
 * database value resolves, so the admin toggle applies without a redeploy.
 * The lead paragraph between pill and buttons stays server-rendered via
 * `children`.
 */
export default function MembershipHeroCta({ children }: { children: ReactNode }) {
  const [driveOpen, setDriveOpen] = useState(false);
  const [driveYear, setDriveYear] = useState<number>(MEMBERSHIP_DRIVE_YEAR ? Number(MEMBERSHIP_DRIVE_YEAR) : new Date().getFullYear());

  useEffect(() => {
    let alive = true;
    loadDriveStatus()
      .then((open) => { if (alive) setDriveOpen(open); })
      .catch(() => {});
    loadDriveYear()
      .then((year) => { if (alive) setDriveYear(year); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <>
      {!driveOpen && (
        <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">
          {driveYear} drive has ended — registrations are closed for now
        </p>
      )}
      {children}
      <div className="mt-9 flex flex-col gap-3 sm:flex-row">
        {driveOpen ? (
          <Link href="#pricing" className="btn btn-primary btn-lg">
            See pricing &amp; register <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link href="/ieee-week" className="btn btn-primary btn-lg">
            Explore IEEE Week <ArrowRight className="h-4 w-4" />
          </Link>
        )}
        <Link href="/login" className="btn btn-ghost btn-lg bg-white/60">
          Already applied? Sign in
        </Link>
      </div>
    </>
  );
}
