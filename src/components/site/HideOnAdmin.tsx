'use client';

import { usePathname } from 'next/navigation';

/** Renders children everywhere except inside the admin portal. */
export default function HideOnAdmin({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname?.startsWith('/admin') || pathname?.startsWith('/ieee-week') || pathname?.startsWith('/register-week') ? null : <>{children}</>;
}
