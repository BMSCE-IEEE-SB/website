'use client';

import { useEffect, useMemo, useState } from 'react';
import { adminFetch } from '@/lib/admin-api';

interface OverviewRow {
  id: string;
  title: string;
  chapter: string;
  date: string;
  capacity: number | null;
  is_ieee_week: boolean;
  registrations: number;
  participants: number;
  collected: number;
}

/** Registration totals per event. The API already limits event coordinators to their own events. */
export default function EventsOverviewPanel({ title = 'Registrations overview' }: { title?: string }) {
  const [overview, setOverview] = useState<OverviewRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    adminFetch('/api/admin/events/overview')
      .then(async (res) => {
        const data = await res.json();
        if (active && res.ok) setOverview(data.events ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const overviewRows = useMemo(
    () => [...overview].sort((a, b) => b.registrations - a.registrations || a.title.localeCompare(b.title)),
    [overview],
  );
  const overviewTotals = useMemo(
    () => ({
      events: overview.length,
      registrations: overview.reduce((n, r) => n + r.registrations, 0),
      participants: overview.reduce((n, r) => n + r.participants, 0),
      collected: overview.reduce((n, r) => n + r.collected, 0),
    }),
    [overview],
  );

  return (
      <div className="panel p-5">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Events', overviewTotals.events],
            ['Registrations', overviewTotals.registrations],
            ['Participants', overviewTotals.participants],
            ['Collected', `₹${overviewTotals.collected}`],
          ].map(([label, value]) => (
            <div key={label as string} className="rounded-2xl bg-paper p-3.5">
              <p className="text-[11px] font-medium text-muted">{label}</p>
              <p className="mt-1 text-xl font-bold text-ink">{value}</p>
            </div>
          ))}
        </div>
        {loaded && overviewRows.length === 0 && <p className="mt-4 text-sm text-muted">No events yet.</p>}
        {overviewRows.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-wide text-muted">
                  <th className="py-2 pr-3 font-semibold">Event</th>
                  <th className="px-3 py-2 text-right font-semibold">Registrations</th>
                  <th className="px-3 py-2 text-right font-semibold">Participants</th>
                  <th className="py-2 pl-3 text-right font-semibold">Collected</th>
                </tr>
              </thead>
              <tbody>
                {overviewRows.map((r) => (
                  <tr key={r.id} className="border-b border-line/60 last:border-0">
                    <td className="py-2 pr-3">
                      <p className="font-medium text-ink">{r.title}</p>
                      <p className="text-[11px] text-muted">{r.chapter}{r.date ? ` · ${r.date}` : ''}</p>
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-ink">
                      {r.registrations}
                      {r.capacity ? <span className="font-normal text-muted"> / {r.capacity}</span> : null}
                    </td>
                    <td className="px-3 py-2 text-right text-ink-soft">{r.participants}</td>
                    <td className="py-2 pl-3 text-right text-ink-soft">₹{r.collected}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
  );
}
