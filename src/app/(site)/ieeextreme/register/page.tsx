import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Trophy } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Registrations closed — IEEEXtreme 20.0',
  description: 'Team registrations for IEEEXtreme 20.0 at BMSCE are closed.',
};

// IEEEXtreme 20.0 team registration has ended. The info pages stay up for
// reference, but no new teams can be registered (the register API also
// rejects everything). The old multi-step form was removed on purpose:
// unreachable code that accepts signups is exactly how a closed event
// quietly reopens.
export default function XtremeRegisterClosedPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-orange/10 text-brand-orange">
        <Trophy className="h-8 w-8" />
      </span>
      <h1 className="mt-6 text-3xl font-bold text-ink sm:text-4xl">Registrations are closed</h1>
      <p className="mt-4 max-w-md leading-relaxed text-ink-soft">
        Team registrations for IEEEXtreme 20.0 at BMSCE IEEE have ended. Teams that already
        registered can still view their details in the member portal.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/ieeextreme" className="btn btn-ghost btn-lg">
          <ArrowLeft className="h-4 w-4" /> About IEEEXtreme 20.0
        </Link>
        <Link href="/account" className="btn btn-primary btn-lg">
          Go to my portal
        </Link>
      </div>
    </main>
  );
}
