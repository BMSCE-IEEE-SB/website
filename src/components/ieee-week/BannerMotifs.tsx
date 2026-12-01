import React from 'react';

export function BannerWaveDivider({
  className = '',
  variant = 'crimson-to-spruce',
}: {
  className?: string;
  variant?: 'crimson-to-spruce' | 'gold-accent' | 'light-section';
}) {
  const strokePrimary =
    variant === 'light-section' ? '#905101' : '#F6B32B';
  const strokeSecondary =
    variant === 'light-section' ? '#1C5135' : '#F9EED3';
  const fillAccent =
    variant === 'crimson-to-spruce'
      ? '#1C5135'
      : variant === 'light-section'
        ? '#540228'
        : '#905101';

  return (
    <svg
      className={`pointer-events-none block h-6 w-full overflow-visible ${className}`}
      viewBox="0 0 600 32"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M 0 18 Q 75 4 150 18 T 300 18 T 450 18 T 600 18"
        fill="none"
        stroke={strokePrimary}
        strokeWidth="1.8"
        strokeOpacity="0.85"
      />
      <path
        d="M 40 24 Q 150 10 300 22 T 560 20"
        fill="none"
        stroke={strokeSecondary}
        strokeWidth="0.9"
        strokeOpacity="0.35"
      />
      <polygon
        points="300,11 307,18 300,25 293,18"
        fill={fillAccent}
        stroke={strokePrimary}
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function BannerCloudBank({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`pointer-events-none block h-full w-full ${className}`}
      viewBox="0 0 1440 220"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {/* Back Crimson-Brown Mist Wave */}
      <path
        d="M0,165 C180,105 320,185 520,130 C700,80 860,165 1060,120 C1230,82 1350,135 1440,110 L1440,220 L0,220 Z"
        fill="#905101"
        fillOpacity="0.38"
      />
      {/* Mid Dark Spruce Cloud Silhouette */}
      <path
        d="M0,185 C120,130 250,145 360,175 C470,115 620,125 740,170 C870,110 1020,130 1140,168 C1260,115 1370,135 1440,158 L1440,220 L0,220 Z"
        fill="#1C5135"
        fillOpacity="0.92"
        stroke="#F6B32B"
        strokeWidth="2"
        strokeOpacity="0.7"
      />
      {/* Foreground Sunflower Gold Flowing Wave Trim */}
      <path
        d="M0,202 C160,168 310,208 490,182 C670,156 820,204 1010,176 C1180,150 1320,188 1440,172 L1440,220 L0,220 Z"
        fill="#540228"
        fillOpacity="0.95"
        stroke="#F6B32B"
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />
    </svg>
  );
}
