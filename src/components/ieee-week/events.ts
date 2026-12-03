import type { FlexCarouselItem } from '@/components/reactbits/FlexCarousel';

export interface IeeeWeekEvent {
  id: string;
  index: number;
  day: string;
  date: string;
  venue: string;
  track: string;
  title: string;
  subtitle: string;
  tagline: string;
  accent: string;
  /** Drop your real poster path here (e.g. '/posters/01-hacktrail.jpg') to replace the generated poster */
  posterSrc: string;
}

export interface IeeeWeekPosterItem extends FlexCarouselItem {
  id: string;
  index: number;
  track: string;
  day: string;
  date: string;
  venue: string;
  event: IeeeWeekEvent;
}

export const IEEE_EVENTS_13: IeeeWeekEvent[] = [
  {
    id: 'cs',
    index: 0,
    day: 'Day 2',
    date: 'Dec 11',
    venue: 'PJ Block Labs',
    track: 'IEEE Computer Society',
    title: 'HackTrail 2.0 & Green Compute',
    subtitle: 'Day 2 · Dec 11 · PJ Block Labs · IEEE Computer Society',
    tagline: '24-hour sustainable software & green cloud buildathon',
    accent: '#f4c44e',
    posterSrc: '',
  },
  {
    id: 'comsoc',
    index: 1,
    day: 'Day 4',
    date: 'Dec 13',
    venue: 'Seminar Hall 1',
    track: 'IEEE ComSoc',
    title: '6G & Quantum Mesh Lab',
    subtitle: 'Day 4 · Dec 13 · Seminar Hall 1 · IEEE ComSoc',
    tagline: 'Next-gen RF, optical links & resilient mesh networking',
    accent: '#38bdf8',
    posterSrc: '',
  },
  {
    id: 'acm',
    index: 2,
    day: 'Day 2',
    date: 'Dec 11',
    venue: 'Innovation Lab',
    track: 'BMSCE ACM / AI Club',
    title: 'Edge AI Systems Sprint',
    subtitle: 'Day 2 · Dec 11 · Innovation Lab · BMSCE ACM / AI Club',
    tagline: 'Low-latency inference, model compression & applied ML',
    accent: '#ffe28a',
    posterSrc: '',
  },
  {
    id: 'codeio',
    index: 3,
    day: 'Day 2',
    date: 'Dec 11',
    venue: 'CSE Studio',
    track: 'CodeIO',
    title: 'Open Source Odyssey',
    subtitle: 'Day 2 · Dec 11 · CSE Studio · CodeIO',
    tagline: 'Competitive coding relays & live open-source PR sprints',
    accent: '#34d399',
    posterSrc: '',
  },
  {
    id: 'pels',
    index: 4,
    day: 'Day 3',
    date: 'Dec 12',
    venue: 'EEE Power Lab',
    track: 'BMSCE IEEE PELS & IES',
    title: 'Clean Power & EV Forge',
    subtitle: 'Day 3 · Dec 12 · EEE Power Lab · BMSCE IEEE PELS & IES',
    tagline: 'High-efficiency inverters, BMS & industrial drives',
    accent: '#4ade80',
    posterSrc: '',
  },
  {
    id: 'ssit',
    index: 5,
    day: 'Day 5',
    date: 'Dec 14',
    venue: 'Auditorium',
    track: 'IEEE SSIT',
    title: 'Impact & Tech Ethics Conclave',
    subtitle: 'Day 5 · Dec 14 · Auditorium · IEEE SSIT',
    tagline: 'Human-centered AI policy, climate tech & civic impact',
    accent: '#fbbf24',
    posterSrc: '',
  },
  {
    id: 'rotaract',
    index: 6,
    day: 'Day 5',
    date: 'Dec 14',
    venue: 'Main Lawn',
    track: 'Rotaract Club of BMSCE',
    title: 'Community Tech Catalyst',
    subtitle: 'Day 5 · Dec 14 · Main Lawn · Rotaract Club of BMSCE',
    tagline: 'Grassroots sustainability drives & campus social innovation',
    accent: '#fb7185',
    posterSrc: '',
  },
  {
    id: 'pes',
    index: 7,
    day: 'Day 3',
    date: 'Dec 12',
    venue: 'Tech Arena',
    track: 'BMSCE IEEE PES & Sensors Council',
    title: 'Smart Grid & Sensor Fusion',
    subtitle: 'Day 3 · Dec 12 · Tech Arena · BMSCE IEEE PES & Sensors Council',
    tagline: 'Microgrid telemetry, IoT nodes & precision sensing',
    accent: '#f4c44e',
    posterSrc: '',
  },
  {
    id: 'pentagram',
    index: 8,
    day: 'Day 4',
    date: 'Dec 13',
    venue: 'Seminar Hall 2',
    track: 'Pentagram',
    title: 'Cryptic Logic & Math Arena',
    subtitle: 'Day 4 · Dec 13 · Seminar Hall 2 · Pentagram',
    tagline: 'Algorithmic puzzles, game theory & quantitative duels',
    accent: '#e2e8f0',
    posterSrc: '',
  },
  {
    id: 'wie',
    index: 9,
    day: 'Day 5',
    date: 'Dec 14',
    venue: 'Main Stage',
    track: 'BMSCE IEEE WIE',
    title: 'WIE Leadership Summit',
    subtitle: 'Day 5 · Dec 14 · Main Stage · BMSCE IEEE WIE',
    tagline: 'Keynotes, executive panels & women in deep-tech',
    accent: '#f0abfc',
    posterSrc: '',
  },
  {
    id: 'embs',
    index: 10,
    day: 'Day 3',
    date: 'Dec 12',
    venue: 'BioTech Wing',
    track: 'BMSCE IEEE EMBS',
    title: 'BioMed & Wearables Forge',
    subtitle: 'Day 3 · Dec 12 · BioTech Wing · BMSCE IEEE EMBS',
    tagline: 'Biosignal acquisition, diagnostics & assistive hardware',
    accent: '#60a5fa',
    posterSrc: '',
  },
  {
    id: 'ras',
    index: 11,
    day: 'Day 3',
    date: 'Dec 12',
    venue: 'Mech Atrium',
    track: 'BMSCE IEEE RAS',
    title: 'Autonomous Robotics Trials',
    subtitle: 'Day 3 · Dec 12 · Mech Atrium · BMSCE IEEE RAS',
    tagline: 'SLAM navigation, rover kinematics & sensor-guided bots',
    accent: '#fb923c',
    posterSrc: '',
  },
  {
    id: 'protocol',
    index: 12,
    day: 'Day 4',
    date: 'Dec 13',
    venue: 'CSE Arena',
    track: 'Protocol',
    title: 'Protocol Capture The Flag',
    subtitle: 'Day 4 · Dec 13 · CSE Arena · Protocol',
    tagline: 'Binary exploitation, packet forensics & cryptographic defense trials',
    accent: '#2dd4bf',
    posterSrc: '',
  },
];

const POSTER_CACHE = new Map<string, string>();

const THEME_BASES: [string, string, string][] = [
  ['#1c040d', '#4a0b21', '#731736'],
  ['#091f17', '#0b5d3b', '#1c040d'],
  ['#18040b', '#561028', '#073b27'],
  ['#07271b', '#1c040d', '#4a0b21'],
];

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function generateEventPosterDataUrl(event: IeeeWeekEvent, idx = 0): string {
  const cacheKey = `${event.id}-${idx}`;
  const cached = POSTER_CACHE.get(cacheKey);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';

  const W = 720;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const [c0, c1, c2] = THEME_BASES[idx % THEME_BASES.length];
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, c0);
  bg.addColorStop(0.55, c1);
  bg.addColorStop(1, c2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, H * 0.4, 20, W * 0.5, H * 0.4, W * 0.65);
  glow.addColorStop(0, `${event.accent}38`);
  glow.addColorStop(0.45, 'rgba(244, 196, 78, 0.12)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const pad = 42;
  ctx.strokeStyle = 'rgba(244, 196, 78, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

  // Geometric emblem
  ctx.save();
  ctx.translate(W * 0.5, H * 0.39);
  ctx.strokeStyle = 'rgba(244, 196, 78, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = event.accent;
  ctx.lineWidth = 2.5;
  const sides = 5 + (idx % 4);
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides - Math.PI / 2;
    const x = Math.cos(a) * 86;
    const y = Math.sin(a) * 86;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Header
  ctx.fillStyle = '#ffe28a';
  ctx.font = '700 18px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${event.day.toUpperCase()}  ·  ${event.date.toUpperCase()}`, pad + 26, pad + 36);

  ctx.fillStyle = 'rgba(247, 240, 220, 0.28)';
  ctx.font = '700 44px "Cinzel", Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(idx + 1).padStart(2, '0'), W - pad - 24, pad + 42);

  // Track pill
  const trackText = event.track.toUpperCase();
  ctx.font = '700 15px "Space Grotesk", "Inter", system-ui, sans-serif';
  const pillW = Math.min(W - pad * 2 - 48, ctx.measureText(trackText).width + 38);
  const pillX = (W - pillW) / 2;
  const pillY = H * 0.59;
  drawRoundedRect(ctx, pillX, pillY, pillW, 34, 17);
  ctx.fillStyle = 'rgba(28, 4, 13, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 196, 78, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#ffe28a';
  ctx.textAlign = 'center';
  ctx.fillText(trackText, W * 0.5, pillY + 17);

  // Title
  ctx.fillStyle = '#f7f0dc';
  ctx.font = '800 40px "Cinzel", "Playfair Display", Georgia, serif';
  const titleLines = wrapCanvasLines(ctx, event.title, W - pad * 2 - 64).slice(0, 3);
  const titleStartY = H * 0.685;
  titleLines.forEach((line, i) => {
    ctx.fillText(line, W * 0.5, titleStartY + i * 48);
  });

  // Tagline
  ctx.fillStyle = 'rgba(247, 240, 220, 0.76)';
  ctx.font = '500 19px "Inter", system-ui, sans-serif';
  const tagLines = wrapCanvasLines(ctx, event.tagline, W - pad * 2 - 90).slice(0, 2);
  const tagY = titleStartY + titleLines.length * 48 + 20;
  tagLines.forEach((line, i) => {
    ctx.fillText(line, W * 0.5, tagY + i * 26);
  });

  // Footer
  ctx.fillStyle = '#f4c44e';
  ctx.font = '700 14px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.fillText(`${event.venue.toUpperCase()}  ·  BMSCE IEEE WEEK 2026`, W * 0.5, H - pad - 28);

  const dataUrl = canvas.toDataURL('image/png');
  POSTER_CACHE.set(cacheKey, dataUrl);
  return dataUrl;
}

export function buildPosterItems(events: IeeeWeekEvent[] = IEEE_EVENTS_13): IeeeWeekPosterItem[] {
  return events.map((event, idx) => {
    const customSrc = event.posterSrc.trim();
    const src = customSrc || generateEventPosterDataUrl(event, idx);
    return {
      id: event.id,
      index: idx,
      src,
      alt: `${event.title} — ${event.track} (${event.day}, ${event.date} at ${event.venue})`,
      title: event.title,
      subtitle: event.subtitle,
      track: event.track,
      day: event.day,
      date: event.date,
      venue: event.venue,
      event,
    };
  });
}
