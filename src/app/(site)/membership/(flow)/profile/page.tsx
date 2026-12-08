'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Hash, Lock, Phone, User } from 'lucide-react';
import { isDemoMode, supabase } from '@/lib/supabase';
import { getCurrentUser, getLocalOrdersForUser, getLocalProfile, saveLocalProfile, type SessionUser, type UserProfile } from '@/lib/auth';
import { Alert, Field, Input, PageLoader, Select, Spinner } from '@/components/ui/form';
import DemoNotice from '@/components/membership/DemoNotice';
import { errorMessage } from '@/lib/utils';
import { departmentName, departments, pgDepartments } from '@/data/site';
import { CART_KEYS } from '@/lib/cart';
import { PROGRAM_LABELS, loadDriveStatus, type Program } from '@/lib/pricing';
import { cn } from '@/lib/utils';

type Form = Omit<UserProfile, 'id' | 'email'>;
const empty: Form = {
  first_name: '',
  last_name: '',
  usn: '',
  department: '',
  year_of_study: '',
  phone: '',
  ieee_member_id: '',
  program: 'UG',
};

export default function ProfilePage() {
  const router = useRouter();
  const demo = isDemoMode();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [form, setForm] = useState<Form>(empty);
  // Once a profile is saved it locks: members cannot edit it directly.
  // Corrections go through an admin-approved request from the portal instead.
  const [lockedProfile, setLockedProfile] = useState<UserProfile | null>(null);
  // Whether the user already has a submitted order and whether the drive is
  // open — decides if the locked view offers "Continue to chapters".
  const [hasOrder, setHasOrder] = useState(false);
  const [driveOpen, setDriveOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  useEffect(() => {
    let alive = true;

    (async () => {
      const active = await getCurrentUser().catch(() => null);
      if (!alive) return;
      if (!active) {
        router.replace('/membership/register');
        return;
      }
      setUser(active);

      let existing: UserProfile | null = null;
      if (demo) {
        existing = getLocalProfile(active.id);
      } else {
        const { data } = await supabase.from('profiles').select('*').eq('id', active.id).maybeSingle();
        existing = data;
      }
      if (alive && existing) {
        // Profile already saved: it is locked. Show it read-only instead of
        // the form — even when the drive is closed, so members can always
        // view (but not change) their details.
        setLockedProfile(existing);
        try {
          const [orderFound, open] = await Promise.all([
            demo
              ? Promise.resolve(getLocalOrdersForUser(active.id).length > 0)
              : supabase.from('orders').select('id').eq('user_id', active.id).limit(1).then((r) => Boolean(r.data?.length)),
            loadDriveStatus().catch(() => false),
          ]);
          if (alive) {
            setHasOrder(orderFound);
            setDriveOpen(open);
          }
        } catch {}
        if (alive) setIsLoading(false);
        return;
      }

      // No saved profile yet: the editable first fill only exists while the
      // drive is open (closed drive sends new users to plain account signup).
      const open = await loadDriveStatus();
      if (!alive) return;
      if (!open) {
        router.replace('/membership/register');
        return;
      }
      if (alive) setIsLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [router, demo]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError('');

    const cleanDigits = (form.phone || '').replace(/\D/g, '');
    if (cleanDigits.length !== 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    setIsSubmitting(true);

    const program = form.program === 'PG' ? 'PG' : 'UG';
    const profile: UserProfile = {
      id: user.id,
      email: user.email,
      first_name: form.first_name?.trim(),
      last_name: form.last_name?.trim() || undefined,
      usn: form.usn?.trim().toUpperCase(),
      department: form.department,
      year_of_study: form.year_of_study,
      phone: form.phone?.trim(),
      ieee_member_id: form.ieee_member_id?.trim() || undefined,
      program,
    };

    try {
      if (demo) {
        saveLocalProfile(profile);
      } else {
        const { error: dbError } = await supabase.from('profiles').upsert(profile);
        if (dbError) throw dbError;
      }
      try {
        sessionStorage.setItem(CART_KEYS.program, program);
      } catch {}
      router.push('/membership/chapters');
    } catch (err) {
      setError(errorMessage(err, 'Could not save your details. Please try again.'));
      setIsSubmitting(false);
    }
  }

  if (isLoading) return <PageLoader />;

  if (lockedProfile) {
    const deptLabel = lockedProfile.department ? departmentName(lockedProfile.department) : '';
    const rows: Array<[string, string | undefined]> = [
      ['Name', [lockedProfile.first_name, lockedProfile.last_name].filter(Boolean).join(' ')],
      ['USN', lockedProfile.usn],
      ['Department', lockedProfile.department ? (deptLabel !== lockedProfile.department ? `${lockedProfile.department} — ${deptLabel}` : lockedProfile.department) : undefined],
      ['Program', lockedProfile.program ? PROGRAM_LABELS[lockedProfile.program === 'PG' ? 'PG' : 'UG'] : undefined],
      ['Year of study', lockedProfile.year_of_study],
      ['Phone', lockedProfile.phone],
      ['IEEE member ID', lockedProfile.ieee_member_id],
    ];
    return (
      <div className="mx-auto max-w-2xl">
        <div className="panel space-y-6 p-6 sm:p-10">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-brand-navy">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-ink">Your details are locked</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Once your profile is saved it can&apos;t be edited directly, so your membership record stays correct.
                If something is wrong, send a correction request from your portal — an admin will review it and apply the change.
              </p>
            </div>
          </div>
          <dl className="space-y-4 border-t border-line pt-6 text-sm">
            {rows.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-6">
                <dt className="shrink-0 text-muted">{k}</dt>
                <dd className="text-right font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row">
            {!hasOrder && driveOpen && (
              <Link href="/membership/chapters" className="btn btn-primary btn-lg flex-1">
                Continue to chapters <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <Link href="/account?correction=1" className={`btn ${hasOrder || !driveOpen ? 'btn-primary' : 'btn-ghost'} btn-lg flex-1`}>
              Request a correction <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/account" className="btn btn-ghost btn-lg flex-1">Back to my portal</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[1fr_380px]">
      <div className="lg:order-2 lg:sticky lg:top-24">
        <div className="panel p-6 sm:p-8">
          <span className="text-xs font-semibold tracking-wider text-brand-orange uppercase">Step 2 of 4</span>
          <h2 className="mt-2 text-2xl font-bold text-ink">Academic details</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            We use your USN, department, and contact info to verify your enrollment with BMSCE and register your profile on the IEEE global roster.
          </p>
          <div className="mt-6 space-y-3.5 border-t border-line pt-5 text-xs text-muted">
            <div className="flex items-start gap-2.5">
              <span className="font-bold text-brand-orange">✓</span>
              <span>Your name should match your official college records.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="font-bold text-brand-orange">✓</span>
              <span>Phone number is used for chapter announcements and payment verification.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="font-bold text-brand-orange">✓</span>
              <span>Existing members renewing can enter their 8-digit IEEE Member ID.</span>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="panel space-y-6 p-6 sm:p-10 lg:order-1">
        <p className="text-sm text-muted">
          Signed in as <span className="font-medium text-ink">{user?.email}</span>
        </p>

        <div>
          <span id="program-label" className="field-label">Program</span>
          <div role="radiogroup" aria-labelledby="program-label" className="mt-2 grid grid-cols-2 gap-3">
            {(['UG', 'PG'] as const).map((p: Program) => {
              const active = (form.program ?? 'UG') === p;
              return (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    setForm((f) => {
                      // Years and departments differ per program: keep selections only if still valid.
                      const validYears = p === 'PG' ? ['1', '2'] : ['1', '2', '3', '4'];
                      const validDepts = (p === 'PG' ? pgDepartments : departments).map(([c]) => c);
                      return {
                        ...f,
                        program: p,
                        year_of_study: validYears.includes(f.year_of_study ?? '') ? f.year_of_study : '',
                        department: validDepts.includes(f.department ?? '') ? f.department : '',
                      };
                    })
                  }
                  className={cn(
                    'rounded-2xl px-4 py-3.5 text-center transition-all',
                    active
                      ? 'bg-brand-navy text-white shadow-md shadow-brand-navy/25'
                      : 'bg-paper text-ink hover:bg-line/70'
                  )}
                >
                  <span className="block text-sm font-bold">{PROGRAM_LABELS[p]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="First name" htmlFor="first_name" required hint="As it should appear on your IEEE membership.">
            <Input id="first_name" icon={User} required autoComplete="given-name" value={form.first_name} onChange={set('first_name')} placeholder="Aditya" />
          </Field>
          <Field label="Last name" htmlFor="last_name" optional hint="Family name / surname.">
            <Input id="last_name" autoComplete="family-name" value={form.last_name} onChange={set('last_name')} placeholder="Sharma" />
          </Field>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="USN" htmlFor="usn" required>
            <Input
              id="usn"
              icon={Hash}
              required
              value={form.usn}
              onChange={set('usn')}
              placeholder="1BM23CS001"
              className="uppercase"
              pattern="[0-9][A-Za-z]{2}[0-9]{2}[A-Za-z]{2,4}[0-9]{3}"
              title="Enter your USN, for example 1BM23CS001"
            />
          </Field>
          <Field label="Year of study" htmlFor="year" required>
            <Select id="year" required value={form.year_of_study} onChange={set('year_of_study')}>
              <option value="">Select year</option>
              {(form.program ?? 'UG') === 'UG' ? (
                <>
                  <option value="1">1st year</option>
                  <option value="2">2nd year</option>
                  <option value="3">3rd year</option>
                  <option value="4">4th year</option>
                </>
              ) : (
                <>
                  <option value="1">1st year</option>
                  <option value="2">2nd year</option>
                </>
              )}
            </Select>
          </Field>
        </div>

        <Field label={(form.program ?? 'UG') === 'PG' ? 'PG program' : 'Department'} htmlFor="department" required>
          <Select id="department" required value={form.department} onChange={set('department')}>
            <option value="">{(form.program ?? 'UG') === 'PG' ? 'Select program' : 'Select department'}</option>
            {((form.program ?? 'UG') === 'PG' ? pgDepartments : departments).map(([code, name]) => (
              <option key={code} value={code}>{name}</option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Phone number" htmlFor="phone" required hint="Used for chapter updates and receipt confirmation.">
            <Input id="phone" icon={Phone} type="tel" required autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" pattern="[+0-9 ()-]{10,16}" title="Enter a valid phone number" />
          </Field>
          <Field label="Existing IEEE member ID" htmlFor="ieee_id" optional hint="If you are renewing.">
            <Input id="ieee_id" inputMode="numeric" value={form.ieee_member_id} onChange={set('ieee_member_id')} placeholder="98765432" />
          </Field>
        </div>

        {demo && (
          <DemoNotice>
            Demo mode.{' '}
            <button
              type="button"
              className="font-semibold underline underline-offset-2"
              onClick={() =>
                setForm({
                  first_name: 'Aditya',
                  last_name: 'Sharma',
                  usn: '1BM23CS012',
                  department: 'CSE',
                  year_of_study: '2',
                  phone: '+91 98765 43210',
                  ieee_member_id: '',
                  program: 'UG',
                })
              }
            >
              Fill in sample details
            </button>
          </DemoNotice>
        )}

        {error && <Alert tone="error">{error}</Alert>}

        <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-lg w-full">
          {isSubmitting && <Spinner />}
          Continue to chapters
          {!isSubmitting && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
}
