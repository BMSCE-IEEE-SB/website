import type { Metadata } from 'next';
import { Cinzel_Decorative, EB_Garamond, Playfair_Display } from 'next/font/google';
import localFont from 'next/font/local';

const hamston = localFont({
  src: './Hamston.ttf',
  variable: '--font-hamston',
  display: 'swap',
});

const coinage = localFont({
  src: './CoinageCapsKrugerGray.ttf',
  variable: '--font-coinage',
  display: 'swap',
});

const cinzel = Cinzel_Decorative({
  subsets: ['latin'],
  weight: ['700', '900'],
  variable: '--font-cinzel',
  display: 'swap',
});

const garamond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-garamond',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['italic'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    absolute: 'IEEE Week 2026 — The Green Paradigm | BMSCE IEEE SB',
  },
  description:
    'IEEE Week 2026 — The Green Paradigm by BMSCE IEEE Student Branch. Five days of keynotes, hackathons, clean-tech workshops, and sustainable engineering.',
};

export default function IeeeWeekLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${cinzel.variable} ${garamond.variable} ${hamston.variable} ${coinage.variable} ${playfair.variable} ieee-week-root relative min-h-dvh overflow-hidden bg-[#540228] bg-gradient-to-b from-[#540228] to-[#470222] text-[#F9EED3]`}
    >
      {/* SVG Turbulence Filter for Organic Wet-Ink Edges on Hanko Stamps & Brush Dividers */}
      <svg
        width="0"
        height="0"
        className="pointer-events-none absolute h-0 w-0 overflow-hidden"
        aria-hidden="true"
      >
        <defs>
          <filter
            id="ink-rough"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.035"
              numOctaves={3}
              seed={7}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={6}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
      {children}
    </div>
  );
}
