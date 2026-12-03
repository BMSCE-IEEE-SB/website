'use client';

import { usePathname } from 'next/navigation';
import { motion, useScroll, useSpring } from 'motion/react';

export default function ScrollProgress() {
  const pathname = usePathname();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  if (pathname?.startsWith('/ieee-week') || pathname?.startsWith('/register-week')) return null;
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[80] h-[3px] origin-left bg-gradient-to-r from-brand-orange via-brand-orange to-brand-sky"
      style={{ scaleX }}
    />
  );
}
