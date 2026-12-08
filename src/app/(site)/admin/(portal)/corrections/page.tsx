'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useAdmin } from '@/components/admin/AdminContext';
import { adminFetch } from '@/lib/admin-api';
import { isDemoMode } from '@/lib/supabase';
import { getLocalProfile, saveLocalProfile, type UserProfile } from '@/lib/auth';
import { FIELD_LABELS, type EditableProfileField } from '@/lib/profile-edit';
import { Alert, Field, Input, Modal, Spinner } from '@/components/ui/form';
import { formatDateTime } from '@/lib/utils';

type EditRequestRow = {
  id: string;
  user_id: string;
  field: EditableProfileField;
  current_value: string | null;
  requested_value: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null;
  decided_by_email: string | null;
  decided_at: string | null;
  created_at: string;
  profiles?: { first_name: string | null; last_name: string | null; email: string | null; usn: string | null } | null;
};

const DEMO_REQUESTS_KEY = 'bmsce_demo_edit_requests';

export default function CorrectionsPage() {
  const { reload, toast } = useAdmin();
  const demo = isDemoMode();
  const [requests, setRequests] = useState<EditRequestRow[] | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deciding, setDeciding] = useState<{ row: EditRequestRow; action: 'approve' | 'reject' } | null>(null);
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setError('');
    if (demo) {
      try {
        const raw = localStorage.getItem(DEMO_REQUESTS_KEY);
        const all = (raw ? JSON.parse(raw) : {}) as Record<string, EditRequestRow[]>;
        const rows = Object.values(all).flat();
        setRequests(rows);
      } catch {
        setRequests([]);
      }
      return;
    }
    const res = await adminFetch('/api/admin/edit-requests').catch(() => null);
    if (!res?.ok) {
      setError('Correction requests could not be loaded.');
      setRequests([]);
      return;
    }
    const body = await res.json().catch(() => null);
    setRequests(body?.requests ?? []);
  }, [demo]);

  // load() only sets state after its first await (demo branch reads storage synchronously, same as /account).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  async function decide(action: 'approve' | 'reject') {
    if (!deciding) return;
    const row = deciding.row;
    setBusyId(row.id);
    try {
      if (demo) {
        const raw = localStorage.getItem(DEMO_REQUESTS_KEY);
        const all = (raw ? JSON.parse(raw) : {}) as Record<string, EditRequestRow[]>;
        const list = all[row.user_id] ?? [];
        const updated = list.map((r) => r.id === row.id
          ? { ...r, status: action === 'approve' ? 'approved' as const : 'rejected' as const, admin_note: note.trim() || null, decided_at: new Date().toISOString() }
          : r);
        all[row.user_id] = updated;
        localStorage.setItem(DEMO_REQUESTS_KEY, JSON.stringify(all));
        if (action === 'approve') {
          const p = getLocalProfile(row.user_id) as (UserProfile & Record<string, unknown>) | null;
          if (p) saveLocalProfile({ ...p, [row.field]: row.requested_value } as UserProfile);
        }
      } else {
        const res = await adminFetch('/api/admin/edit-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: row.id, action, note: note.trim() || undefined }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || 'The request could not be updated.');
      }
      toast('success', action === 'approve' ? 'Correction applied to the member profile.' : 'Request rejected with note.');
      setDeciding(null);
      setNote('');
      await Promise.all([load(), reload()]);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusyId(null);
    }
  }

  const pending = (requests ?? []).filter((r) => r.status === 'pending');
  const decided = (requests ?? []).filter((r) => r.status !== 'pending');

  const renderRow = (r: EditRequestRow) => (
    <li key={r.id} className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink">
            {FIELD_LABELS[r.field]}{' — '}
            <span className="text-muted line-through">{r.current_value || '—'}</span>{' → '}
            <span className="text-brand-navy">{r.requested_value}</span>
          </p>
          <p className="mt-1 text-xs text-muted">
            {r.profiles?.email ?? r.user_id} · {formatDateTime(r.created_at)}
          </p>
          <p className="mt-2 text-sm text-ink-soft">“{r.reason}”</p>
          {r.status !== 'pending' && (
            <p className="mt-2 text-xs text-muted">
              {r.status === 'approved' ? 'Approved' : 'Rejected'} by {r.decided_by_email ?? 'admin'}{r.decided_at ? ` · ${formatDateTime(r.decided_at)}` : ''}
              {r.admin_note ? ` — “${r.admin_note}”` : ''}
            </p>
          )}
        </div>
        {r.status === 'pending' && (
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              disabled={busyId === r.id}
              onClick={() => { setDeciding({ row: r, action: 'approve' }); setNote(''); }}
              className="btn btn-primary"
            >
              <Check className="h-4 w-4" /> Approve &amp; apply
            </button>
            <button
              type="button"
              disabled={busyId === r.id}
              onClick={() => { setDeciding({ row: r, action: 'reject' }); setNote(''); }}
              className="btn btn-ghost"
            >
              <X className="h-4 w-4" /> Reject
            </button>
          </div>
        )}
      </div>
    </li>
  );

  return (
    <div>
      <h1 className="text-3xl font-bold text-ink">Profile correction requests</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Members can&apos;t edit their details themselves. Approve to apply the change to their profile, or reject with a note explaining why.
      </p>

      {error && <Alert tone="error" className="mt-6">{error}</Alert>}
      {demo && (
        <Alert tone="info" className="mt-6">
          Demo mode: requests you submit from a member account in this browser appear here.
        </Alert>
      )}

      {!requests ? (
        <div className="mt-10 flex justify-center"><Spinner /></div>
      ) : (
        <>
          <h2 className="mt-8 text-lg font-bold text-ink">Waiting for review ({pending.length})</h2>
          {pending.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Nothing waiting. New member requests will show up here.</p>
          ) : (
            <ul className="mt-4 space-y-4">{pending.map(renderRow)}</ul>
          )}

          <h2 className="mt-10 text-lg font-bold text-ink">Decided ({decided.length})</h2>
          {decided.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No decisions yet.</p>
          ) : (
            <ul className="mt-4 space-y-4">{decided.map(renderRow)}</ul>
          )}
        </>
      )}

      {deciding && (
        <Modal
          title={deciding.action === 'approve' ? 'Approve this correction?' : 'Reject this correction?'}
          onClose={() => setDeciding(null)}
        >
          <p className="mb-5 text-sm text-muted">
            {deciding.action === 'approve'
              ? `${FIELD_LABELS[deciding.row.field]} will change from “${deciding.row.current_value || '—'}” to “${deciding.row.requested_value}” on the member's profile.`
              : 'The member keeps their current details and sees your note.'}
          </p>
          <form
            onSubmit={(e) => { e.preventDefault(); decide(deciding.action); }}
            className="space-y-5"
          >
            <Field label={deciding.action === 'approve' ? 'Note (optional)' : 'Note for the member (required)'} htmlFor="decision-note">
              <Input
                id="decision-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={deciding.action === 'approve' ? 'e.g. Verified against your college ID' : 'Explain what they should do instead'}
                required={deciding.action === 'reject'}
              />
            </Field>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setDeciding(null)} className="btn btn-ghost">Cancel</button>
              <button type="submit" disabled={busyId === deciding.row.id} className="btn btn-primary">
                {busyId === deciding.row.id && <Spinner />}
                {deciding.action === 'approve' ? 'Approve & apply' : 'Reject request'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
