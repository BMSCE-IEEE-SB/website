'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdmin } from '@/components/admin/AdminContext';
import EventsOverviewPanel from '@/components/admin/EventsOverviewPanel';

export default function EventsOverviewPage() {
  const { admin } = useAdmin();
  const router = useRouter();
  const isCoordinator = (admin.role ?? '').toLowerCase() === 'event-coordinator';

  useEffect(() => {
    // Coordinators see their own overview inside the Events tab.
    if (isCoordinator) router.replace('/admin/events');
  }, [isCoordinator, router]);

  if (isCoordinator) return null;

  return (
    <div className="pb-12">
      <h1 className="display text-4xl text-ink sm:text-5xl">Events overview</h1>
      <p className="mt-2 text-sm text-muted">Registration counts, participants and money collected across every event.</p>
      <div className="mt-6">
        <EventsOverviewPanel title="All events" />
      </div>
    </div>
  );
}
