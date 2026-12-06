'use client';
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Download,
  Edit2,
  Eye,
  IndianRupee,
  Link2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { useAdmin } from '@/components/admin/AdminContext';
import { adminFetch } from '@/lib/admin-api';
import { Alert, Field, Input, Modal, PageLoader, Select, Spinner } from '@/components/ui/form';
import { cn, errorMessage, formatDateTime } from '@/lib/utils';

type EventCategory = 'workshop' | 'hackathon' | 'ideathon' | 'summit' | 'talk' | 'non-technical';

interface AdminEvent {
  id: string;
  title: string;
  category: EventCategory;
  chapter: string;
  date: string;
  time: string;
  venue: string;
  image: string;
  description: string;
  registration_url?: string | null;
  is_featured: boolean;
  coordinators?: string[];
  registration_cost?: number;
  ieee_registration_cost?: number;
  upi_id?: string | null;
  team_size_min?: number;
  team_size_max?: number;
  is_ieee_week?: boolean;
  registration_deadline?: string | null;
  capacity?: number | null;
  eligibility?: string | null;
  prerequisites?: string | null;
  rules?: string | null;
  poc_contacts?: PocContact[];
}

interface PocContact {
  name: string;
  phone: string;
  role: string;
}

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

interface TeamMemberEntry {
  name?: string;
  email?: string;
  usn?: string;
  phone?: string;
}

interface EventRegistration {
  id: string;
  event_id: string;
  event_title: string;
  registration_reference: string;
  full_name: string;
  email: string;
  usn: string;
  phone: string;
  team_size: number;
  team_members: TeamMemberEntry[];
  amount_paid: number;
  is_ieee_member?: boolean;
  ieee_member_id?: string | null;
  payment_screenshot_path?: string | null;
  payment_screenshot_url?: string | null;
  created_at: string;
}

interface EventFormState {
  id: string;
  isNew: boolean;
  title: string;
  category: EventCategory;
  chapter: string;
  date: string;
  time: string;
  venue: string;
  image: string;
  description: string;
  registration_url: string;
  is_featured: boolean;
  is_ieee_week: boolean;
  registration_cost: string;
  ieee_registration_cost: string;
  upi_id: string;
  team_size_min: string;
  team_size_max: string;
  registration_deadline: string;
  capacity: string;
  eligibility: string;
  prerequisites: string;
  rules: string;
  coordinatorsText: string;
  poc_contacts: PocContact[];
}

const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'workshop', label: 'Workshop' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'ideathon', label: 'Ideathon' },
  { value: 'summit', label: 'Summit' },
  { value: 'talk', label: 'Talk' },
  { value: 'non-technical', label: 'Non-technical' },
];

function emptyForm(coordinatorEmail?: string): EventFormState {
  return {
    id: '',
    isNew: true,
    title: '',
    category: 'workshop',
    chapter: 'IEEE',
    date: new Date().toISOString().slice(0, 10),
    time: '10:00 AM - 4:00 PM',
    venue: '',
    image: '/images/events/placeholder.jpg',
    description: '',
    registration_url: '',
    is_featured: false,
    is_ieee_week: true,
    registration_cost: '0',
    ieee_registration_cost: '0',
    upi_id: '',
    team_size_min: '1',
    team_size_max: '4',
    registration_deadline: '',
    capacity: '',
    eligibility: '',
    prerequisites: '',
    rules: '',
    coordinatorsText: coordinatorEmail ? coordinatorEmail.toLowerCase() : '',
    poc_contacts: [],
  };
}

/** ISO timestamp -> value for <input type="datetime-local"> in the admin's local time. */
function toLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formFromEvent(ev: AdminEvent): EventFormState {
  return {
    id: ev.id,
    isNew: false,
    title: ev.title,
    category: ev.category,
    chapter: ev.chapter,
    date: ev.date,
    time: ev.time,
    venue: ev.venue,
    image: ev.image,
    description: ev.description,
    registration_url: ev.registration_url ?? '',
    is_featured: Boolean(ev.is_featured),
    is_ieee_week: Boolean(ev.is_ieee_week),
    registration_cost: String(ev.registration_cost ?? 0),
    ieee_registration_cost: String(ev.ieee_registration_cost ?? ev.registration_cost ?? 0),
    upi_id: ev.upi_id ?? '',
    team_size_min: String(ev.team_size_min ?? 1),
    team_size_max: String(ev.team_size_max ?? 4),
    registration_deadline: toLocalInput(ev.registration_deadline),
    capacity: ev.capacity ? String(ev.capacity) : '',
    eligibility: ev.eligibility ?? '',
    prerequisites: ev.prerequisites ?? '',
    rules: ev.rules ?? '',
    coordinatorsText: (ev.coordinators ?? []).join(', '),
    poc_contacts: (ev.poc_contacts ?? []).map((p) => ({ name: p.name ?? '', phone: p.phone ?? '', role: p.role ?? '' })),
  };
}

function csvCell(value: unknown): string {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function formatTeamMembers(members: unknown): string {
  if (!Array.isArray(members) || members.length === 0) return '';
  return members
    .map((m) => {
      if (typeof m === 'string') return m;
      if (m && typeof m === 'object') {
        const obj = m as TeamMemberEntry;
        return [obj.name, obj.usn, obj.email].filter(Boolean).join(' · ');
      }
      return '';
    })
    .filter(Boolean)
    .join('; ');
}

export default function AdminEventsPage() {
  const { admin, toast } = useAdmin();
  const role = (admin.role ?? 'admin').toLowerCase();
  const isCoordinator = role === 'event-coordinator';

  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<OverviewRow[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | EventCategory>('all');
  const [weekOnly, setWeekOnly] = useState(false);

  // Create/Edit Modal
  const [editing, setEditing] = useState<EventFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [posterUploading, setPosterUploading] = useState(false);

  // Registrations Modal
  const [regEvent, setRegEvent] = useState<AdminEvent | null>(null);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSearch, setRegSearch] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const loadOverview = useCallback(() => {
    adminFetch('/api/admin/events/overview')
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) setOverview(data.events ?? []);
      })
      .catch(() => {});
  }, []);

  const loadEvents = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/events');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load events.');
      setEvents(data.events ?? []);
      loadOverview();
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast, loadOverview]);

  useEffect(() => {
    loadOverview();
    let active = true;
    adminFetch('/api/admin/events')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load events.');
        if (active) setEvents(data.events ?? []);
      })
      .catch((err) => {
        if (active) toast('error', errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast, loadOverview]);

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

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (weekOnly && !ev.is_ieee_week) return false;
      if (!q) return true;
      return [ev.title, ev.chapter, ev.venue, ev.id, ...(ev.coordinators ?? [])].some((v) =>
        v?.toLowerCase().includes(q),
      );
    });
  }, [events, search, categoryFilter, weekOnly]);

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;

    const coordinators = editing.coordinatorsText
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    setSaving(true);
    try {
      const payload = {
        id: editing.id.trim() || undefined,
        title: editing.title.trim(),
        category: editing.category,
        chapter: editing.chapter.trim() || 'IEEE',
        date: editing.date.trim(),
        time: editing.time.trim(),
        venue: editing.venue.trim(),
        image: editing.image.trim(),
        description: editing.description.trim(),
        registration_url: editing.registration_url.trim() || null,
        is_featured: editing.is_featured,
        is_ieee_week: editing.is_ieee_week,
        registration_cost: Number(editing.registration_cost || 0),
        ieee_registration_cost:
          editing.ieee_registration_cost.trim() === ''
            ? Number(editing.registration_cost || 0)
            : Number(editing.ieee_registration_cost),
        upi_id: editing.upi_id.trim() || null,
        team_size_min: Number(editing.team_size_min || 1),
        team_size_max: Number(editing.team_size_max || 4),
        registration_deadline: editing.registration_deadline
          ? new Date(editing.registration_deadline).toISOString()
          : null,
        capacity: editing.capacity.trim() ? Number(editing.capacity) : null,
        eligibility: editing.eligibility.trim(),
        prerequisites: editing.prerequisites.trim(),
        rules: editing.rules.trim(),
        coordinators,
        poc_contacts: editing.poc_contacts.filter((p) => p.name.trim()),
      };

      const res = await adminFetch('/api/admin/events', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save event.');

      toast('success', editing.isNew ? 'Event created.' : 'Event updated.');
      setEditing(null);
      await loadEvents();
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handlePosterFile(file: File | undefined) {
    if (!file || !editing) return;
    setPosterUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('eventId', editing.id);
      const res = await adminFetch('/api/admin/events/poster', { method: 'POST', body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not upload poster.');
      setEditing((cur) => (cur ? { ...cur, image: data.url } : cur));
      toast('success', 'Poster uploaded. Save changes to publish it.');
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setPosterUploading(false);
    }
  }

  async function handleDeleteEvent(ev: AdminEvent) {
    if (!confirm(`Delete "${ev.title}"? This will also remove its registrations.`)) return;
    setDeletingId(ev.id);
    try {
      const res = await adminFetch(`/api/admin/events?id=${encodeURIComponent(ev.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete event.');
      toast('success', `"${ev.title}" deleted.`);
      await loadEvents();
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  async function openRegistrations(ev: AdminEvent) {
    setRegEvent(ev);
    setRegistrations([]);
    setRegError('');
    setRegSearch('');
    setRegLoading(true);
    try {
      const res = await adminFetch(`/api/admin/events/registrations?eventId=${encodeURIComponent(ev.id)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load registrations.');
      setRegistrations(data.registrations ?? []);
    } catch (err) {
      setRegError(errorMessage(err));
    } finally {
      setRegLoading(false);
    }
  }

  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    if (!q) return registrations;
    return registrations.filter((r) => {
      const memberText = Array.isArray(r.team_members)
        ? r.team_members
            .map((m) =>
              typeof m === 'string'
                ? m
                : m && typeof m === 'object'
                  ? [m.name, m.usn, m.email, m.phone].filter(Boolean).join(' ')
                  : '',
            )
            .join(' ')
        : '';
      return [r.full_name, r.email, r.usn, r.phone, r.registration_reference, memberText].some((v) =>
        v?.toLowerCase().includes(q),
      );
    });
  }, [registrations, regSearch]);

  const regStats = useMemo(() => {
    const totalCollected = registrations.reduce((sum, r) => sum + Number(r.amount_paid || 0), 0);
    const totalParticipants = registrations.reduce((sum, r) => sum + Number(r.team_size || 1), 0);
    return { count: registrations.length, totalCollected, totalParticipants };
  }, [registrations]);

  function exportRegistrationsCsv() {
    if (!regEvent || registrations.length === 0) return;
    const headers = [
      'Reference',
      'Full Name',
      'Email',
      'USN',
      'Phone',
      'Team Size',
      'Team Members',
      'Amount Paid',
      'Registered At',
    ];
    const rows = registrations.map((r) => [
      csvCell(r.registration_reference),
      csvCell(r.full_name),
      csvCell(r.email),
      csvCell(r.usn),
      csvCell(r.phone),
      csvCell(r.team_size),
      csvCell(formatTeamMembers(r.team_members)),
      csvCell(r.amount_paid),
      csvCell(r.created_at),
    ]);
    const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${regEvent.id}-registrations.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <PageLoader />;

  return (
    <div className="pb-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="display text-4xl text-ink sm:text-5xl">Events & IEEE Week</h1>
          <p className="mt-2 text-sm text-muted">
            {isCoordinator
              ? 'Edit your events and view student registrations.'
              : 'Create events, assign event coordinators, and view registrations.'}
          </p>
        </div>

        {!isCoordinator && (
          <button
            type="button"
            onClick={() => setEditing(emptyForm())}
            className="btn btn-dark shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Event
          </button>
        )}
      </div>

      {/* Registrations overview across every event */}
      <div className="panel mt-6 p-5">
        <h2 className="text-lg font-bold text-ink">Registrations overview</h2>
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

      {/* Search & Filters */}
      <div className="panel mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <Input
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, chapter, venue, or coordinator email..."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | EventCategory)}
            className="w-40"
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
          <button
            type="button"
            onClick={() => setWeekOnly((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors',
              weekOnly
                ? 'border-brand-orange bg-brand-orange/10 text-brand-orange'
                : 'border-line bg-white text-ink-soft hover:text-ink',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            IEEE Week
          </button>
        </div>
      </div>

      {/* Event List */}
      {filteredEvents.length === 0 ? (
        <div className="panel mt-6 p-10 text-center">
          <Calendar className="mx-auto h-10 w-10 text-muted/60" />
          <p className="mt-3 text-base font-semibold text-ink">No events found</p>
          <p className="mt-1 text-sm text-muted">
            {isCoordinator
              ? 'No events are currently assigned to your email. Ask an administrator to assign one.'
              : 'Try adjusting your search or create a new event.'}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {filteredEvents.map((ev) => {
            const cost = Number(ev.registration_cost ?? 0);
            const ieeeCost = Number(ev.ieee_registration_cost ?? cost);
            const minTeam = ev.team_size_min ?? 1;
            const maxTeam = ev.team_size_max ?? 4;
            const coordinators = ev.coordinators ?? [];

            return (
              <div key={ev.id} className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                      {ev.category}
                    </span>
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-sky">
                      {ev.chapter}
                    </span>
                    {ev.is_ieee_week && (
                      <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-orange">
                        IEEE Week
                      </span>
                    )}
                    {ev.is_featured && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Featured
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-ink">{ev.title}</h2>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {ev.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {ev.time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {ev.venue}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-ink-soft">
                      <IndianRupee className="h-3.5 w-3.5" />
                      {ieeeCost !== cost
                        ? `${cost > 0 ? `₹${cost}` : 'Free'} / ${ieeeCost > 0 ? `₹${ieeeCost}` : 'Free'} IEEE`
                        : cost > 0
                          ? `₹${cost}`
                          : 'Free'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {minTeam === maxTeam ? `${minTeam} member${minTeam > 1 ? 's' : ''}` : `${minTeam}–${maxTeam} members`}
                    </span>
                  </div>

                  {coordinators.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-medium text-muted">Coordinators:</span>
                      {coordinators.map((email) => (
                        <span
                          key={email}
                          className="rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-soft"
                        >
                          {email}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/register-week/${encodeURIComponent(ev.id)}`;
                      navigator.clipboard?.writeText(url);
                      toast('success', `Copied link: /register-week/${ev.id}`);
                    }}
                    className="btn border border-line bg-white text-ink hover:bg-paper"
                    title="Copy direct event details link"
                  >
                    <Link2 className="h-4 w-4" />
                    Copy Link
                  </button>
                  <button
                    type="button"
                    onClick={() => openRegistrations(ev)}
                    className="btn border border-line bg-white text-ink hover:bg-paper"
                  >
                    <Eye className="h-4 w-4" />
                    View Registrations
                  </button>

                  {(
                    <>
                      <button
                        type="button"
                        onClick={() => setEditing(formFromEvent(ev))}
                        className="btn border border-line bg-white text-ink hover:bg-paper"
                      >
                        <Edit2 className="h-4 w-4" />
                        Edit
                      </button>
                      {!isCoordinator && (
                      <button
                        type="button"
                        disabled={deletingId === ev.id}
                        onClick={() => handleDeleteEvent(ev)}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                        title="Delete event"
                      >
                        {deletingId === ev.id ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                      </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {editing && (
        <Modal
          title={editing.isNew ? 'Create Event' : `Edit Event: ${editing.title}`}
          onClose={() => !saving && setEditing(null)}
          wide
        >
          <form onSubmit={handleSaveEvent} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Event Title" htmlFor="ev-title" required className="sm:col-span-2">
                <Input
                  id="ev-title"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  placeholder="e.g. Prompt Engineering Workshop"
                />
              </Field>

              <Field
                label="Event ID (Slug)"
                htmlFor="ev-id"
                optional={editing.isNew}
                hint={editing.isNew ? 'Leave blank to auto-generate from title' : 'Existing event ID cannot be changed'}
              >
                <Input
                  id="ev-id"
                  disabled={!editing.isNew}
                  value={editing.id}
                  onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                  placeholder="prompt-engineering-2026"
                />
              </Field>

              <Field label="Category" htmlFor="ev-cat" required>
                <Select
                  id="ev-cat"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as EventCategory })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Chapter / Society" htmlFor="ev-chapter" required>
                <Input
                  id="ev-chapter"
                  required
                  value={editing.chapter}
                  onChange={(e) => setEditing({ ...editing, chapter: e.target.value })}
                  placeholder="IEEE / CS / RAS / WIE"
                />
              </Field>

              <Field label="Venue" htmlFor="ev-venue" required>
                <Input
                  id="ev-venue"
                  required
                  value={editing.venue}
                  onChange={(e) => setEditing({ ...editing, venue: e.target.value })}
                  placeholder="Auditorium / Seminar Hall 1"
                />
              </Field>

              <Field label="Date" htmlFor="ev-date" required>
                <Input
                  id="ev-date"
                  type="date"
                  required
                  value={editing.date}
                  onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                />
              </Field>

              <Field label="Time" htmlFor="ev-time" required>
                <Input
                  id="ev-time"
                  required
                  value={editing.time}
                  onChange={(e) => setEditing({ ...editing, time: e.target.value })}
                  placeholder="10:00 AM - 4:00 PM"
                />
              </Field>

              <Field label="Poster" htmlFor="ev-image" required className="sm:col-span-2">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  {editing.image && (
                    <img src={editing.image} alt="Poster preview" className="h-28 w-20 shrink-0 rounded-xl border border-line bg-paper object-cover" />
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <Input
                      id="ev-image"
                      required
                      value={editing.image}
                      onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                      placeholder="/images/events/poster.jpg or https://..."
                    />
                    {editing.isNew ? (
                      <p className="text-xs text-muted">Save the event first, then edit it to upload a poster image.</p>
                    ) : (
                      <label className="btn inline-flex cursor-pointer border border-line bg-white text-ink hover:bg-paper">
                        {posterUploading ? <Spinner /> : <Upload className="h-4 w-4" />}
                        {posterUploading ? 'Uploading...' : 'Upload poster (PNG, JPG, WebP, up to 5 MB)'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          disabled={posterUploading}
                          onChange={(e) => {
                            void handlePosterFile(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </Field>

              <Field label="Non-IEEE Fee (₹)" htmlFor="ev-cost" required>
                <Input
                  id="ev-cost"
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={editing.registration_cost}
                  onChange={(e) => setEditing({ ...editing, registration_cost: e.target.value })}
                />
              </Field>

              <Field label="IEEE Member Fee (₹)" htmlFor="ev-ieee-cost" required>
                <Input
                  id="ev-ieee-cost"
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={editing.ieee_registration_cost}
                  onChange={(e) => setEditing({ ...editing, ieee_registration_cost: e.target.value })}
                />
              </Field>

              <Field label="UPI ID (for paid events)" htmlFor="ev-upi" optional className="sm:col-span-2">
                <Input
                  id="ev-upi"
                  value={editing.upi_id}
                  onChange={(e) => setEditing({ ...editing, upi_id: e.target.value })}
                  placeholder="ieeebmsce@okaxis"
                />
              </Field>

              <Field label="Min Team Size" htmlFor="ev-min-team" required>
                <Input
                  id="ev-min-team"
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={editing.team_size_min}
                  onChange={(e) => setEditing({ ...editing, team_size_min: e.target.value })}
                />
              </Field>

              <Field label="Max Team Size" htmlFor="ev-max-team" required>
                <Input
                  id="ev-max-team"
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={editing.team_size_max}
                  onChange={(e) => setEditing({ ...editing, team_size_max: e.target.value })}
                />
              </Field>

              <Field label="Registration Deadline" htmlFor="ev-deadline" optional>
                <Input
                  id="ev-deadline"
                  type="datetime-local"
                  value={editing.registration_deadline}
                  onChange={(e) => setEditing({ ...editing, registration_deadline: e.target.value })}
                />
              </Field>

              <Field label="Capacity (registrations)" htmlFor="ev-capacity" optional>
                <Input
                  id="ev-capacity"
                  type="number"
                  min={1}
                  value={editing.capacity}
                  onChange={(e) => setEditing({ ...editing, capacity: e.target.value })}
                  placeholder="Unlimited"
                />
              </Field>

              {!isCoordinator && (
              <Field label="External Registration URL" htmlFor="ev-reg-url" optional className="sm:col-span-2">
                <Input
                  id="ev-reg-url"
                  value={editing.registration_url}
                  onChange={(e) => setEditing({ ...editing, registration_url: e.target.value })}
                  placeholder="https://..."
                />
              </Field>
              )}

              <Field label="Description" htmlFor="ev-desc" required className="sm:col-span-2">
                <textarea
                  id="ev-desc"
                  required
                  rows={4}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="input min-h-[100px] py-3"
                  placeholder="Event overview, rules, prerequisites, and prizes..."
                />
              </Field>

              <Field label="Eligibility" htmlFor="ev-eligibility" optional className="sm:col-span-2">
                <textarea
                  id="ev-eligibility"
                  rows={2}
                  value={editing.eligibility}
                  onChange={(e) => setEditing({ ...editing, eligibility: e.target.value })}
                  className="input min-h-[64px] py-3"
                />
              </Field>

              <Field label="Prerequisites" htmlFor="ev-prereq" optional className="sm:col-span-2">
                <textarea
                  id="ev-prereq"
                  rows={2}
                  value={editing.prerequisites}
                  onChange={(e) => setEditing({ ...editing, prerequisites: e.target.value })}
                  className="input min-h-[64px] py-3"
                />
              </Field>

              <Field label="Rules & Guidelines" htmlFor="ev-rules" optional className="sm:col-span-2">
                <textarea
                  id="ev-rules"
                  rows={4}
                  value={editing.rules}
                  onChange={(e) => setEditing({ ...editing, rules: e.target.value })}
                  className="input min-h-[100px] py-3"
                />
              </Field>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-ink">Contact people <span className="text-xs font-normal text-muted">(shown on the event page)</span></p>
                  <button
                    type="button"
                    disabled={editing.poc_contacts.length >= 8}
                    onClick={() => setEditing({ ...editing, poc_contacts: [...editing.poc_contacts, { name: '', phone: '', role: 'Event coordinator' }] })}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {editing.poc_contacts.map((p, i) => (
                    <div key={i} className="grid grid-cols-[1fr_9rem_9rem_auto] items-center gap-2">
                      {(['name', 'phone', 'role'] as const).map((k) => (
                        <Input
                          key={k}
                          aria-label={`Contact ${k}`}
                          value={p[k]}
                          placeholder={k === 'name' ? 'Name' : k === 'phone' ? 'Phone' : 'Role'}
                          onChange={(e) =>
                            setEditing({ ...editing, poc_contacts: editing.poc_contacts.map((c, j) => (j === i ? { ...c, [k]: e.target.value } : c)) })
                          }
                        />
                      ))}
                      <button
                        type="button"
                        aria-label="Remove contact"
                        onClick={() => setEditing({ ...editing, poc_contacts: editing.poc_contacts.filter((_, j) => j !== i) })}
                        className="rounded-full p-2 text-muted hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {editing.poc_contacts.length === 0 && <p className="text-xs text-muted">No contacts added.</p>}
                </div>
              </div>

              {!isCoordinator && (
              <Field
                label="Assigned Coordinators"
                htmlFor="ev-coordinators"
                optional
                hint={
                  isCoordinator
                    ? 'Locked to your coordinator account. Privileged admins can assign additional coordinators.'
                    : 'Comma-separated coordinator email addresses'
                }
                className="sm:col-span-2"
              >
                <Input
                  id="ev-coordinators"
                  disabled={isCoordinator}
                  value={editing.coordinatorsText}
                  onChange={(e) => setEditing({ ...editing, coordinatorsText: e.target.value })}
                  placeholder="coord1@bmsce.ac.in, coord2@bmsce.ac.in"
                />
              </Field>
              )}
            </div>

            {!isCoordinator && (
            <div className="flex flex-wrap gap-6 pt-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={editing.is_ieee_week}
                  onChange={(e) => setEditing({ ...editing, is_ieee_week: e.target.checked })}
                  className="h-4 w-4 rounded border-line text-brand-orange focus:ring-brand-orange"
                />
                IEEE Week Event
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={editing.is_featured}
                  onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
                  className="h-4 w-4 rounded border-line text-brand-orange focus:ring-brand-orange"
                />
                Featured Event
              </label>
            </div>
            )}

            <div className="flex justify-end gap-3 border-t border-line pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditing(null)}
                className="btn border border-line bg-white text-ink hover:bg-paper"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn btn-dark">
                {saving && <Spinner />}
                {editing.isNew ? 'Create Event' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Registrations Modal */}
      {regEvent && (
        <Modal
          title={`Registrations: ${regEvent.title}`}
          onClose={() => setRegEvent(null)}
          wide
        >
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-paper p-3.5">
                <p className="text-[11px] font-medium text-muted">Registrations</p>
                <p className="mt-1 text-xl font-bold text-ink">{regStats.count}</p>
              </div>
              <div className="rounded-2xl bg-paper p-3.5">
                <p className="text-[11px] font-medium text-muted">Participants</p>
                <p className="mt-1 text-xl font-bold text-ink">{regStats.totalParticipants}</p>
              </div>
              <div className="rounded-2xl bg-paper p-3.5">
                <p className="text-[11px] font-medium text-muted">Total Collected</p>
                <p className="mt-1 text-xl font-bold text-ink">₹{regStats.totalCollected}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <Input
                  icon={Search}
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  placeholder="Search by name, USN, email, phone, or reference..."
                />
              </div>
              <button
                type="button"
                disabled={registrations.length === 0}
                onClick={exportRegistrationsCsv}
                className="btn border border-line bg-white text-ink hover:bg-paper disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
            </div>

            {regError && <Alert tone="error">{regError}</Alert>}

            {regLoading ? (
              <div className="flex justify-center py-10">
                <Spinner className="h-6 w-6 text-brand-orange" />
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="rounded-2xl bg-paper p-8 text-center text-sm text-muted">
                No registrations found for this event.
              </div>
            ) : (
              <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
                {filteredRegistrations.map((reg) => {
                  const membersText = formatTeamMembers(reg.team_members);
                  return (
                    <div
                      key={reg.id}
                      className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-ink">{reg.full_name}</p>
                          <span className="rounded-md bg-paper px-2 py-0.5 font-mono text-[11px] text-ink-soft">
                            {reg.registration_reference}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            ₹{reg.amount_paid}
                          </span>
                          {reg.is_ieee_member && (
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-brand-sky">
                              IEEE Member
                            </span>
                          )}
                          {reg.ieee_member_id && (
                            <span className="rounded-md bg-paper px-2 py-0.5 font-mono text-[11px] text-ink-soft">
                              IEEE ID: {reg.ieee_member_id}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted">
                          {reg.usn} · {reg.email} · {reg.phone}
                        </p>
                        <p className="text-xs text-ink-soft">
                          Team size: <strong>{reg.team_size}</strong>
                          {membersText && ` · Members: ${membersText}`}
                        </p>
                        <p className="text-[11px] text-muted">
                          Registered {formatDateTime(reg.created_at)}
                        </p>
                      </div>

                      {reg.payment_screenshot_url && (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(reg.payment_screenshot_url!)}
                          className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-paper"
                          title="View payment screenshot"
                        >
                          <img
                            src={reg.payment_screenshot_url}
                            alt={`Payment proof for ${reg.full_name}`}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute inset-0 flex items-center justify-center bg-ink/40 opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-4 w-4 text-white" />
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Payment Screenshot Lightbox */}
      {lightboxUrl && (
        <Modal title="Payment Screenshot" onClose={() => setLightboxUrl(null)} wide>
          <div className="flex flex-col items-center gap-4">
            <img
              src={lightboxUrl}
              alt="Payment screenshot"
              className="max-h-[70vh] w-auto rounded-2xl border border-line object-contain"
            />
            <a
              href={lightboxUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-brand-sky hover:underline"
            >
              Open original in new tab
            </a>
          </div>
        </Modal>
      )}
    </div>
  );
}
