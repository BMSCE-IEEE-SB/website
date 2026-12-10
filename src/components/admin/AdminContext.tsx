'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getAdminUser, type Order } from '@/lib/auth';
import { canModifyMembership, computeFlags, fetchOrders, type AdminIdentity, type Flag } from '@/lib/admin';
import { adminFetch } from '@/lib/admin-api';
import { isDemoMode } from '@/lib/supabase';
import { loadPricing, type Pricing } from '@/lib/pricing';

type Ctx = {
  admin: AdminIdentity;
  orders: Order[];
  pricing: Pricing | null;
  flags: Map<string, Flag[]>;
  pendingCorrections: number;
  error: string;
  reload: () => Promise<void>;
  toast: (tone: 'success' | 'error' | 'info', text: string) => void;
};

const AdminCtx = createContext<Ctx | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminCtx);
  if (!ctx) throw new Error('useAdmin must be used inside the admin portal');
  return ctx;
}

export function AdminProvider({ children, onToast }: { children: React.ReactNode; onToast: Ctx['toast'] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [pendingCorrections, setPendingCorrections] = useState(0);
  const [error, setError] = useState('');

  const loadDataFor = useCallback(async (role?: string) => {
    try {
      const isCoordinator = role?.toLowerCase() === 'event-coordinator';
      const [o, p] = await Promise.all([
        isCoordinator ? Promise.resolve([]) : fetchOrders(),
        loadPricing().catch(() => null),
      ]);
      setOrders(o);
      setPricing(p);
      setError('');
    } catch (err) {
      setError((err as Error).message);
    }
    // Pending correction count for the nav badge. Skip roles that cannot
    // review corrections (SAC / event-coordinator) to avoid 403 noise.
    if (!canModifyMembership({ id: '', email: '', role })) {
      setPendingCorrections(0);
      return;
    }
    try {
      if (isDemoMode()) {
        const raw = localStorage.getItem('bmsce_demo_edit_requests');
        const all = (raw ? JSON.parse(raw) : {}) as Record<string, { status?: string }[]>;
        setPendingCorrections(Object.values(all).flat().filter((r) => r.status === 'pending').length);
      } else {
        const res = await adminFetch('/api/admin/edit-requests').catch(() => null);
        if (res?.ok) {
          const body = await res.json().catch(() => null);
          const list = (body?.requests ?? []) as { status?: string }[];
          setPendingCorrections(list.filter((r) => r.status === 'pending').length);
        }
      }
    } catch {}
  }, []);

  const reload = useCallback(async () => {
    await loadDataFor(admin?.role);
  }, [admin?.role, loadDataFor]);

  useEffect(() => {
    let alive = true;
    getAdminUser()
      .catch(() => null)
      .then(async (a) => {
        if (!alive) return;
        if (!a) {
          router.replace(`/admin/login?next=${encodeURIComponent(pathname ?? '/admin')}`);
          return;
        }
        await loadDataFor(a.role);
        if (alive) setAdmin({ id: a.id, email: a.email, role: a.role });
      });
    return () => {
      alive = false;
    };
    // Only on first mount: navigating inside the portal keeps the session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flags = useMemo(() => computeFlags(orders, pricing), [orders, pricing]);

  if (!admin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-orange border-t-transparent" />
      </div>
    );
  }

  return <AdminCtx.Provider value={{ admin, orders, pricing, flags, pendingCorrections, error, reload, toast: onToast }}>{children}</AdminCtx.Provider>;
}
