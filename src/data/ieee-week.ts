export interface IeeeWeekEvent {
  id: string;
  dayNumber: string;
  dayLabel: string;
  dateLabel: string;
  badge: string;
  track: string;
  title: string;
  time: string;
  venue: string;
  meta: string;
  feeInr: number;
  summary: string;
  description: string;
  highlights: string[];
}

export interface IeeeWeekDaySchedule {
  dayNumber: string;
  dayLabel: string;
  shortDate: string;
  theme: string;
  events: IeeeWeekEvent[];
}

export interface IeeeWeekChapter {
  index: 0 | 1 | 2 | 3;
  id: string;
  shortLabel: string;
  label: string;
}

export interface IeeeWeekSceneState {
  portalProgress: number;
  pageProgress: number;
  mouseX: number;
  mouseY: number;
}

export interface IeeeWeekMeta {
  kicker: string;
  title: string;
  theme: string;
  dates: string;
  hashtag: string;
  hankoTop: string;
  hankoSub: string;
}

export interface IeeeWeekManifesto {
  eyebrow: string;
  title: string;
  paragraphs: string[];
  pillars: string[];
}

export interface IeeeWeekInvocation {
  eyebrow: string;
  title: string;
  subtitle: string;
  hashtag: string;
  closingNote: string;
}

export interface IeeeWeekParticipantProfile {
  fullName: string;
  email: string;
  usnOrAffiliation: string;
  phone: string;
  ieeeMemberId: string;
}

export interface IeeeWeekEventRegistration extends IeeeWeekParticipantProfile {
  passCode: string;
  eventId: string;
  amountInr: number;
  utrReference: string;
  submittedAt: string;
}

export const IEEE_WEEK_META: IeeeWeekMeta = {
  kicker: 'BMSCE IEEE SB PRESENTS',
  title: 'IEEE WEEK 2026',
  theme: 'The Green Paradigm',
  dates: '10TH – 14TH DECEMBER, 2026 · BENGALURU',
  hashtag: '#BMSCESBIEEEWeek',
  hankoTop: 'IEEE',
  hankoSub: '2026',
};

export const IEEE_WEEK_CHAPTERS: IeeeWeekChapter[] = [
  {
    index: 0,
    id: 'gate',
    shortLabel: '00 · Gate',
    label: 'Hero',
  },
  {
    index: 1,
    id: 'manifesto',
    shortLabel: '01 · Manifesto',
    label: 'Manifesto',
  },
  {
    index: 2,
    id: 'chronicle',
    shortLabel: '02 · Chronicle',
    label: 'Events',
  },
  {
    index: 3,
    id: 'invocation',
    shortLabel: '03 · Invocation',
    label: 'Finale',
  },
];

export const IEEE_WEEK_MANIFESTO: IeeeWeekManifesto = {
  eyebrow: 'I · THE MANIFESTO',
  title: 'About the Paradigm',
  paragraphs: [
    'The Green Paradigm is the flagship annual technical festival of the BMSCE IEEE Student Branch, where engineering rigor meets ecological stewardship.',
    'Across five days of symposia, hardware workshops, and live build challenges, students and researchers reimagine energy, computation, and urban infrastructure for a regenerative future.',
    'From low-power edge intelligence to resilient microgrids, IEEE Week 2026 invites builders to craft technology that leaves the biosphere richer than it found it.',
  ],
  pillars: ['5 Days · 16 Sessions', 'Clean Tech & Edge AI', 'BMSCE Bengaluru'],
};

export const IEEE_WEEK_EVENTS: IeeeWeekEvent[] = [
  // Day 01 · Dec 10 (3 events)
  {
    id: '01-a',
    dayNumber: '01',
    dayLabel: 'Day 01 · Dec 10',
    dateLabel: 'December 10, 2026',
    badge: 'KEYNOTE',
    track: 'Energy & Microgrids',
    title: 'Regenerative Grid Systems',
    time: '10:00 AM',
    venue: 'Auditorium I',
    meta: '10:00 AM · Auditorium I',
    feeInr: 99,
    summary:
      'Opening address exploring bidirectional microgrids, solar-storage orchestration, and resilient campus energy autonomy.',
    description:
      'IEEE Week 2026 opens with an engineering deep-dive into decentralized, regenerative power architectures. Distinguished speakers from energy research and smart-grid deployment examine how bidirectional inverters, second-life battery telemetry, and real-time load balancing enable campuses and urban districts to operate as net-positive energy ecosystems.',
    highlights: [
      'Bidirectional microgrid topology & islanding demonstrations',
      'Solar-plus-storage forecasting with real campus load profiles',
      'Fireside dialogue on IEEE standards for distributed renewables',
    ],
  },
  {
    id: '01-b',
    dayNumber: '01',
    dayLabel: 'Day 01 · Dec 10',
    dateLabel: 'December 10, 2026',
    badge: 'SYMPOSIUM',
    track: 'Power Electronics',
    title: 'Campus Microgrid Blueprints',
    time: '02:00 PM',
    venue: 'Seminar Hall A',
    meta: '02:00 PM · Seminar Hall A',
    feeInr: 149,
    summary:
      'Architecture teardown mapping rooftop solar arrays, DC distribution buses, and battery-swap micro-nodes.',
    description:
      'Student IEEE PES chapters and faculty advisors dissect live electrical single-line diagrams for campus-scale DC microgrids—balancing storage degradation, protection relays, and telemetry protocols.',
    highlights: [
      'Live simulation of peak-shaving & solar ramp mitigation',
      'Hardware walkthrough of solid-state fault isolators',
      'Student paper spotlight on regenerative campus power',
    ],
  },
  {
    id: '01-c',
    dayNumber: '01',
    dayLabel: 'Day 01 · Dec 10',
    dateLabel: 'December 10, 2026',
    badge: 'QUIZ',
    track: 'IEEE Heritage',
    title: 'WattWise Tech Trivia',
    time: '04:30 PM',
    venue: 'Amphitheatre',
    meta: '04:30 PM · Amphitheatre',
    feeInr: 99,
    summary:
      'Fast-paced team trivia covering clean energy breakthroughs, computing milestones, and sustainable engineering puzzles.',
    description:
      'Close Day 01 with rapid-fire buzzer rounds pitting mixed-branch teams against real-world engineering Fermi estimates, green tech history, and visual circuit mysteries.',
    highlights: [
      'Buzzer rounds on clean-tech & engineering milestones',
      'Live audience lightning problems & chapter trophies',
      'Networking mixer with IEEE alumni fellows',
    ],
  },

  // Day 02 · Dec 11 (4 events)
  {
    id: '02-a',
    dayNumber: '02',
    dayLabel: 'Day 02 · Dec 11',
    dateLabel: 'December 11, 2026',
    badge: 'HACKATHON',
    track: 'Sustainable Software',
    title: 'Eco-Code 24H Sprint',
    time: '09:00 AM',
    venue: 'Innovation Studio',
    meta: '09:00 AM · Innovation Studio',
    feeInr: 299,
    summary:
      'An overnight build marathon challenging teams to design carbon-aware software, waste-routing telemetry, and water-sense dashboards.',
    description:
      'Twenty-four continuous hours of collaborative software engineering focused on measurable ecological impact. Student teams architect carbon-intensity-aware schedulers, civic resource-recovery routing engines, and urban watershed monitoring tools.',
    highlights: [
      'Carbon-aware workload scheduling & green cloud benchmarks',
      'Real-time civic waste and water-telemetry problem statements',
      'Live architecture reviews with industry mentors and jury',
    ],
  },
  {
    id: '02-b',
    dayNumber: '02',
    dayLabel: 'Day 02 · Dec 11',
    dateLabel: 'December 11, 2026',
    badge: 'CLINIC',
    track: 'Green Cloud Ops',
    title: 'Carbon-Aware Cloud Clinic',
    time: '01:30 PM',
    venue: 'CSE Lab 3',
    meta: '01:30 PM · CSE Lab 3',
    feeInr: 149,
    summary:
      'Engineering clinic on measuring Watts-per-request, region-shifting batch jobs, and trimming web compute bloat.',
    description:
      'Engineers audit real microservice benchmarks using grid-carbon APIs, WebAssembly efficiency wins, and bundle slimming strategies that cut both latency and emissions.',
    highlights: [
      'Grid carbon intensity APIs for scheduled background jobs',
      'Profiling memory and CPU watt-hours across runtimes',
      'Practical green software checklists for hackathon teams',
    ],
  },
  {
    id: '02-c',
    dayNumber: '02',
    dayLabel: 'Day 02 · Dec 11',
    dateLabel: 'December 11, 2026',
    badge: 'CHALLENGE',
    track: 'Algorithms & Routing',
    title: 'Zero-Waste Logistics CTF',
    time: '04:00 PM',
    venue: 'ISE Computing Hall',
    meta: '04:00 PM · ISE Computing Hall',
    feeInr: 149,
    summary:
      'Optimization sprint solving real urban EV routing, cold-chain scheduling, and grid-load balancing puzzles.',
    description:
      'Three-hour algorithmic arena where pairs write solvers against real Bengaluru traffic and solar-forecast datasets to minimize fleet energy per delivery.',
    highlights: [
      'Real urban EV charging & route-constraint datasets',
      'Live leaderboard scoring energy-per-kilometer',
      'Top heuristic walkthroughs by IEEE CS leads',
    ],
  },
  {
    id: '02-d',
    dayNumber: '02',
    dayLabel: 'Day 02 · Dec 11',
    dateLabel: 'December 11, 2026',
    badge: 'FIRESIDE',
    track: 'Founders & Open Source',
    title: 'Open Climate Tooling Night',
    time: '06:30 PM',
    venue: 'Seminar Hall B',
    meta: '06:30 PM · Seminar Hall B',
    feeInr: 99,
    summary:
      'Evening spotlight with maintainers of open civic climate datasets, air-quality indices, and solar forecasting repos.',
    description:
      'An intimate evening conversation exploring how open-source geospatial and telemetry tooling powers grass-roots climate accountability across Indian cities.',
    highlights: [
      'Live demos of open civic environmental APIs',
      'How students can ship impactful first PRs to climate OSS',
      'Late-evening mentor office hours for Eco-Code teams',
    ],
  },

  // Day 03 · Dec 12 (3 events)
  {
    id: '03-a',
    dayNumber: '03',
    dayLabel: 'Day 03 · Dec 12',
    dateLabel: 'December 12, 2026',
    badge: 'WORKSHOP',
    track: 'Hardware & IoT',
    title: 'CleanTech Hardware Lab',
    time: '10:30 AM',
    venue: 'ECE Makerspace',
    meta: '10:30 AM · ECE Makerspace',
    feeInr: 199,
    summary:
      'Hands-on PCB prototyping for ultra-low-power environmental sensor nodes powered by ambient solar harvesting.',
    description:
      'Step onto the bench for an intensive hardware fabrication session bridging analog power management and resilient field sensing. Participants assemble energy-harvesting front-ends and calibrate micro-watt sleep states.',
    highlights: [
      'MPPT solar-harvesting power stage & supercapacitor sizing',
      'Ultra-low-power sleep profiling for environmental MCUs',
      'Field-ready LoRaWAN packet telemetry and enclosure design',
    ],
  },
  {
    id: '03-b',
    dayNumber: '03',
    dayLabel: 'Day 03 · Dec 12',
    dateLabel: 'December 12, 2026',
    badge: 'COMPETITION',
    track: 'Robotics & Automation',
    title: 'Bio-Bot Autonomous Arena',
    time: '02:00 PM',
    venue: 'Indoor Stadium Court',
    meta: '02:00 PM · Indoor Stadium Court',
    feeInr: 249,
    summary:
      'Autonomous rover trials navigating simulated precision-agriculture rows for targeted micro-irrigation.',
    description:
      'Student robotics teams deploy compact battery-powered bots equipped with moisture and optical sensors to navigate obstacle courses and classify crop stress zones.',
    highlights: [
      'Timed autonomous row-navigation & moisture-target trials',
      'Low-watt actuator & regenerative braking judging criteria',
      'Open pit-lane inspection with IEEE RAS judges',
    ],
  },
  {
    id: '03-c',
    dayNumber: '03',
    dayLabel: 'Day 03 · Dec 12',
    dateLabel: 'December 12, 2026',
    badge: 'FIELD LAB',
    track: 'Autonomous Sensing',
    title: 'Solar Telemetry & LoRa Walk',
    time: '05:00 PM',
    venue: 'Campus Arboretum',
    meta: '05:00 PM · Campus Arboretum',
    feeInr: 149,
    summary:
      'Outdoor deployment walk testing soil moisture, air quality, and canopy microclimate beacons across campus.',
    description:
      'Take custom sensor nodes into the Campus Arboretum to characterize RSSI attenuation through foliage, solar charge curves at dusk, and live gateway packet capture.',
    highlights: [
      'Live sub-GHz range & link-budget testing under canopy',
      'Real-time soil moisture & ambient VOC telemetry visualization',
      'Weatherproofing & field maintenance teardown',
    ],
  },

  // Day 04 · Dec 13 (3 events)
  {
    id: '04-a',
    dayNumber: '04',
    dayLabel: 'Day 04 · Dec 13',
    dateLabel: 'December 13, 2026',
    badge: 'PANEL',
    track: 'Green Compute & AI',
    title: 'Frugal AI & Edge Compute',
    time: '10:30 AM',
    venue: 'Seminar Hall B',
    meta: '10:30 AM · Seminar Hall B',
    feeInr: 99,
    summary:
      'Industry architects debate model quantization, green data centers, and shrinking the compute footprint of modern intelligence.',
    description:
      'Systems architects, silicon researchers, and ML practitioners convene to dissect 4-bit quantization, neuromorphic inference on edge microcontrollers, and sustainable AI evaluation metrics.',
    highlights: [
      'Quantized & pruned model deployment on edge silicon',
      'Energy-per-inference benchmarking vs. cloud-scale models',
      'Open Q&A on green data center cooling and power budgets',
    ],
  },
  {
    id: '04-b',
    dayNumber: '04',
    dayLabel: 'Day 04 · Dec 13',
    dateLabel: 'December 13, 2026',
    badge: 'WORKSHOP',
    track: 'TinyML Systems',
    title: '4-Bit Edge Inference Lab',
    time: '02:00 PM',
    venue: 'AI Studio',
    meta: '02:00 PM · AI Studio',
    feeInr: 199,
    summary:
      'Hands-on session compiling distilled vision and acoustic anomaly models directly onto sub-watt NPUs.',
    description:
      'Move from panel theory into bare-metal optimization: quantize a compact environmental classification network, measure thermal and millijoule budgets per inference, and deploy completely offline.',
    highlights: [
      'Post-training INT4/INT8 quantization & structured pruning',
      'Live millijoule-per-frame profiling on embedded NPUs',
      'Zero-cloud acoustic biodiversity classifier demo',
    ],
  },
  {
    id: '04-c',
    dayNumber: '04',
    dayLabel: 'Day 04 · Dec 13',
    dateLabel: 'December 13, 2026',
    badge: 'IDEATHON',
    track: 'Policy & Design',
    title: 'Smart Canopy Designathon',
    time: '04:30 PM',
    venue: 'Design Think Studio',
    meta: '04:30 PM · Design Think Studio',
    feeInr: 149,
    summary:
      'Rapid civic systems studio pairing urban heat-island telemetry with passive cooling architectural pitches.',
    description:
      'Interdisciplinary squads spend three hours synthesizing thermal imaging, shaded transit corridor layouts, and low-cost IoT misting triggers into pitchable campus pilots.',
    highlights: [
      'Urban heat-island thermal mapping & passive shade design',
      'Cross-department hardware + architecture teams',
      'Fast 5-minute lightning jury feedback',
    ],
  },

  // Day 05 · Dec 14 (3 events)
  {
    id: '05-a',
    dayNumber: '05',
    dayLabel: 'Day 05 · Dec 14',
    dateLabel: 'December 14, 2026',
    badge: 'SHOWCASE',
    track: 'Prototypes & Robotics',
    title: 'Green Innovation Expo',
    time: '11:00 AM',
    venue: 'Main Quadrangle',
    meta: '11:00 AM · Main Quadrangle',
    feeInr: 99,
    summary:
      'Live demonstrations of student prototypes, sustainable robotics, and Eco-Code builds across the Main Quadrangle.',
    description:
      'The Main Quadrangle transforms into an open exhibition gallery celebrating five days of student ingenuity—featuring working solar rovers, biodegradable sensor substrates, and Eco-Code builds.',
    highlights: [
      'Interactive student hardware & sustainable robotics booths',
      'Live jury walkthroughs and community choice demonstrations',
      'Hands-on Eco-Code & CleanTech prototype demos',
    ],
  },
  {
    id: '05-b',
    dayNumber: '05',
    dayLabel: 'Day 05 · Dec 14',
    dateLabel: 'December 14, 2026',
    badge: 'CAREER',
    track: 'Industry Connect',
    title: 'CleanTech Careers Roundtable',
    time: '02:30 PM',
    venue: 'Seminar Hall A',
    meta: '02:30 PM · Seminar Hall A',
    feeInr: 99,
    summary:
      'Candid mentorship circles with battery, grid-software, and climate-hardware engineers hiring interns and grads.',
    description:
      'Engineering leads from Bengaluru climate-tech startups and R&D labs share portfolio expectations, hardware-software crossover roles, and live resume/project critiques.',
    highlights: [
      'Small-group AMA tables with climate-tech engineers',
      'Portfolio critiques for student hardware & ML builds',
      'Internship & IEEE fellowship pathway briefings',
    ],
  },
  {
    id: '05-c',
    dayNumber: '05',
    dayLabel: 'Day 05 · Dec 14',
    dateLabel: 'December 14, 2026',
    badge: 'CLOSING',
    track: 'Valedictory Ceremony',
    title: 'Valedictory & Paradigm Honors',
    time: '05:00 PM',
    venue: 'Auditorium I',
    meta: '05:00 PM · Auditorium I',
    feeInr: 99,
    summary:
      'Closing convocation honoring winning student teams, chapter fellows, and the BMSCE IEEE 2026 chronicle.',
    description:
      'IEEE Week 2026 concludes inside Auditorium I with reflections from chapter leaders, awards across the hackathon, robotics, and showcase tracks, and the closing seal of The Green Paradigm.',
    highlights: [
      'Awards for Eco-Code Sprint, Bio-Bot & CleanTech booths',
      'Chapter recognition & BMSCE IEEE Student Branch address',
      'Closing seal & keynote reflection on the road ahead',
    ],
  },
];

const DAY_METADATA: Record<
  string,
  { dayLabel: string; shortDate: string; theme: string }
> = {
  '01': {
    dayLabel: 'Day 01 · Dec 10',
    shortDate: 'Dec 10',
    theme: 'Energy & Microgrids',
  },
  '02': {
    dayLabel: 'Day 02 · Dec 11',
    shortDate: 'Dec 11',
    theme: 'Sustainable Software',
  },
  '03': {
    dayLabel: 'Day 03 · Dec 12',
    shortDate: 'Dec 12',
    theme: 'Hardware & Robotics',
  },
  '04': {
    dayLabel: 'Day 04 · Dec 13',
    shortDate: 'Dec 13',
    theme: 'Green Compute & AI',
  },
  '05': {
    dayLabel: 'Day 05 · Dec 14',
    shortDate: 'Dec 14',
    theme: 'Expo & Valedictory',
  },
};

export const IEEE_WEEK_DAYS: IeeeWeekDaySchedule[] = ['01', '02', '03', '04', '05']
  .map((dayNumber) => {
    const events = IEEE_WEEK_EVENTS.filter((ev) => ev.dayNumber === dayNumber);
    const meta = DAY_METADATA[dayNumber] ?? {
      dayLabel: events[0]?.dayLabel ?? `Day ${dayNumber}`,
      shortDate: events[0]?.dateLabel ?? '',
      theme: events[0]?.track ?? 'IEEE Week',
    };
    return {
      dayNumber,
      dayLabel: meta.dayLabel,
      shortDate: meta.shortDate,
      theme: meta.theme,
      events,
    };
  })
  .filter((day) => day.events.length > 0);

export const IEEE_WEEK_INVOCATION: IeeeWeekInvocation = {
  eyebrow: 'III · THE INVOCATION',
  title: 'Enter the Green Paradigm',
  subtitle: '10th – 14th December, 2026 · BMSCE Bengaluru',
  hashtag: '#BMSCESBIEEEWeek',
  closingNote:
    'Five days of craft, inquiry, and ecological resolve—engineered by the BMSCE IEEE Student Branch for a regenerative tomorrow.',
};
