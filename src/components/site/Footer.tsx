'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BRANCH, chapters, contactInfo, socialLinks } from '@/data/site';
import SocialIcon from './SocialIcon';
import { BrandDots } from './BrandShapes';
import { REGISTRATION_ONLY_MODE } from '@/config/temporary-launch';
import { primaryJoinCta } from '@/config/membership';
import { loadDriveStatus } from '@/lib/pricing';
import { useSession } from '@/lib/useSession';

export default function Footer() {
  const [driveOpen, setDriveOpen] = useState(false);
  const { user } = useSession();
  const [isLocalhost] = useState(() => {
    if (typeof window === 'undefined') return false;
    const h = window.location.hostname;
    return h === 'localhost' || h === '127.0.0.1' || h === '::1';
  });

  useEffect(() => {
    let alive = true;
    loadDriveStatus()
      .then((status) => {
        if (alive) setDriveOpen(status);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const isRestricted = REGISTRATION_ONLY_MODE && !isLocalhost;

  const columns = [
    {
      title: 'Explore',
      links: [
        { label: isRestricted ? 'About (Coming soon)' : 'About', href: isRestricted ? '/membership/register' : '/#about' },
        { label: 'IEEE Bangalore Section', href: 'https://ieeebangalore.org/' },
        { label: isRestricted ? 'Team (Coming soon)' : 'Team', href: isRestricted ? '/membership/register' : '/#team' },
        { label: isRestricted ? 'Contact (Coming soon)' : 'Contact', href: isRestricted ? '/membership/register' : '/#contact' },
      ],
    },
    {
      title: 'Chapters',
      links: chapters.map((c) => ({
        label: isRestricted ? `${c.short} (Coming soon)` : c.name,
        href: isRestricted ? '/membership/register' : `/chapters/${c.slug}`,
      })),
    },
    {
      title: 'Membership',
      links: [
        driveOpen
          ? { label: 'Become a member', href: '/membership/register' }
          : { label: primaryJoinCta(driveOpen).label, href: primaryJoinCta(driveOpen).href },
        { label: 'Member portal', href: user ? '/account' : '/login' },
        { label: 'Privacy policy', href: '/privacy' },
        { label: 'Terms of use', href: '/terms' },
        { label: 'Refund policy', href: '/refund' },
      ],
    },
  ];
  return (
    <footer className="relative overflow-hidden bg-night text-white/70">
      <div className="container-page pt-20 pb-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="inline-flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
              <Image src="/brand/college-logo.png" alt="B.M.S. College of Engineering" width={2132} height={2132} className="h-10 w-10 object-contain" />
              <Image src="/brand/logo.png" alt="BMSCE IEEE" width={816} height={334} className="h-9 w-auto" />
            </div>
            <p className="mt-6 max-w-sm text-sm leading-relaxed">
              The IEEE Student Branch of {BRANCH.college}, Bengaluru. {BRANCH.region} · {BRANCH.section}.
            </p>
            <div className="mt-6 space-y-1.5 text-sm">
              <a href={`mailto:${contactInfo.email}`} className="block hover:text-white">{contactInfo.email}</a>
              <a href={`tel:${contactInfo.phone.replace(/\s/g, '')}`} className="block hover:text-white">{contactInfo.phone}</a>
              <p>{contactInfo.address}</p>
            </div>
            <div className="mt-6 flex items-center gap-2">
              {socialLinks.map((s) => (
                <a key={s.key} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-white/70 transition-all hover:-translate-y-0.5 hover:bg-brand-orange hover:text-white">
                  <SocialIcon name={s.key} />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-8">
            {columns.map((col) => (
              <div key={col.title}>
                <h3 className="text-sm font-semibold text-white">{col.title}</h3>
                <ul className="mt-4 space-y-3 text-sm">
                  {col.links.map((l) => {
                    const isExternal = l.href.startsWith('http');
                    return (
                      <li key={l.label}>
                        <Link
                          href={l.href}
                          target={isExternal ? '_blank' : undefined}
                          rel={isExternal ? 'noopener noreferrer' : undefined}
                          className="transition-colors hover:text-white"
                        >
                          {l.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <p aria-hidden className="display mt-20 text-center text-[13vw] leading-[0.8] whitespace-nowrap text-white/[0.05] select-none xl:text-[11rem]">
          BMSCE IEEE
        </p>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs sm:flex-row sm:items-center">
          <p className="flex items-center gap-3">
            <BrandDots /> © {new Date().getFullYear()} {BRANCH.name}. Operates under IEEE bylaws.
          </p>
        </div>
      </div>
    </footer>
  );
}
