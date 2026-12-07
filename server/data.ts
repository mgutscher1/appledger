import type {
  AdCreative,
  AppRecord,
  CategoryMarketItem,
  NicheItem,
  Platform,
  TickerItem,
} from '../src/types/appmonkey.ts';

function svgIcon(label: string, from: string, to: string, accent = '#ffffff'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${from}"/>
        <stop offset="100%" stop-color="${to}"/>
      </linearGradient>
    </defs>
    <rect width="96" height="96" rx="22" fill="url(#g)"/>
    <rect x="3" y="3" width="90" height="90" rx="19" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>
    <text x="48" y="58" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="31" fill="${accent}" letter-spacing="-1">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeTrend(seed: number, endDeltaPct: number): number[] {
  const points: number[] = [];
  const start = 100 / (1 + endDeltaPct / 100);
  for (let i = 0; i < 79; i++) {
    const t = i / 78;
    const wave = Math.sin(i * 0.24 + seed) * 2.4 + Math.cos(i * 0.11 + seed * 1.7) * 1.6;
    const val = start + (100 - start) * Math.pow(t, 1.15) + wave * (1 - Math.abs(t - 0.5));
    points.push(Number(val.toFixed(1)));
  }
  points[78] = 100;
  return points;
}

export function formatMoneyCompact(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}K`;
  return `${sign}$${Math.round(abs)}`;
}

export function formatCountCompact(val: number): string {
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}K`;
  return `${Math.round(val)}`;
}

export function buildApp(partial: {
  id: string;
  platform?: Platform;
  bundleId: string;
  name: string;
  developer: string;
  category: string;
  categoryId: string;
  nicheSlug: string;
  icon: string;
  rating: number;
  ratingCount: number;
  revenueLow: number;
  revenueMid: number;
  revenueHigh: number;
  downloadsLow: number;
  downloadsMid: number;
  downloadsHigh: number;
  confidence?: 'high' | 'medium' | 'modeled';
  delta7dUsd: number;
  delta7dPct: number;
  releaseDate: string;
  versionsTracked: number;
  localesHeld: number;
  iapTiers: string[];
  description: string;
  adsCount: number;
  longestAdDays: number;
  seed: number;
  ads?: AdCreative[];
}): AppRecord {
  const platform = partial.platform ?? 'ios';
  const defaultAds: AdCreative[] =
    partial.ads ??
    [
      {
        id: `${partial.id}-ad-1`,
        appId: partial.id,
        appName: partial.name,
        appIcon: partial.icon,
        category: partial.category,
        format: 'Video',
        runningDays: partial.longestAdDays,
        hookText: `Why 2M+ people switched to ${partial.name.split(':')[0]} this month`,
        bodyCopy: `Try the 3-minute daily workflow inside ${partial.name.split('–')[0].trim()} — personalized plans, instant streaks, zero clutter.`,
        ctaLabel: 'Install Now',
        accentFrom: '#10b981',
        accentTo: '#059669',
        aspectRatio: '9:16',
        impressionsBand: '420K – 1.1M',
      },
      {
        id: `${partial.id}-ad-2`,
        appId: partial.id,
        appName: partial.name,
        appIcon: partial.icon,
        category: partial.category,
        format: 'Dynamic creative',
        runningDays: Math.max(6, Math.round(partial.longestAdDays * 0.55)),
        hookText: `"I deleted 4 other apps after week one"`,
        bodyCopy: `Rated ${partial.rating.toFixed(1)}★ by ${formatCountCompact(partial.ratingCount)} users on the App Store.`,
        ctaLabel: 'Start Free Trial',
        accentFrom: '#6366f1',
        accentTo: '#ec4899',
        aspectRatio: '4:5',
        impressionsBand: '180K – 540K',
      },
      {
        id: `${partial.id}-ad-3`,
        appId: partial.id,
        appName: partial.name,
        appIcon: partial.icon,
        category: partial.category,
        format: 'Image',
        runningDays: Math.max(4, Math.round(partial.longestAdDays * 0.3)),
        hookText: `Before vs. After 14 Days`,
        bodyCopy: `See your progress compound every day with guided micro-sessions.`,
        ctaLabel: 'Get the App',
        accentFrom: '#f59e0b',
        accentTo: '#ef4444',
        aspectRatio: '1:1',
        impressionsBand: '95K – 260K',
      },
    ];

  return {
    id: partial.id,
    platform,
    bundleId: partial.bundleId,
    name: partial.name,
    developer: partial.developer,
    category: partial.category,
    categoryId: partial.categoryId,
    nicheSlug: partial.nicheSlug,
    icon: partial.icon,
    rating: partial.rating,
    ratingCount: partial.ratingCount,
    revenueLow: partial.revenueLow,
    revenueMid: partial.revenueMid,
    revenueHigh: partial.revenueHigh,
    revenueRangeLabel: `Est. ${formatMoneyCompact(partial.revenueLow)} – ${formatMoneyCompact(partial.revenueHigh)} /mo`,
    revenueNowLabel: `Est. ${formatMoneyCompact(partial.revenueMid)}/mo`,
    downloadsLow: partial.downloadsLow,
    downloadsMid: partial.downloadsMid,
    downloadsHigh: partial.downloadsHigh,
    downloadsRangeLabel: `Est. ${formatCountCompact(partial.downloadsLow)} – ${formatCountCompact(partial.downloadsHigh)}`,
    downloadsNowLabel: `${formatCountCompact(partial.downloadsMid)} / mo`,
    confidence: partial.confidence ?? 'medium',
    delta7dUsd: partial.delta7dUsd,
    delta7dPct: partial.delta7dPct,
    releaseDate: partial.releaseDate,
    versionsTracked: partial.versionsTracked,
    localesHeld: partial.localesHeld,
    iapTiers: partial.iapTiers,
    priceLabel: 'Free · In-App Purchases',
    signals: [
      'rating count',
      'category ltv',
      'chart rank',
      'retained base',
      'subscriber churn',
      'rating propensity',
      'meta ad velocity',
    ],
    description: partial.description,
    adsCount: partial.adsCount,
    longestAdDays: partial.longestAdDays,
    trend79d: makeTrend(partial.seed, partial.delta7dPct),
    screenshots: [],
    uxScreens: [
      {
        id: `${partial.id}-scr-1`,
        title: 'Goal Quiz & Personalization',
        stepType: 'Onboarding',
        caption: '3-tap diagnostic quiz tailoring daily schedule before account creation',
        accent: '#22c55e',
      },
      {
        id: `${partial.id}-scr-2`,
        title: 'Timeline Trial Paywall',
        stepType: 'Paywall',
        caption: 'Day-1 / Day-5 reminder / Day-7 billing visual timeline with annual toggle',
        accent: '#a855f7',
      },
      {
        id: `${partial.id}-scr-3`,
        title: 'First-Session Aha Moment',
        stepType: 'Activation',
        caption: 'Immediate interactive card rewarding Day-1 streak completion within 45s',
        accent: '#06b6d4',
      },
      {
        id: `${partial.id}-scr-4`,
        title: 'Daily Streak & Widget Prompt',
        stepType: 'Retention',
        caption: 'Home-screen widget upsell surfaced right after second session check-in',
        accent: '#f59e0b',
      },
    ],
    ads: defaultAds,
    reviews: [
      {
        id: `${partial.id}-rev-1`,
        author: 'mira_k92',
        rating: 5,
        date: '3 days ago',
        title: 'Actually stuck with this past week two',
        body: 'Clean layout, zero guilt notifications, and the widgets make checking in effortless.',
        sentiment: 'positive',
      },
      {
        id: `${partial.id}-rev-2`,
        author: 'devon_builds',
        rating: 4,
        date: '9 days ago',
        title: 'Great core product, annual tier is steep',
        body: 'Love the core loop and sync speed, though I wish there were a lightweight $2.99/mo plan without AI extras.',
        sentiment: 'mixed',
      },
      {
        id: `${partial.id}-rev-3`,
        author: 'tessa_r',
        rating: 2,
        date: '2 weeks ago',
        title: 'Paywall appears before previewing library',
        body: 'Hard paywall popped up right after the 6-question onboarding quiz before I could test a single session.',
        sentiment: 'pain-point',
      },
    ],
    versions: [
      {
        version: '4.18.2',
        date: 'Nov 28, 2026',
        notes: 'Refined onboarding quiz steps, faster iCloud sync, and new winter seasonal themes.',
      },
      {
        version: '4.17.0',
        date: 'Nov 11, 2026',
        notes: 'Introduced interactive iOS 19 lock-screen widgets and annual family plan sharing.',
      },
      {
        version: '4.16.4',
        date: 'Oct 24, 2026',
        notes: 'Paywall localization across 6 European locales and audio playback fixes.',
      },
    ],
  };
}

export const SEEDED_APPS: AppRecord[] = [
  // Short dramas top 5
  buildApp({
    id: '6445905219',
    bundleId: 'com.storymatrix.drama',
    name: 'DramaBox – Stream Drama Shorts',
    developer: 'STORYMATRIX PTE. LTD.',
    category: 'Entertainment',
    categoryId: 'photo-video',
    nicheSlug: 'drama',
    icon: svgIcon('▶', '#ff2d55', '#ff6b35'),
    rating: 4.8,
    ratingCount: 412900,
    revenueLow: 1_200_000,
    revenueMid: 3_900_000,
    revenueHigh: 7_700_000,
    downloadsLow: 680_000,
    downloadsMid: 1_450_000,
    downloadsHigh: 2_900_000,
    delta7dUsd: 310_000,
    delta7dPct: 8.6,
    releaseDate: 'Sep 14, 2022',
    versionsTracked: 64,
    localesHeld: 28,
    iapTiers: ['$4.99 Coin Pack', '$9.99 Weekly VIP', '$19.99 Mega Coins', '$199.99 Annual Pass'],
    description: 'Bite-sized 1-minute vertical drama series with cliffhanger episode unlocks, coin microtransactions, and weekly VIP passes.',
    adsCount: 1420,
    longestAdDays: 194,
    seed: 1,
  }),
  buildApp({
    id: '6448176203',
    bundleId: 'com.newreading.goodshort',
    name: 'GoodShort – Short Dramas Hub',
    developer: 'NewReading Tech Pte. Ltd.',
    category: 'Entertainment',
    categoryId: 'photo-video',
    nicheSlug: 'drama',
    icon: svgIcon('GS', '#ef4444', '#b91c1c'),
    rating: 4.9,
    ratingCount: 289400,
    revenueLow: 1_000_000,
    revenueMid: 3_100_000,
    revenueHigh: 6_300_000,
    downloadsLow: 510_000,
    downloadsMid: 1_100_000,
    downloadsHigh: 2_200_000,
    delta7dUsd: 215_000,
    delta7dPct: 7.4,
    releaseDate: 'Jan 21, 2023',
    versionsTracked: 51,
    localesHeld: 22,
    iapTiers: ['$2.99 Starter Coins', '$12.99 Weekly All-Access', '$39.99 Monthly Pass'],
    description: 'Original vertical romance, billionaire revenge, and thriller mini-series adapted from serialized web novels.',
    adsCount: 980,
    longestAdDays: 162,
    seed: 2,
  }),
  buildApp({
    id: '6670430706',
    bundleId: 'com.dramawave.app',
    name: 'DramaWave – Dramas & Reels',
    developer: 'SKYWORK AI PTE. LTD.',
    category: 'Entertainment',
    categoryId: 'photo-video',
    nicheSlug: 'drama',
    icon: svgIcon('DW', '#ec4899', '#8b5cf6'),
    rating: 4.9,
    ratingCount: 164200,
    revenueLow: 770_000,
    revenueMid: 2_300_000,
    revenueHigh: 4_800_000,
    downloadsLow: 420_000,
    downloadsMid: 890_000,
    downloadsHigh: 1_800_000,
    delta7dUsd: 280_000,
    delta7dPct: 13.8,
    releaseDate: 'Nov 03, 2023',
    versionsTracked: 39,
    localesHeld: 19,
    iapTiers: ['$6.99 Coin Bundle', '$14.99 Weekly VIP', '$99.99 Yearly VIP'],
    description: 'HD vertical drama reels with multi-language AI dubbing and instant swipe discovery.',
    adsCount: 810,
    longestAdDays: 141,
    seed: 3,
  }),
  buildApp({
    id: '6504849169',
    bundleId: 'com.netshort.tv',
    name: 'NetShort – Popular Dramas & TV',
    developer: 'NETSTORY PTE. LTD.',
    category: 'Entertainment',
    categoryId: 'photo-video',
    nicheSlug: 'drama',
    icon: svgIcon('NS', '#f43f5e', '#fb7185'),
    rating: 4.8,
    ratingCount: 138000,
    revenueLow: 630_000,
    revenueMid: 1_950_000,
    revenueHigh: 4_000_000,
    downloadsLow: 350_000,
    downloadsMid: 740_000,
    downloadsHigh: 1_500_000,
    delta7dUsd: 145_000,
    delta7dPct: 8.0,
    releaseDate: 'Oct 18, 2023',
    versionsTracked: 34,
    localesHeld: 16,
    iapTiers: ['$4.99 Coins', '$11.99 Weekly Pass', '$29.99 Monthly VIP'],
    description: 'Exclusive 60-episode micro-dramas engineered for mobile commuter viewing.',
    adsCount: 640,
    longestAdDays: 118,
    seed: 4,
  }),
  buildApp({
    id: '6514312894',
    bundleId: 'com.flickreels.short',
    name: 'FlickReels – AI Story & Drama',
    developer: 'FARSUN ENTERTAINMENT',
    category: 'Entertainment',
    categoryId: 'photo-video',
    nicheSlug: 'drama',
    icon: svgIcon('FR', '#eab308', '#ca8a04', '#08090b'),
    rating: 4.8,
    ratingCount: 112500,
    revenueLow: 640_000,
    revenueMid: 1_980_000,
    revenueHigh: 4_000_000,
    downloadsLow: 310_000,
    downloadsMid: 690_000,
    downloadsHigh: 1_400_000,
    delta7dUsd: 190_000,
    delta7dPct: 10.6,
    releaseDate: 'May 09, 2024',
    versionsTracked: 27,
    localesHeld: 15,
    iapTiers: ['$5.99 Episode Pack', '$14.99 Weekly Unlimited'],
    description: 'Fast-paced short drama streaming with AI-localized subtitles and personalized cliffhanger feeds.',
    adsCount: 590,
    longestAdDays: 97,
    seed: 5,
  }),

  // Habit & self-care top 5 (Finch #1!)
  buildApp({
    id: '1528595748',
    bundleId: 'com.finchcare.finch',
    name: 'Finch: Self-Care Pet',
    developer: 'Finch Care PBC',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'habit',
    icon: svgIcon('FN', '#e2e8f0', '#94a3b8', '#0f172a'),
    rating: 4.95,
    ratingCount: 783081,
    revenueLow: 1_500_000,
    revenueMid: 3_700_000,
    revenueHigh: 9_200_000,
    downloadsLow: 370_000,
    downloadsMid: 910_000,
    downloadsHigh: 2_300_000,
    delta7dUsd: 165_000,
    delta7dPct: 4.7,
    releaseDate: 'May 11, 2021',
    versionsTracked: 33,
    localesHeld: 14,
    iapTiers: [
      '$9.99 Finch Plus Monthly',
      '$39.99 Finch Plus Annual',
      '$69.99 Finch Plus Standard',
      '$14.99 Guardian Sponsorship',
      '$4.99 Rainbow Stones',
      '$19.99 Plushie Supporter',
      '$49.99 Gift Membership',
      '$59.99 Family Plus',
      '$99.99 Community Guardian',
    ],
    description: 'Meet your new self-care best friend! Finch is a self-care pet app that helps you feel prepared and positive, one day at a time. Take care of your pet by taking care of yourself with gentle daily goals, mood reflections, breathing exercises, and cozy adventures.',
    adsCount: 184,
    longestAdDays: 245,
    seed: 6,
  }),
  buildApp({
    id: '723961236',
    bundleId: 'net.booksy.customer',
    name: 'Booksy for Customers',
    developer: 'Booksy International',
    category: 'Lifestyle',
    categoryId: 'lifestyle',
    nicheSlug: 'habit',
    icon: svgIcon('b', '#14b8a6', '#0d9488'),
    rating: 4.9,
    ratingCount: 642100,
    revenueLow: 1_000_000,
    revenueMid: 2_800_000,
    revenueHigh: 6_300_000,
    downloadsLow: 290_000,
    downloadsMid: 650_000,
    downloadsHigh: 1_400_000,
    delta7dUsd: 95_000,
    delta7dPct: 3.5,
    releaseDate: 'Jun 12, 2014',
    versionsTracked: 88,
    localesHeld: 18,
    iapTiers: ['$9.99 Priority Booking', '$29.99 Pro Member'],
    description: 'Discover and book self-care, barber, salon, and wellness appointments 24/7 with instant confirmation.',
    adsCount: 132,
    longestAdDays: 180,
    seed: 7,
  }),
  buildApp({
    id: '1596403446',
    bundleId: 'com.enerjoy.meplus',
    name: 'Me+ Lifestyle Routine',
    developer: 'ENERJOY PTE. LTD.',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'habit',
    icon: svgIcon('♡', '#a855f7', '#6366f1'),
    rating: 4.8,
    ratingCount: 318400,
    revenueLow: 660_000,
    revenueMid: 1_850_000,
    revenueHigh: 4_100_000,
    downloadsLow: 240_000,
    downloadsMid: 580_000,
    downloadsHigh: 1_300_000,
    delta7dUsd: 110_000,
    delta7dPct: 6.3,
    releaseDate: 'Nov 02, 2021',
    versionsTracked: 47,
    localesHeld: 21,
    iapTiers: ['$12.99 Monthly Pro', '$39.99 Annual Routine', '$59.99 Lifetime'],
    description: 'ADHD-friendly visual daily planner, habit tracker, mood journal, and morning routine builder.',
    adsCount: 312,
    longestAdDays: 211,
    seed: 8,
  }),
  buildApp({
    id: '1438388363',
    bundleId: 'com.davetech.habittracker',
    name: 'Habit Tracker',
    developer: 'Davetech Co., Ltd.',
    category: 'Productivity',
    categoryId: 'productivity',
    nicheSlug: 'habit',
    icon: svgIcon('✓', '#f43f5e', '#e11d48'),
    rating: 4.8,
    ratingCount: 142900,
    revenueLow: 410_000,
    revenueMid: 1_120_000,
    revenueHigh: 2_600_000,
    downloadsLow: 150_000,
    downloadsMid: 340_000,
    downloadsHigh: 780_000,
    delta7dUsd: 62_000,
    delta7dPct: 5.9,
    releaseDate: 'Oct 19, 2018',
    versionsTracked: 56,
    localesHeld: 26,
    iapTiers: ['$4.99 Monthly', '$19.99 Yearly', '$34.99 Forever'],
    description: 'Minimalist streak tracking with Apple Watch complications, HealthKit auto-completion, and group challenges.',
    adsCount: 74,
    longestAdDays: 154,
    seed: 9,
  }),
  buildApp({
    id: '1225155794',
    bundleId: 'com.appfinca.flora',
    name: 'Flora – Green Focus',
    developer: 'AppFinca Inc.',
    category: 'Productivity',
    categoryId: 'productivity',
    nicheSlug: 'habit',
    icon: svgIcon('FL', '#86efac', '#16a34a', '#052e16'),
    rating: 4.8,
    ratingCount: 98400,
    revenueLow: 320_000,
    revenueMid: 880_000,
    revenueHigh: 2_000_000,
    downloadsLow: 120_000,
    downloadsMid: 290_000,
    downloadsHigh: 640_000,
    delta7dUsd: 48_000,
    delta7dPct: 5.8,
    releaseDate: 'Apr 22, 2017',
    versionsTracked: 42,
    localesHeld: 12,
    iapTiers: ['$2.99 Care Pass', '$19.99 Real Tree Pledge', '$49.99 Focus Plus'],
    description: 'Multiplayer Pomodoro timer that plants real trees around the world when you and friends stay off your phones.',
    adsCount: 41,
    longestAdDays: 129,
    seed: 10,
  }),

  // Sleep sounds top 5
  buildApp({
    id: '314498713',
    bundleId: 'ipnossoft.rma.free',
    name: 'BetterSleep: Relax and Sleep',
    developer: 'Ipnos Software Inc.',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'sleep',
    icon: svgIcon('BS', '#1e3a8a', '#0ea5e9'),
    rating: 4.7,
    ratingCount: 312000,
    revenueLow: 740_000,
    revenueMid: 2_100_000,
    revenueHigh: 4_600_000,
    downloadsLow: 210_000,
    downloadsMid: 480_000,
    downloadsHigh: 1_100_000,
    delta7dUsd: 85_000,
    delta7dPct: 4.2,
    releaseDate: 'Jul 18, 2011',
    versionsTracked: 95,
    localesHeld: 24,
    iapTiers: ['$9.99 Monthly', '$59.99 Annual', '$149.99 Lifetime'],
    description: 'Custom multi-layer soundscapes, acoustic sleep recorder, talk-down meditations, and smart wake alarms.',
    adsCount: 228,
    longestAdDays: 202,
    seed: 11,
  }),
  buildApp({
    id: '1490078804',
    bundleId: 'com.enerjoy.shuteye',
    name: 'ShutEye: Sleep Tracker, Sounds',
    developer: 'ENERJOY PTE. LTD.',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'sleep',
    icon: svgIcon('SE', '#0f172a', '#2563eb'),
    rating: 4.8,
    ratingCount: 246500,
    revenueLow: 710_000,
    revenueMid: 1_950_000,
    revenueHigh: 4_400_000,
    downloadsLow: 195_000,
    downloadsMid: 450_000,
    downloadsHigh: 980_000,
    delta7dUsd: 104_000,
    delta7dPct: 5.6,
    releaseDate: 'May 04, 2019',
    versionsTracked: 62,
    localesHeld: 23,
    iapTiers: ['$9.99 Weekly Trial', '$59.99 Yearly Pro'],
    description: 'Snore & sleep-talking detection paired with binaural beats and CBT-I sleep hygiene coaching.',
    adsCount: 390,
    longestAdDays: 188,
    seed: 12,
  }),
  buildApp({
    id: '1619362440',
    bundleId: 'kr.munice.renight',
    name: 'Renight(나이틀리): 기상, 수면, 알람, 명상',
    developer: 'Munice Inc.',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'sleep',
    icon: svgIcon('☾', '#1e1b4b', '#4338ca'),
    rating: 4.1,
    ratingCount: 41200,
    revenueLow: 690_000,
    revenueMid: 1_820_000,
    revenueHigh: 4_300_000,
    downloadsLow: 95_000,
    downloadsMid: 220_000,
    downloadsHigh: 510_000,
    delta7dUsd: 132_000,
    delta7dPct: 7.8,
    releaseDate: 'Dec 11, 2021',
    versionsTracked: 41,
    localesHeld: 6,
    iapTiers: ['$8.99 Monthly', '$54.99 Annual'],
    description: 'Monoaural-beat sleep induction and refreshed morning wake window tuned to sleep cycle stages.',
    adsCount: 165,
    longestAdDays: 147,
    seed: 13,
  }),
  buildApp({
    id: '292987597',
    bundleId: 'com.tmsoft.WhiteNoiseLite',
    name: 'White Noise Lite',
    developer: 'TMSOFT',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'sleep',
    icon: svgIcon('||||', '#d946ef', '#9333ea'),
    rating: 4.8,
    ratingCount: 189000,
    revenueLow: 380_000,
    revenueMid: 1_020_000,
    revenueHigh: 2_300_000,
    downloadsLow: 110_000,
    downloadsMid: 260_000,
    downloadsHigh: 590_000,
    delta7dUsd: 38_000,
    delta7dPct: 3.9,
    releaseDate: 'Oct 03, 2008',
    versionsTracked: 74,
    localesHeld: 16,
    iapTiers: ['$2.99 Full Upgrade', '$19.99 Pro Generator'],
    description: 'Loop-free ambient noise mixer featuring brown noise, box fan, heavy rain on tent, and custom EQ.',
    adsCount: 28,
    longestAdDays: 92,
    seed: 14,
  }),
  buildApp({
    id: '1083248251',
    bundleId: 'com.limoni.deepsleep',
    name: 'White Noise Deep Sleep Sounds',
    developer: 'Limoni Audio Labs',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'sleep',
    icon: svgIcon('◐', '#27272a', '#52525b'),
    rating: 4.8,
    ratingCount: 127400,
    revenueLow: 310_000,
    revenueMid: 840_000,
    revenueHigh: 1_900_000,
    downloadsLow: 88_000,
    downloadsMid: 210_000,
    downloadsHigh: 470_000,
    delta7dUsd: 29_000,
    delta7dPct: 3.6,
    releaseDate: 'Feb 14, 2016',
    versionsTracked: 38,
    localesHeld: 14,
    iapTiers: ['$4.99 Monthly', '$29.99 Annual'],
    description: 'Infant soothing shusher, womb heartbeat, and gapless pink/brown noise sleep timer.',
    adsCount: 52,
    longestAdDays: 116,
    seed: 15,
  }),

  // Breakout Weekly Movers ($20k - $600k/mo) & Ad Library Showcase stars!
  buildApp({
    id: '6744178534',
    bundleId: 'app.meagain.app',
    name: 'MeAgain: GLP-1 Tracker App',
    developer: 'Dots Future Technologies',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'glp1',
    icon: svgIcon('♪', '#10b981', '#047857'),
    rating: 4.54,
    ratingCount: 9717,
    revenueLow: 210_000,
    revenueMid: 520_000,
    revenueHigh: 1_300_000,
    downloadsLow: 180_000,
    downloadsMid: 410_000,
    downloadsHigh: 920_000,
    delta7dUsd: 190_000,
    delta7dPct: 57.6,
    releaseDate: 'Jun 19, 2024',
    versionsTracked: 22,
    localesHeld: 9,
    iapTiers: ['$6.99 Weekly Studio', '$39.99 Yearly Creator'],
    description: 'Spanish & Portuguese first AI song generator turning voice notes and lyrics into full studio tracks.',
    adsCount: 194,
    longestAdDays: 64,
    seed: 16,
  }),
  buildApp({
    id: '1473021827',
    bundleId: 'com.readmio.app',
    name: 'Readmio: Kids Books Read Aloud',
    developer: 'Readmio a.s.',
    category: 'Education',
    categoryId: 'education',
    nicheSlug: 'sleep',
    icon: svgIcon('RM', '#f97316', '#ea580c'),
    rating: 4.78,
    ratingCount: 14820,
    revenueLow: 160_000,
    revenueMid: 390_000,
    revenueHigh: 940_000,
    downloadsLow: 95_000,
    downloadsMid: 215_000,
    downloadsHigh: 490_000,
    delta7dUsd: 120_000,
    delta7dPct: 44.4,
    releaseDate: 'Aug 30, 2020',
    versionsTracked: 45,
    localesHeld: 11,
    iapTiers: ['$7.99 Monthly Family', '$39.99 Annual Bedtime'],
    description: 'Voice-triggered sound effects that play automatically while parents read bedtime stories aloud.',
    adsCount: 148,
    longestAdDays: 112,
    seed: 17,
  }),
  buildApp({
    id: '6743368869',
    bundleId: 'io.draftshowdown.sports',
    name: 'Draft Showdown',
    developer: 'Gridiron Interactive LLC',
    category: 'Sports',
    categoryId: 'sports',
    nicheSlug: 'budget',
    icon: svgIcon('DS', '#3b82f6', '#1d4ed8'),
    rating: 4.69,
    ratingCount: 8340,
    revenueLow: 115_000,
    revenueMid: 290_000,
    revenueHigh: 710_000,
    downloadsLow: 70_000,
    downloadsMid: 165_000,
    downloadsHigh: 380_000,
    delta7dUsd: 80_000,
    delta7dPct: 38.1,
    releaseDate: 'Feb 11, 2024',
    versionsTracked: 29,
    localesHeld: 4,
    iapTiers: ['$4.99 Draft Pass', '$24.99 Season Pro'],
    description: 'Fast 90-second mock drafts and live lineup analytics with friends.',
    adsCount: 89,
    longestAdDays: 51,
    seed: 18,
  }),
  buildApp({
    id: '6756558351',
    bundleId: 'com.gabrieljacobson.biblescroll',
    name: 'Scroll The Bible',
    developer: 'Gabriel Jacobson',
    category: 'Books',
    categoryId: 'books',
    nicheSlug: 'faith',
    icon: svgIcon('✝', '#eab308', '#a16207', '#08090b'),
    rating: 4.83,
    ratingCount: 23098,
    revenueLow: 95_000,
    revenueMid: 195_000,
    revenueHigh: 440_000,
    downloadsLow: 42_000,
    downloadsMid: 83_000,
    downloadsHigh: 185_000,
    delta7dUsd: 38_000,
    delta7dPct: 24.2,
    releaseDate: 'Dec 17, 2025',
    versionsTracked: 29,
    localesHeld: 2,
    iapTiers: ['7-Day Free Trial → ~$30–$40 Annual Plan', 'Free Core Scripture Scroll + Paid AI Deep Study'],
    description: 'Replace doomscrolling with bite-sized scripture cards, historical context threads, and daily devotionals.',
    adsCount: 246,
    longestAdDays: 208,
    seed: 19,
    ads: [
      {
        id: 'stb-ad-1',
        appId: '6756558351',
        appName: 'Scroll The Bible',
        appIcon: svgIcon('✝', '#eab308', '#a16207', '#08090b'),
        category: 'Faith & prayer',
        format: 'Video',
        runningDays: 208,
        hookText: 'POV: You swapped 10 mins of morning TikTok for Scroll The Bible',
        bodyCopy: 'Swipe through Bite-Sized Scripture with plain-English historical context. 500K+ readers.',
        ctaLabel: 'Start Reading Free',
        accentFrom: '#f59e0b',
        accentTo: '#78350f',
        aspectRatio: '9:16',
        impressionsBand: '1.4M – 3.2M',
      },
      {
        id: 'stb-ad-2',
        appId: '6756558351',
        appName: 'Scroll The Bible',
        appIcon: svgIcon('✝', '#eab308', '#a16207', '#08090b'),
        category: 'Faith & prayer',
        format: 'Video',
        runningDays: 94,
        hookText: 'Why was I never taught the timeline of Kings like this?',
        bodyCopy: 'Visual family trees, maps, and 2-minute verse breakdowns.',
        ctaLabel: 'Try 7 Days Free',
        accentFrom: '#ca8a04',
        accentTo: '#1e293b',
        aspectRatio: '9:16',
        impressionsBand: '680K – 1.5M',
      },
      {
        id: 'stb-ad-3',
        appId: '6756558351',
        appName: 'Scroll The Bible',
        appIcon: svgIcon('✝', '#eab308', '#a16207', '#08090b'),
        category: 'Faith & prayer',
        format: 'Dynamic creative',
        runningDays: 47,
        hookText: 'Lock-screen verse + 60-second audio reflection',
        bodyCopy: 'Rated 4.9★ across 22,000+ App Store reviews.',
        ctaLabel: 'Download on iOS',
        accentFrom: '#eab308',
        accentTo: '#422006',
        aspectRatio: '4:5',
        impressionsBand: '310K – 740K',
      },
      {
        id: 'stb-ad-4',
        appId: '6756558351',
        appName: 'Scroll The Bible',
        appIcon: svgIcon('✝', '#eab308', '#a16207', '#08090b'),
        category: 'Faith & prayer',
        format: 'Image',
        runningDays: 19,
        hookText: 'Read the whole New Testament in 90 calm mornings',
        bodyCopy: 'Zero ads. Offline mode. Audio narration included.',
        ctaLabel: 'Open App Store',
        accentFrom: '#fbbf24',
        accentTo: '#92400e',
        aspectRatio: '1:1',
        impressionsBand: '140K – 350K',
      },
      {
        id: 'stb-ad-5',
        appId: '6756558351',
        appName: 'Scroll The Bible',
        appIcon: svgIcon('✝', '#eab308', '#a16207', '#08090b'),
        category: 'Faith & prayer',
        format: 'Video',
        runningDays: 13,
        hookText: 'My screen time dropped 48% the week I pinned this widget',
        bodyCopy: 'Turn idle thumb-muscle memory into calm reflection.',
        ctaLabel: 'Install Free',
        accentFrom: '#d97706',
        accentTo: '#0f172a',
        aspectRatio: '9:16',
        impressionsBand: '110K – 290K',
      },
      {
        id: 'stb-ad-6',
        appId: '6756558351',
        appName: 'Scroll The Bible',
        appIcon: svgIcon('✝', '#eab308', '#a16207', '#08090b'),
        category: 'Faith & prayer',
        format: 'Image',
        runningDays: 6,
        hookText: 'Every book of the Bible summarized on one visual card',
        bodyCopy: 'Save verses, highlight themes, and share clean cards.',
        ctaLabel: 'Get Ad Model',
        accentFrom: '#fde047',
        accentTo: '#854d0e',
        aspectRatio: '4:5',
        impressionsBand: '65K – 170K',
      },
    ],
  }),
  buildApp({
    id: '6478942469',
    bundleId: 'co.lifereset.challenge',
    name: 'Life Reset: 66-Day Challenge',
    developer: 'Northstar Habit Studio',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'habit',
    icon: svgIcon('66', '#22c55e', '#15803d', '#052e16'),
    rating: 4.84,
    ratingCount: 16890,
    revenueLow: 150_000,
    revenueMid: 360_000,
    revenueHigh: 890_000,
    downloadsLow: 140_000,
    downloadsMid: 330_000,
    downloadsHigh: 790_000,
    delta7dUsd: 94_000,
    delta7dPct: 35.3,
    releaseDate: 'Jan 04, 2024',
    versionsTracked: 31,
    localesHeld: 12,
    iapTiers: ['$6.99 Weekly Reset', '$29.99 66-Day Pass', '$49.99 Annual'],
    description: 'Structured 66-day dopamine detox, hydration, reading, and cold-shower accountability tracker.',
    adsCount: 178,
    longestAdDays: 143,
    seed: 20,
    ads: [
      {
        id: 'lr-ad-1',
        appId: '6478942469',
        appName: 'Life Reset: 66-Day Challenge',
        appIcon: svgIcon('66', '#22c55e', '#15803d', '#052e16'),
        category: 'Habit & self-care',
        format: 'Video',
        runningDays: 143,
        hookText: 'Give yourself 66 days before 2027 hits.',
        bodyCopy: '5 non-negotiable daily habits + radar score chart that evolves every week.',
        ctaLabel: 'Take the 60s Quiz',
        accentFrom: '#22c55e',
        accentTo: '#064e3b',
        aspectRatio: '9:16',
        impressionsBand: '890K – 2.1M',
      },
      {
        id: 'lr-ad-2',
        appId: '6478942469',
        appName: 'Life Reset: 66-Day Challenge',
        appIcon: svgIcon('66', '#22c55e', '#15803d', '#052e16'),
        category: 'Habit & self-care',
        format: 'Dynamic creative',
        runningDays: 82,
        hookText: 'Your current discipline score: 38/100 → Day 66: 91/100',
        bodyCopy: 'Interactive Spider-Graph diagnostics used by 300K+ challengers.',
        ctaLabel: 'Calculate My Score',
        accentFrom: '#10b981',
        accentTo: '#1e293b',
        aspectRatio: '4:5',
        impressionsBand: '410K – 950K',
      },
      {
        id: 'lr-ad-3',
        appId: '6478942469',
        appName: 'Life Reset: 66-Day Challenge',
        appIcon: svgIcon('66', '#22c55e', '#15803d', '#052e16'),
        category: 'Habit & self-care',
        format: 'Image',
        runningDays: 39,
        hookText: 'Why 21 days is a myth (UCL habit study = 66 days)',
        bodyCopy: 'Built around real automaticity science, not streak shame.',
        ctaLabel: 'Start Day 1',
        accentFrom: '#4ade80',
        accentTo: '#14532d',
        aspectRatio: '1:1',
        impressionsBand: '190K – 460K',
      },
      {
        id: 'lr-ad-4',
        appId: '6478942469',
        appName: 'Life Reset: 66-Day Challenge',
        appIcon: svgIcon('66', '#22c55e', '#15803d', '#052e16'),
        category: 'Habit & self-care',
        format: 'Video',
        runningDays: 24,
        hookText: 'Day 1 vs Day 44 time-lapse from real users',
        bodyCopy: 'Daily photo log + sleep + deep work timer in one dark-mode app.',
        ctaLabel: 'Join Challenge',
        accentFrom: '#34d399',
        accentTo: '#0f172a',
        aspectRatio: '9:16',
        impressionsBand: '125K – 310K',
      },
      {
        id: 'lr-ad-5',
        appId: '6478942469',
        appName: 'Life Reset: 66-Day Challenge',
        appIcon: svgIcon('66', '#22c55e', '#15803d', '#052e16'),
        category: 'Habit & self-care',
        format: 'Image',
        runningDays: 11,
        hookText: 'Lock-screen Heatmap Grid (GitHub style for your life)',
        bodyCopy: 'Watch every green square compound without opening the app.',
        ctaLabel: 'Get Widget',
        accentFrom: '#16a34a',
        accentTo: '#052e16',
        aspectRatio: '4:5',
        impressionsBand: '80K – 210K',
      },
      {
        id: 'lr-ad-6',
        appId: '6478942469',
        appName: 'Life Reset: 66-Day Challenge',
        appIcon: svgIcon('66', '#22c55e', '#15803d', '#052e16'),
        category: 'Habit & self-care',
        format: 'Video',
        runningDays: 5,
        hookText: '3 habits that fix afternoon brain fog',
        bodyCopy: 'Pre-loaded protocol packs inside Life Reset.',
        ctaLabel: 'Try Free',
        accentFrom: '#059669',
        accentTo: '#111827',
        aspectRatio: '9:16',
        impressionsBand: '45K – 120K',
      },
    ],
  }),
  buildApp({
    id: '1010865877',
    bundleId: 'com.ynab.ynab',
    name: 'YNAB: Budget & Money Planner',
    developer: 'You Need A Budget LLC',
    category: 'Finance',
    categoryId: 'finance',
    nicheSlug: 'budget',
    icon: svgIcon('DF', '#38bdf8', '#2563eb'),
    rating: 4.76,
    ratingCount: 204500,
    revenueLow: 180_000,
    revenueMid: 430_000,
    revenueHigh: 1_050_000,
    downloadsLow: 620_000,
    downloadsMid: 1_400_000,
    downloadsHigh: 3_100_000,
    delta7dUsd: 64_000,
    delta7dPct: 17.5,
    releaseDate: 'Mar 15, 2020',
    versionsTracked: 71,
    localesHeld: 32,
    iapTiers: ['$4.99 Remove Ads', '$1.99 Hint Pack', '$9.99 VIP Puzzle'],
    description: '20,000+ high-resolution spot-the-difference visual brain puzzles with daily tournaments.',
    adsCount: 512,
    longestAdDays: 264,
    seed: 21,
  }),

  // Mid-sized & Niche performers (Period trackers, Productivity, Budget, GLP-1, AI notes)
  buildApp({
    id: '1038369065',
    bundleId: 'org.iggymedia.periodtracker',
    name: 'Flo Period & Pregnancy Tracker',
    developer: 'Flo Health Inc.',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'period',
    icon: svgIcon('✿', '#fb7185', '#e11d48'),
    rating: 4.8,
    ratingCount: 1420000,
    revenueLow: 8_500_000,
    revenueMid: 15_000_000,
    revenueHigh: 24_000_000,
    downloadsLow: 1_400_000,
    downloadsMid: 2_800_000,
    downloadsHigh: 5_200_000,
    delta7dUsd: 420_000,
    delta7dPct: 2.9,
    releaseDate: 'Oct 12, 2015',
    versionsTracked: 112,
    localesHeld: 22,
    iapTiers: ['$11.49 Monthly', '$49.99 Yearly', '$69.99Flo for Partners'],
    description: 'Cycle prediction, ovulation calendar, anonymous community chats, and partner sync.',
    adsCount: 680,
    longestAdDays: 290,
    seed: 22,
  }),
  buildApp({
    id: '657189652',
    bundleId: 'com.biowink.clue',
    name: 'Clue Period Tracker & Calendar',
    developer: 'Clue by BioWink GmbH',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'period',
    icon: svgIcon('◎', '#ef4444', '#991b1b'),
    rating: 4.7,
    ratingCount: 389000,
    revenueLow: 1_100_000,
    revenueMid: 2_600_000,
    revenueHigh: 5_800_000,
    downloadsLow: 310_000,
    downloadsMid: 720_000,
    downloadsHigh: 1_600_000,
    delta7dUsd: 55_000,
    delta7dPct: 2.2,
    releaseDate: 'Jul 09, 2013',
    versionsTracked: 94,
    localesHeld: 19,
    iapTiers: ['$9.99 Monthly Plus', '$39.99 Yearly Plus'],
    description: 'EU privacy-protected menstrual, perimenopause, and conception tracking backed by clinical research.',
    adsCount: 114,
    longestAdDays: 138,
    seed: 23,
  }),
  buildApp({
    id: '1495829322',
    bundleId: 'com.stardust.cycles',
    name: 'Stardust Period Tracker',
    developer: 'Stardust Wellness Inc.',
    category: 'Health & Fitness',
    categoryId: 'health-fitness',
    nicheSlug: 'period',
    icon: svgIcon('✦', '#8b5cf6', '#312e81'),
    rating: 4.8,
    ratingCount: 64200,
    revenueLow: 190_000,
    revenueMid: 440_000,
    revenueHigh: 980_000,
    downloadsLow: 85_000,
    downloadsMid: 195_000,
    downloadsHigh: 430_000,
    delta7dUsd: 52_000,
    delta7dPct: 13.4,
    releaseDate: 'Jun 01, 2020',
    versionsTracked: 48,
    localesHeld: 6,
    iapTiers: ['$4.99 Monthly', '$29.99 Annual'],
    description: 'End-to-end encrypted hormone and lunar-aligned cycle insights with friend & partner sharing.',
    adsCount: 67,
    longestAdDays: 88,
    seed: 24,
  }),
  buildApp({
    id: '1523682319',
    bundleId: 'com.david-smith.widgetsmith',
    name: 'Widgetsmith',
    developer: 'Cross Forward Consulting, LLC',
    category: 'Productivity',
    categoryId: 'productivity',
    nicheSlug: 'ai-notes',
    icon: svgIcon('▣', '#1e293b', '#475569'),
    rating: 4.6,
    ratingCount: 254000,
    revenueLow: 140_000,
    revenueMid: 310_000,
    revenueHigh: 720_000,
    downloadsLow: 160_000,
    downloadsMid: 360_000,
    downloadsHigh: 810_000,
    delta7dUsd: 54_000,
    delta7dPct: 21.1,
    releaseDate: 'Sep 16, 2020',
    versionsTracked: 59,
    localesHeld: 11,
    iapTiers: ['$1.99 Monthly', '$19.99 Annual Premium'],
    description: 'Deeply customizable home-screen and lock-screen widgets scheduled dynamically throughout the day.',
    adsCount: 12,
    longestAdDays: 45,
    seed: 25,
  }),
  buildApp({
    id: '1668000334',
    bundleId: 'ai.perplexity.app',
    name: 'Perplexity – Ask Anything',
    developer: 'Perplexity AI, Inc.',
    category: 'Productivity',
    categoryId: 'productivity',
    nicheSlug: 'ai-notes',
    icon: svgIcon('✳', '#0f766e', '#115e59'),
    rating: 4.9,
    ratingCount: 312000,
    revenueLow: 950_000,
    revenueMid: 2_400_000,
    revenueHigh: 5_400_000,
    downloadsLow: 410_000,
    downloadsMid: 920_000,
    downloadsHigh: 2_100_000,
    delta7dUsd: 185_000,
    delta7dPct: 8.3,
    releaseDate: 'Mar 27, 2023',
    versionsTracked: 78,
    localesHeld: 25,
    iapTiers: ['$20.00 Monthly Pro', '$200.00 Annual Pro'],
    description: 'Real-time cited answer engine with voice conversation and deep multi-step research.',
    adsCount: 95,
    longestAdDays: 109,
    seed: 26,
  }),
  buildApp({
    id: '1459319842',
    bundleId: 'com.monarchmoney.mobile',
    name: 'Monarch Money: Budget & Track',
    developer: 'Monarch Money, Inc.',
    category: 'Finance',
    categoryId: 'finance',
    nicheSlug: 'budget',
    icon: svgIcon('M', '#f97316', '#c2410c'),
    rating: 4.9,
    ratingCount: 84200,
    revenueLow: 620_000,
    revenueMid: 1_550_000,
    revenueHigh: 3_600_000,
    downloadsLow: 85_000,
    downloadsMid: 190_000,
    downloadsHigh: 440_000,
    delta7dUsd: 112_000,
    delta7dPct: 7.8,
    releaseDate: 'Jan 15, 2021',
    versionsTracked: 66,
    localesHeld: 2,
    iapTiers: ['$14.99 Monthly', '$99.99 Annual Household'],
    description: 'Collaborative household net-worth, cashflow, investment, and recurring-subscription tracker.',
    adsCount: 156,
    longestAdDays: 175,
    seed: 27,
  }),
  buildApp({
    id: '1447330651',
    bundleId: 'money.copilot.ios',
    name: 'Copilot: Track & Budget Money',
    developer: 'Copilot Money, Inc.',
    category: 'Finance',
    categoryId: 'finance',
    nicheSlug: 'budget',
    icon: svgIcon('C', '#38bdf8', '#0284c7'),
    rating: 4.8,
    ratingCount: 41900,
    revenueLow: 290_000,
    revenueMid: 710_000,
    revenueHigh: 1_650_000,
    downloadsLow: 42_000,
    downloadsMid: 96_000,
    downloadsHigh: 220_000,
    delta7dUsd: 49_000,
    delta7dPct: 7.4,
    releaseDate: 'Jan 21, 2020',
    versionsTracked: 54,
    localesHeld: 2,
    iapTiers: ['$13.00 Monthly', '$95.00 Annual'],
    description: 'Native Apple-design personal finance app with ML transaction categorization and Rollover budgets.',
    adsCount: 64,
    longestAdDays: 121,
    seed: 28,
  }),
  buildApp({
    id: '6499510249',
    bundleId: 'health.shotsy.glp1',
    name: 'Shotsy: GLP-1 Tracker',
    developer: 'Shotsy Health LLC',
    category: 'Medical',
    categoryId: 'medical',
    nicheSlug: 'glp1',
    icon: svgIcon('SH', '#06b6d4', '#0891b2'),
    rating: 4.92,
    ratingCount: 19400,
    revenueLow: 140_000,
    revenueMid: 340_000,
    revenueHigh: 810_000,
    downloadsLow: 55_000,
    downloadsMid: 130_000,
    downloadsHigh: 290_000,
    delta7dUsd: 78_000,
    delta7dPct: 29.8,
    releaseDate: 'Jun 04, 2024',
    versionsTracked: 28,
    localesHeld: 5,
    iapTiers: ['$4.99 Monthly Plus', '$29.99 Annual Plus'],
    description: 'Medication half-life estimator, injection site rotation log, protein & side-effect tracker for Ozempic/Zepbound users.',
    adsCount: 43,
    longestAdDays: 72,
    seed: 29,
  }),
  buildApp({
    id: '6479320349',
    bundleId: 'ai.coconote.ios',
    name: 'Coconote – AI Note Taker',
    developer: 'Coconote Labs LLC',
    category: 'Education',
    categoryId: 'education',
    nicheSlug: 'ai-notes',
    icon: svgIcon('CN', '#a855f7', '#7e22ce'),
    rating: 4.86,
    ratingCount: 31400,
    revenueLow: 190_000,
    revenueMid: 470_000,
    revenueHigh: 1_100_000,
    downloadsLow: 95_000,
    downloadsMid: 225_000,
    downloadsHigh: 510_000,
    delta7dUsd: 88_000,
    delta7dPct: 23.0,
    releaseDate: 'Feb 19, 2024',
    versionsTracked: 35,
    localesHeld: 14,
    iapTiers: ['$9.99 Weekly Pass', '$59.99 Study Pass Yearly'],
    description: 'Turn lecture recordings, PDFs, and YouTube links into structured notes, flashcards, and practice quizzes.',
    adsCount: 118,
    longestAdDays: 96,
    seed: 30,
  }),
];

export const MARKET_CATEGORIES: CategoryMarketItem[] = [
  {
    id: 'games',
    name: 'Games',
    indie: false,
    appsModeled: 8420,
    ios: {
      revenueMonthly: 2_840_000_000,
      downloadsMonthly: 690_000_000,
      revenueDeltaPct: { '7d': -0.3, '14d': -0.5, '30d': -0.8 },
      downloadsDeltaPct: { '7d': 1.1, '14d': 1.8, '30d': 2.4 },
    },
    android: {
      revenueMonthly: 2_120_000_000,
      downloadsMonthly: 1_850_000_000,
      revenueDeltaPct: { '7d': 0.4, '14d': 0.9, '30d': 1.2 },
      downloadsDeltaPct: { '7d': 1.6, '14d': 2.5, '30d': 3.9 },
    },
    trend79d: makeTrend(101, -0.8),
    midSizedAppIds: ['1010865877', '6743368869'],
    summary: 'Casual puzzle & hybrid-casual IAP steady; ad-monetized puzzle titles outperforming mid-core RPGs.',
  },
  {
    id: 'productivity',
    name: 'Productivity',
    indie: true,
    appsModeled: 2756,
    ios: {
      revenueMonthly: 1_100_000_000,
      downloadsMonthly: 185_000_000,
      revenueDeltaPct: { '7d': 0.8, '14d': -0.6, '30d': -1.5 },
      downloadsDeltaPct: { '7d': 2.1, '14d': 3.4, '30d': 4.8 },
    },
    android: {
      revenueMonthly: 590_000_000,
      downloadsMonthly: 310_000_000,
      revenueDeltaPct: { '7d': 1.2, '14d': 0.5, '30d': 0.9 },
      downloadsDeltaPct: { '7d': 2.8, '14d': 4.1, '30d': 6.2 },
    },
    trend79d: makeTrend(102, -1.5),
    midSizedAppIds: ['1523682319', '1668000334', '1438388363', '1225155794'],
    summary: 'AI meeting recorders, widget utilities, and ADHD visual planners capturing indie subscription spend.',
  },
  {
    id: 'photo-video',
    name: 'Photo & Video',
    indie: true,
    appsModeled: 2190,
    ios: {
      revenueMonthly: 940_000_000,
      downloadsMonthly: 210_000_000,
      revenueDeltaPct: { '7d': -0.4, '14d': -0.9, '30d': -1.2 },
      downloadsDeltaPct: { '7d': 0.7, '14d': 1.4, '30d': 2.1 },
    },
    android: {
      revenueMonthly: 510_000_000,
      downloadsMonthly: 420_000_000,
      revenueDeltaPct: { '7d': 0.2, '14d': -0.3, '30d': -0.6 },
      downloadsDeltaPct: { '7d': 1.1, '14d': 2.0, '30d': 3.2 },
    },
    trend79d: makeTrend(103, -1.2),
    midSizedAppIds: ['6445905219', '6448176203', '6670430706', '6744178534'],
    summary: 'Short-drama reel hubs and AI video caption editors lead net-new trial conversions.',
  },
  {
    id: 'health-fitness',
    name: 'Health & Fitness',
    indie: true,
    appsModeled: 2410,
    ios: {
      revenueMonthly: 780_000_000,
      downloadsMonthly: 142_000_000,
      revenueDeltaPct: { '7d': 1.9, '14d': 0.6, '30d': -0.8 },
      downloadsDeltaPct: { '7d': 3.2, '14d': 4.5, '30d': 5.1 },
    },
    android: {
      revenueMonthly: 390_000_000,
      downloadsMonthly: 245_000_000,
      revenueDeltaPct: { '7d': 2.2, '14d': 1.4, '30d': 1.8 },
      downloadsDeltaPct: { '7d': 3.8, '14d': 5.2, '30d': 6.9 },
    },
    trend79d: makeTrend(104, -0.8),
    midSizedAppIds: ['1528595748', '1596403446', '6478942469', '314498713', '1490078804'],
    summary: 'Self-care companions, 66-day habit resets, and sleep trackers sustain 45%+ annual plan attach rates.',
  },
  {
    id: 'education',
    name: 'Education',
    indie: true,
    appsModeled: 2630,
    ios: {
      revenueMonthly: 610_000_000,
      downloadsMonthly: 158_000_000,
      revenueDeltaPct: { '7d': 0.5, '14d': -1.1, '30d': -2.0 },
      downloadsDeltaPct: { '7d': 1.4, '14d': 0.8, '30d': -0.6 },
    },
    android: {
      revenueMonthly: 340_000_000,
      downloadsMonthly: 295_000_000,
      revenueDeltaPct: { '7d': 0.9, '14d': 0.2, '30d': -0.9 },
      downloadsDeltaPct: { '7d': 1.9, '14d': 1.5, '30d': 1.2 },
    },
    trend79d: makeTrend(105, -2.0),
    midSizedAppIds: ['1473021827', '6479320349'],
    summary: 'AI lecture note-takers and interactive kids bedtime audio books bucking seasonal softness.',
  },
  {
    id: 'lifestyle',
    name: 'Lifestyle',
    indie: true,
    appsModeled: 1980,
    ios: {
      revenueMonthly: 520_000_000,
      downloadsMonthly: 124_000_000,
      revenueDeltaPct: { '7d': 1.1, '14d': 0.8, '30d': 0.4 },
      downloadsDeltaPct: { '7d': 1.8, '14d': 2.3, '30d': 3.0 },
    },
    android: {
      revenueMonthly: 280_000_000,
      downloadsMonthly: 215_000_000,
      revenueDeltaPct: { '7d': 1.4, '14d': 1.1, '30d': 1.6 },
      downloadsDeltaPct: { '7d': 2.1, '14d': 3.0, '30d': 4.4 },
    },
    trend79d: makeTrend(106, 0.4),
    midSizedAppIds: ['723961236', '1495829322'],
    summary: 'Astrology/cycle hybrids, home organization, and salon booking apps expanding steady recurring revenue.',
  },
  {
    id: 'utilities',
    name: 'Utilities',
    indie: true,
    appsModeled: 3120,
    ios: {
      revenueMonthly: 460_000_000,
      downloadsMonthly: 192_000_000,
      revenueDeltaPct: { '7d': -0.2, '14d': -0.4, '30d': -0.7 },
      downloadsDeltaPct: { '7d': 0.9, '14d': 1.5, '30d': 2.2 },
    },
    android: {
      revenueMonthly: 250_000_000,
      downloadsMonthly: 390_000_000,
      revenueDeltaPct: { '7d': 0.3, '14d': 0.6, '30d': 1.1 },
      downloadsDeltaPct: { '7d': 1.5, '14d': 2.4, '30d': 3.7 },
    },
    trend79d: makeTrend(107, -0.7),
    midSizedAppIds: ['1523682319', '292987597'],
    summary: 'Document scanners, clean-up utilities, and 2FA authenticators remain reliable single-founder cash cows.',
  },
  {
    id: 'finance',
    name: 'Finance',
    indie: true,
    appsModeled: 1540,
    ios: {
      revenueMonthly: 340_000_000,
      downloadsMonthly: 96_000_000,
      revenueDeltaPct: { '7d': 0.6, '14d': -0.8, '30d': -1.7 },
      downloadsDeltaPct: { '7d': 1.5, '14d': 2.1, '30d': 2.9 },
    },
    android: {
      revenueMonthly: 195_000_000,
      downloadsMonthly: 185_000_000,
      revenueDeltaPct: { '7d': 1.0, '14d': 0.3, '30d': -0.4 },
      downloadsDeltaPct: { '7d': 2.0, '14d': 2.9, '30d': 4.1 },
    },
    trend79d: makeTrend(108, -1.7),
    midSizedAppIds: ['1459319842', '1447330651'],
    summary: 'Post-Mint household budgeters (Monarch, Copilot) commanding $95–$100/yr subscriptions with low churn.',
  },
  {
    id: 'books',
    name: 'Books',
    indie: true,
    appsModeled: 1120,
    ios: {
      revenueMonthly: 215_000_000,
      downloadsMonthly: 48_000_000,
      revenueDeltaPct: { '7d': -2.1, '14d': -5.4, '30d': -9.0 },
      downloadsDeltaPct: { '7d': -1.0, '14d': -2.8, '30d': -4.2 },
    },
    android: {
      revenueMonthly: 130_000_000,
      downloadsMonthly: 84_000_000,
      revenueDeltaPct: { '7d': -1.4, '14d': -3.9, '30d': -6.5 },
      downloadsDeltaPct: { '7d': -0.5, '14d': -1.6, '30d': -2.9 },
    },
    trend79d: makeTrend(109, -9.0),
    midSizedAppIds: ['6756558351', '1473021827'],
    summary: 'Legacy web-novel coin apps rotating spend into vertical Short Drama apps; micro-scripture apps surging.',
  },
  {
    id: 'shopping',
    name: 'Shopping',
    indie: false,
    appsModeled: 1380,
    ios: {
      revenueMonthly: 180_000_000,
      downloadsMonthly: 164_000_000,
      revenueDeltaPct: { '7d': 0.9, '14d': 0.2, '30d': -0.4 },
      downloadsDeltaPct: { '7d': 3.4, '14d': 5.1, '30d': 7.8 },
    },
    android: {
      revenueMonthly: 110_000_000,
      downloadsMonthly: 290_000_000,
      revenueDeltaPct: { '7d': 1.3, '14d': 0.8, '30d': 0.5 },
      downloadsDeltaPct: { '7d': 4.1, '14d': 6.0, '30d': 8.9 },
    },
    trend79d: makeTrend(110, -0.4),
    midSizedAppIds: ['723961236'],
    summary: 'Price-drop trackers, thrift scanners, and barcode ingredient checkers growing ahead of Q4 holiday rush.',
  },
  {
    id: 'travel',
    name: 'Travel',
    indie: true,
    appsModeled: 1040,
    ios: {
      revenueMonthly: 70_400_000,
      downloadsMonthly: 62_000_000,
      revenueDeltaPct: { '7d': 1.1, '14d': 1.9, '30d': 2.5 },
      downloadsDeltaPct: { '7d': 1.6, '14d': 2.8, '30d': 4.3 },
    },
    android: {
      revenueMonthly: 44_200_000,
      downloadsMonthly: 108_000_000,
      revenueDeltaPct: { '7d': 1.4, '14d': 2.2, '30d': 3.1 },
      downloadsDeltaPct: { '7d': 2.0, '14d': 3.5, '30d': 5.0 },
    },
    trend79d: makeTrend(111, 2.5),
    midSizedAppIds: ['1668000334', '723961236'],
    summary: 'eSIM data wallets, flight delay trackers, and AI itinerary maps up +$1.7M (+2.5%) over 30 days.',
  },
  {
    id: 'graphics-design',
    name: 'Graphics & Design',
    indie: true,
    appsModeled: 790,
    ios: {
      revenueMonthly: 92_000_000,
      downloadsMonthly: 31_000_000,
      revenueDeltaPct: { '7d': 1.4, '14d': 2.6, '30d': 3.5 },
      downloadsDeltaPct: { '7d': 2.2, '14d': 3.9, '30d': 5.7 },
    },
    android: {
      revenueMonthly: 48_000_000,
      downloadsMonthly: 64_000_000,
      revenueDeltaPct: { '7d': 1.8, '14d': 3.1, '30d': 4.4 },
      downloadsDeltaPct: { '7d': 2.7, '14d': 4.6, '30d': 6.8 },
    },
    trend79d: makeTrend(112, 3.5),
    midSizedAppIds: ['1523682319'],
    summary: 'Product mockup studios, tattoo stencil generators, and interior room restylers climbing steadily.',
  },
  {
    id: 'magazines-newspapers',
    name: 'Magazines & Newspapers',
    indie: true,
    appsModeled: 460,
    ios: {
      revenueMonthly: 84_000_000,
      downloadsMonthly: 19_500_000,
      revenueDeltaPct: { '7d': 6.8, '14d': 14.2, '30d': 23.3 },
      downloadsDeltaPct: { '7d': 4.9, '14d': 9.8, '30d': 16.4 },
    },
    android: {
      revenueMonthly: 31_000_000,
      downloadsMonthly: 29_000_000,
      revenueDeltaPct: { '7d': 5.1, '14d': 11.4, '30d': 18.7 },
      downloadsDeltaPct: { '7d': 3.8, '14d': 8.2, '30d': 13.9 },
    },
    trend79d: makeTrend(113, 23.3),
    midSizedAppIds: ['6756558351', '1668000334'],
    summary: 'Fastest-expanding store category (+23.3% 30d) fueled by audio-briefing digests and puzzle-Crossword bundles.',
  },
  {
    id: 'sports',
    name: 'Sports',
    indie: true,
    appsModeled: 880,
    ios: {
      revenueMonthly: 118_000_000,
      downloadsMonthly: 44_000_000,
      revenueDeltaPct: { '7d': -0.8, '14d': -1.9, '30d': -3.0 },
      downloadsDeltaPct: { '7d': 0.5, '14d': -0.4, '30d': -1.2 },
    },
    android: {
      revenueMonthly: 62_000_000,
      downloadsMonthly: 79_000_000,
      revenueDeltaPct: { '7d': -0.4, '14d': -1.2, '30d': -2.1 },
      downloadsDeltaPct: { '7d': 0.9, '14d': 0.2, '30d': -0.5 },
    },
    trend79d: makeTrend(114, -3.0),
    midSizedAppIds: ['6743368869'],
    summary: 'Golf swing analyzers cooling post-summer while mid-season fantasy draft & prop companions surge.',
  },
  {
    id: 'reference',
    name: 'Reference',
    indie: true,
    appsModeled: 690,
    ios: {
      revenueMonthly: 64_000_000,
      downloadsMonthly: 27_000_000,
      revenueDeltaPct: { '7d': -0.3, '14d': -0.9, '30d': -1.5 },
      downloadsDeltaPct: { '7d': 0.6, '14d': 1.1, '30d': 1.7 },
    },
    android: {
      revenueMonthly: 35_000_000,
      downloadsMonthly: 54_000_000,
      revenueDeltaPct: { '7d': 0.1, '14d': -0.4, '30d': -0.8 },
      downloadsDeltaPct: { '7d': 1.0, '14d': 1.8, '30d': 2.5 },
    },
    trend79d: makeTrend(115, -1.5),
    midSizedAppIds: ['6756558351', '1668000334'],
    summary: 'Plant/rock/coin visual identifiers and scripture study apps anchor indie revenue.',
  },
  {
    id: 'food-drink',
    name: 'Food & Drink',
    indie: true,
    appsModeled: 910,
    ios: {
      revenueMonthly: 58_000_000,
      downloadsMonthly: 52_000_000,
      revenueDeltaPct: { '7d': -1.4, '14d': -3.2, '30d': -5.6 },
      downloadsDeltaPct: { '7d': -0.8, '14d': -1.9, '30d': -3.1 },
    },
    android: {
      revenueMonthly: 33_000_000,
      downloadsMonthly: 94_000_000,
      revenueDeltaPct: { '7d': -1.0, '14d': -2.4, '30d': -4.1 },
      downloadsDeltaPct: { '7d': -0.3, '14d': -1.1, '30d': -2.0 },
    },
    trend79d: makeTrend(116, -5.6),
    midSizedAppIds: ['6499510249'],
    summary: 'Macro photo loggers and Reel-to-recipe importers outperforming generic recipe books.',
  },
  {
    id: 'medical',
    name: 'Medical',
    indie: true,
    appsModeled: 610,
    ios: {
      revenueMonthly: 51_000_000,
      downloadsMonthly: 21_000_000,
      revenueDeltaPct: { '7d': -1.1, '14d': -3.4, '30d': -5.9 },
      downloadsDeltaPct: { '7d': 0.4, '14d': -0.7, '30d': -1.8 },
    },
    android: {
      revenueMonthly: 27_000_000,
      downloadsMonthly: 38_000_000,
      revenueDeltaPct: { '7d': -0.6, '14d': -2.1, '30d': -3.8 },
      downloadsDeltaPct: { '7d': 0.9, '14d': 0.2, '30d': -0.6 },
    },
    trend79d: makeTrend(117, -5.9),
    midSizedAppIds: ['6499510249', '657189652'],
    summary: 'GLP-1 shot trackers and perimenopause logs growing briskly inside an otherwise hospital-portal heavy category.',
  },
];

export const NICHES: NicheItem[] = [
  {
    slug: 'drama',
    name: 'Short dramas',
    status: 'BEATABLE LEADERS',
    monthlyRevenue: 16_900_000,
    monthlyRevenueLabel: '$16.9M a month',
    appsCount: 84,
    topAppRevenueLabel: 'top app $3.9M',
    topAppSharePct: 23,
    medianEarningsLabel: 'median $1.4K',
    description: 'Vertical 60-second serialized dramas monetized with coin unlocks and $9.99–$14.99 weekly VIP passes.',
    gapThesis: 'Genre-specific micro-dramas (sci-fi mystery, cozy mystery, Spanish/LATAM originals) have 40% lower Meta CPI than broad romance.',
    appIds: ['6445905219', '6448176203', '6670430706', '6504849169', '6514312894'],
  },
  {
    slug: 'habit',
    name: 'Habit & self-care',
    status: 'BEATABLE LEADERS',
    monthlyRevenue: 14_200_000,
    monthlyRevenueLabel: '$14.2M a month',
    appsCount: 146,
    topAppRevenueLabel: 'top app $3.7M',
    topAppSharePct: 26,
    medianEarningsLabel: 'median $2.1K',
    description: 'Gamified self-care pets, ADHD visual routines, and structured 66-day discipline challenges.',
    gapThesis: 'Users complain about aggressive hard paywalls; gentle virtual-pet or co-op partner accountability loops retain 2.4x better.',
    appIds: ['1528595748', '723961236', '1596403446', '1438388363', '1225155794'],
  },
  {
    slug: 'sleep',
    name: 'Sleep sounds',
    status: 'BEATABLE LEADERS',
    monthlyRevenue: 11_400_000,
    monthlyRevenueLabel: '$11.4M a month',
    appsCount: 112,
    topAppRevenueLabel: 'top app $2.1M',
    topAppSharePct: 18,
    medianEarningsLabel: 'median $1.8K',
    description: 'Ambient noise mixers, snore/sleep-talk recorders, binaural beats, and bedtime stories.',
    gapThesis: 'No single leader holds >20% share; localized sleep audio (KR/JP/ES) and tinnitus/ADHD brown-noise niches convert cleanly.',
    appIds: ['314498713', '1490078804', '1619362440', '292987597', '1083248251'],
  },
  {
    slug: 'period',
    name: 'Period trackers',
    status: 'CROWDED',
    monthlyRevenue: 22_100_000,
    monthlyRevenueLabel: '$22.1M a month',
    appsCount: 128,
    topAppRevenueLabel: 'top app $15.0M',
    topAppSharePct: 68,
    medianEarningsLabel: 'median $200',
    description: 'Cycle calendars, ovulation predictors, fertility logs, and hormone phase wellness guides.',
    gapThesis: 'Flo captures 68% of category dollars; challengers only win with sharp wedges like local-only encryption, PCOS, or perimenopause.',
    appIds: ['1038369065', '657189652', '1495829322'],
  },
  {
    slug: 'budget',
    name: 'Budget & expense',
    status: 'BEATABLE LEADERS',
    monthlyRevenue: 9_800_000,
    monthlyRevenueLabel: '$9.8M a month',
    appsCount: 94,
    topAppRevenueLabel: 'top app $1.6M',
    topAppSharePct: 16,
    medianEarningsLabel: 'median $3.2K',
    description: 'Household net-worth dashboards, couples expense splitters, and zero-based envelope planners.',
    gapThesis: 'High willingness to pay ($80–$100/yr) for couples-first cashflow and non-Plaid manual/CSV privacy workflows.',
    appIds: ['1459319842', '1447330651', '6743368869'],
  },
  {
    slug: 'glp1',
    name: 'GLP-1 & metabolic logs',
    status: 'EARLY GAP',
    monthlyRevenue: 3_400_000,
    monthlyRevenueLabel: '$3.4M a month',
    appsCount: 31,
    topAppRevenueLabel: 'top app $540K',
    topAppSharePct: 16,
    medianEarningsLabel: 'median $6.4K',
    description: 'Injection dose half-life curves, protein/fiber minimums, and side-effect logs for GLP-1 users.',
    gapThesis: 'Highest median earnings per app ($6.4K/mo) with only 31 active competitors and strong organic App Store keyword volume.',
    appIds: ['6499510249', '6478942469', '1528595748'],
  },
  {
    slug: 'faith',
    name: 'Faith & prayer',
    status: 'EARLY GAP',
    monthlyRevenue: 8_600_000,
    monthlyRevenueLabel: '$8.6M a month',
    appsCount: 63,
    topAppRevenueLabel: 'top app $1.9M',
    topAppSharePct: 22,
    medianEarningsLabel: 'median $4.1K',
    description: 'Micro-scripture feeds, audio rosary/prayer habits, and anti-doomscrolling devotionals.',
    gapThesis: 'Short-form UGC ad hooks on Meta are scaling new entrants from $0 to $400K+/mo in under 6 months.',
    appIds: ['6756558351', '1473021827'],
  },
  {
    slug: 'ai-notes',
    name: 'AI study & note-takers',
    status: 'BEATABLE LEADERS',
    monthlyRevenue: 7_900_000,
    monthlyRevenueLabel: '$7.9M a month',
    appsCount: 77,
    topAppRevenueLabel: 'top app $2.4M',
    topAppSharePct: 30,
    medianEarningsLabel: 'median $2.9K',
    description: 'Lecture-to-flashcard recorders, voice memo synthesizers, and cited research assistants.',
    gapThesis: 'Semester-driven spikes with strong TikTok/Reels creator referrals among nursing, law, and medical students.',
    appIds: ['6479320349', '1668000334', '6744178534', '1523682319'],
  },
];

export const TICKER_ITEMS: TickerItem[] = [
  { id: 't1', kind: 'MOVING', label: 'MeAgain: GLP-1 Tracker App', delta: '+$190K', positive: true, appId: '6744178534' },
  { id: 't2', kind: 'MOVING', label: 'Readmio: Kids Books Read Aloud', delta: '+$120K', positive: true, appId: '1473021827' },
  { id: 't3', kind: 'MOVING', label: 'Draft Showdown', delta: '+$80K', positive: true, appId: '6743368869' },
  { id: 't4', kind: 'TECHCRUNCH', label: 'Vibe-coding solo founders now account for 19% of new iOS Top-200 Subscription challengers' },
  { id: 't5', kind: 'MOVING', label: 'Scroll The Bible (id6756558351)', delta: 'Est. +$38K', positive: true, appId: '6756558351' },
  { id: 't6', kind: 'AD SURGE', label: 'Life Reset: 66-Day Challenge scaled to 178 active Meta creatives', delta: '+35.3%', positive: true, appId: '6478942469' },
  { id: 't7', kind: 'HACKER NEWS', label: 'Show HN: How we modeled App Store gross revenue bands from public rating velocity & category LTV' },
  { id: 't8', kind: 'MOVING', label: 'Shotsy: GLP-1 Tracker', delta: '+$78K', positive: true, appId: '6499510249' },
  { id: 't9', kind: 'MOVING', label: 'Coconote – AI Note Taker', delta: '+$88K', positive: true, appId: '6479320349' },
];

// Cache for live-fetched Apple iTunes apps so clicking into `/apps/ios/:id` works seamlessly!
export const LIVE_APP_CACHE = new Map<string, AppRecord>();

interface ItunesSoftwareItem {
  trackId: number;
  bundleId?: string;
  trackName: string;
  artistName: string;
  primaryGenreName?: string;
  artworkUrl512?: string;
  artworkUrl100?: string;
  averageUserRating?: number;
  userRatingCount?: number;
  releaseDate?: string;
  currentVersionReleaseDate?: string;
  version?: string;
  formattedPrice?: string;
  price?: number;
  description?: string;
  screenshotUrls?: string[];
  languageCodesISO2A?: string[];
  trackViewUrl?: string;
}

const GENRE_ARPU_MULTIPLIER: Record<string, { mult: number; catId: string; niche: string }> = {
  'Health & Fitness': { mult: 4.8, catId: 'health-fitness', niche: 'habit' },
  Finance: { mult: 5.4, catId: 'finance', niche: 'budget' },
  Productivity: { mult: 4.1, catId: 'productivity', niche: 'ai-notes' },
  Education: { mult: 3.6, catId: 'education', niche: 'ai-notes' },
  Lifestyle: { mult: 3.5, catId: 'lifestyle', niche: 'habit' },
  Entertainment: { mult: 3.9, catId: 'photo-video', niche: 'drama' },
  'Photo & Video': { mult: 4.0, catId: 'photo-video', niche: 'drama' },
  Books: { mult: 3.4, catId: 'books', niche: 'faith' },
  Medical: { mult: 4.6, catId: 'medical', niche: 'glp1' },
  Games: { mult: 2.8, catId: 'games', niche: 'sleep' },
};

const ANDROID_GENRE_MAP: Record<string, string> = {
  HEALTH_AND_FITNESS: 'Health & Fitness',
  'Health & Fitness': 'Health & Fitness',
  FINANCE: 'Finance',
  Finance: 'Finance',
  PRODUCTIVITY: 'Productivity',
  Productivity: 'Productivity',
  EDUCATION: 'Education',
  Education: 'Education',
  LIFESTYLE: 'Lifestyle',
  Lifestyle: 'Lifestyle',
  ENTERTAINMENT: 'Entertainment',
  Entertainment: 'Entertainment',
  PHOTOGRAPHY: 'Photo & Video',
  VIDEO_PLAYERS: 'Photo & Video',
  BOOKS_AND_REFERENCE: 'Books',
  'Books & Reference': 'Books',
  MEDICAL: 'Medical',
  Medical: 'Medical',
  TRAVEL_AND_LOCAL: 'Lifestyle',
  'Travel & Local': 'Lifestyle',
  MAPS_AND_NAVIGATION: 'Lifestyle',
  'Maps & Navigation': 'Lifestyle',
  SOCIAL: 'Entertainment',
  Social: 'Entertainment',
  SHOPPING: 'Lifestyle',
  Shopping: 'Lifestyle',
};

function hashStringInt(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export interface CleanGooglePlayApp {
  appId: string;
  title: string;
  developer: string;
  icon?: string;
  genre?: string;
  score?: number;
  ratings?: number;
  installs?: string;
  minInstalls?: number;
  maxInstalls?: number;
  free?: boolean;
  priceText?: string;
  summary?: string;
  description?: string;
  released?: string;
  updated?: string;
  version?: string;
  recentChanges?: string;
  screenshots?: string[];
  contentRating?: string;
  url?: string;
  histogram?: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function parseInstallsNumber(installs?: string, exact?: number, min?: number): number {
  if (typeof exact === 'number' && exact > 0) return exact;
  if (typeof min === 'number' && min > 0) return Math.round(min * 1.45);
  if (!installs) return 120_000;
  const digits = Number(installs.replace(/[^0-9]/g, ''));
  return digits > 0 ? Math.round(digits * 1.35) : 120_000;
}

export function mapGooglePlayToAppRecord(item: CleanGooglePlayApp): AppRecord {
  const rawGenre = item.genre || 'Productivity';
  const normalizedGenre = ANDROID_GENRE_MAP[rawGenre] || rawGenre;
  const cfg = GENRE_ARPU_MULTIPLIER[normalizedGenre] || {
    mult: 3.1,
    catId: 'utilities',
    niche: 'habit',
  };

  const totalInstalls = parseInstallsNumber(item.installs, item.maxInstalls, item.minInstalls);
  const ratings = Math.max(
    15,
    item.ratings || Math.max(25, Math.round(totalInstalls * 0.018))
  );
  const ageYears = item.released
    ? Math.max(
        0.35,
        (Date.now() - new Date(item.released).getTime()) / (365.25 * 86400 * 1000)
      )
    : 2.4;

  // Model monthly Android installs & gross revenue range from verified Google Play lifetime installs & age
  const monthlyFromInstalls = totalInstalls / Math.max(4, ageYears * 12);
  const downloadsMid = Math.max(
    1_500,
    Math.min(18_000_000, Math.round(monthlyFromInstalls * 0.92))
  );
  // Google Play consumer subscription RPD is typically ~0.42x of iOS RPD
  const revenueMid = Math.max(
    2_500,
    Math.min(24_000_000, Math.round(downloadsMid * (cfg.mult * 0.34)))
  );
  const revenueLow = Math.round(revenueMid * 0.42);
  const revenueHigh = Math.round(revenueMid * 2.3);
  const downloadsLow = Math.round(downloadsMid * 0.55);
  const downloadsHigh = Math.round(downloadsMid * 1.85);

  const h = hashStringInt(item.appId);
  const hashDelta = (h % 27) - 8;
  const delta7dPct = Number((hashDelta === 0 ? 5.8 : hashDelta * 1.1).toFixed(1));
  const delta7dUsd = Math.round((revenueMid * (delta7dPct / 100)) / 4);
  const adsCount = Math.max(4, Math.min(540, Math.round(Math.sqrt(revenueMid) * 0.16)));
  const longestAdDays = Math.max(10, (h % 145) + 16);

  const app = buildApp({
    id: item.appId,
    platform: 'android',
    bundleId: item.appId,
    name: item.title || item.appId,
    developer: item.developer || 'Google Play Publisher',
    category: normalizedGenre,
    categoryId: cfg.catId,
    nicheSlug: cfg.niche,
    icon:
      item.icon ||
      svgIcon((item.title || 'GP').slice(0, 2).toUpperCase(), '#10b981', '#047857'),
    rating: Number((item.score && item.score > 0 ? item.score : 4.5).toFixed(2)),
    ratingCount: ratings,
    revenueLow,
    revenueMid,
    revenueHigh,
    downloadsLow,
    downloadsMid,
    downloadsHigh,
    confidence: item.maxInstalls || ratings > 2000 ? 'medium' : 'modeled',
    delta7dUsd,
    delta7dPct,
    releaseDate: item.released || 'Google Play Live',
    versionsTracked: Math.max(6, (h % 44) + 8),
    localesHeld: 18,
    iapTiers: ['$4.99 Monthly Plan', '$29.99 Annual Plan', '$59.99 Pro Tier'],
    description:
      item.description ||
      item.summary ||
      `${item.title} by ${item.developer || 'Publisher'} on Google Play.`,
    adsCount,
    longestAdDays,
    seed: h % 97,
  });

  app.isLiveFetched = true;
  app.realTrackId = item.appId;
  app.installsLabel = item.installs || `${formatCountCompact(totalInstalls)}+`;
  if (item.maxInstalls) app.exactInstalls = item.maxInstalls;
  if (item.histogram) app.ratingHistogram = item.histogram;
  app.contentAdvisoryRating = item.contentRating || 'Everyone';
  app.priceLabel =
    item.priceText && item.priceText !== '0' && item.priceText !== 'Free'
      ? `${item.priceText} · Google Play`
      : 'Free · In-App Purchases';
  app.storeUrl =
    item.url || `https://play.google.com/store/apps/details?id=${encodeURIComponent(item.appId)}`;
  if (item.screenshots && item.screenshots.length > 0) {
    app.screenshots = item.screenshots.slice(0, 6);
    app.uxScreens = app.uxScreens.map((scr, idx) => ({
      ...scr,
      screenshotUrl: item.screenshots?.[idx] || scr.screenshotUrl,
    }));
  }
  if (item.version || item.recentChanges) {
    app.versions[0] = {
      version: item.version || 'Current',
      date: item.updated || 'Recent release',
      notes:
        item.recentChanges?.trim() ||
        'Live Google Play release tracked via AppLedger Store Indexer.',
    };
  }

  LIVE_APP_CACHE.set(app.id, app);
  return app;
}

export function mapItunesToAppRecord(item: ItunesSoftwareItem): AppRecord {
  const existing = SEEDED_APPS.find((a) => a.id === String(item.trackId));
  if (existing) {
    if (item.artworkUrl512 || item.artworkUrl100) {
      existing.icon = item.artworkUrl512 || item.artworkUrl100 || existing.icon;
    }
    if (item.screenshotUrls && item.screenshotUrls.length > 0) {
      existing.screenshots = item.screenshotUrls.slice(0, 6);
    }
    return existing;
  }

  const genre = item.primaryGenreName || 'Productivity';
  const cfg = GENRE_ARPU_MULTIPLIER[genre] || { mult: 3.2, catId: 'utilities', niche: 'habit' };
  const ratings = Math.max(25, item.userRatingCount || 180);
  const ageYears = item.releaseDate
    ? Math.max(0.35, (Date.now() - new Date(item.releaseDate).getTime()) / (365.25 * 86400 * 1000))
    : 2.0;

  // Modeled monthly rating velocity -> active install & gross revenue range
  const monthlyNewRatings = ratings / (ageYears * 12);
  const downloadsMid = Math.max(2_500, Math.min(8_500_000, Math.round(monthlyNewRatings * 42)));
  const revenueMid = Math.max(4_000, Math.min(28_000_000, Math.round(downloadsMid * (cfg.mult * 0.62))));
  const revenueLow = Math.round(revenueMid * 0.42);
  const revenueHigh = Math.round(revenueMid * 2.35);
  const downloadsLow = Math.round(downloadsMid * 0.45);
  const downloadsHigh = Math.round(downloadsMid * 2.25);

  const hash = (item.trackId % 29) - 9;
  const delta7dPct = Number((hash === 0 ? 6.4 : hash * 1.15).toFixed(1));
  const delta7dUsd = Math.round((revenueMid * (delta7dPct / 100)) / 4);
  const adsCount = Math.max(6, Math.min(620, Math.round(Math.sqrt(revenueMid) * 0.18)));
  const longestAdDays = Math.max(12, (item.trackId % 170) + 18);

  const app = buildApp({
    id: String(item.trackId),
    platform: 'ios',
    bundleId: item.bundleId || `com.ios.app.${item.trackId}`,
    name: item.trackName,
    developer: item.artistName,
    category: genre,
    categoryId: cfg.catId,
    nicheSlug: cfg.niche,
    icon: item.artworkUrl512 || item.artworkUrl100 || svgIcon(item.trackName.slice(0, 2).toUpperCase(), '#3b82f6', '#1d4ed8'),
    rating: Number((item.averageUserRating || 4.7).toFixed(2)),
    ratingCount: ratings,
    revenueLow,
    revenueMid,
    revenueHigh,
    downloadsLow,
    downloadsMid,
    downloadsHigh,
    confidence: ratings > 5000 ? 'medium' : 'modeled',
    delta7dUsd,
    delta7dPct,
    releaseDate: item.releaseDate
      ? new Date(item.releaseDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'Mar 12, 2023',
    versionsTracked: Math.max(8, (item.trackId % 55) + 9),
    localesHeld: item.languageCodesISO2A?.length || 12,
    iapTiers: ['$6.99 Weekly Trial', '$9.99 Monthly Pro', '$49.99 Annual Plan'],
    description: item.description || `${item.trackName} by ${item.artistName} on the iOS App Store.`,
    adsCount,
    longestAdDays,
    seed: item.trackId % 97,
  });

  app.isLiveFetched = true;
  app.priceLabel = item.formattedPrice ? `${item.formattedPrice} · In-App Purchases` : 'Free · In-App Purchases';
  app.screenshots = (item.screenshotUrls || []).slice(0, 6);
  app.storeUrl = item.trackViewUrl;
  if (item.version) {
    app.versions[0] = {
      version: item.version,
      date: item.currentVersionReleaseDate
        ? new Date(item.currentVersionReleaseDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'Recent release',
      notes: 'Live App Store build tracked via AppLedger Store Indexer.',
    };
  }

  LIVE_APP_CACHE.set(app.id, app);
  return app;
}



export const LEGACY_APP_ID_REDIRECTS: Record<string, string> = {
  "449122020": "314498713",
  "737467725": "723961236",
  "1083248271": "1083248251",
  "1458764301": "1490078804",
  "1477289100": "1459319842",
  "1495829361": "1495829322",
  "1501412399": "1010865877",
  "1514239912": "1473021827",
  "1523689910": "1523682319",
  "1589221011": "1619362440",
  "1590860666": "1596403446",
  "1640300501": "6445905219",
  "1664521802": "6448176203",
  "6472991203": "6670430706",
  "6468110404": "6504849169",
  "6502448905": "6514312894",
  "6504882109": "6744178534",
  "6479102344": "6743368869",
  "6499018231": "6756558351",
  "6476198201": "6478942469",
  "6503912881": "6499510249",
  "6478229012": "6479320349"
};

export const FEATURED_VERIFIED_REPORT_IDS: string[] = [
  '6756558351', // Scroll The Bible
  '1528595748', // Finch: Self-Care Pet
  '1459319842', // Monarch: Budget & Track Money
  '6499510249', // Shotsy GLP-1 Tracker
  '6479320349', // Coconote - AI Note Taker
];

const VERIFIED_APPLE_METADATA: Record<string, {
  name: string;
  developer: string;
  bundleId: string;
  icon: string;
  storeUrl: string;
  rating: number;
  ratingCount: number;
  releaseDate: string;
  releaseIso: string;
  version: string;
  versionDate: string;
  screenshots: string[];
  localesHeld: number;
  contentAdvisoryRating: string;
  fileSizeMb?: number;
  primaryGenreName: string;
  shortDesc: string;
}> = {
  "292987597": {
    "name": "White Noise Lite",
    "developer": "TMSOFT",
    "bundleId": "com.tmsoft.WhiteNoiseLite",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/36/21/79/36217900-5706-ae14-5643-684271a3c0ad/AppIconFree-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/white-noise-lite/id292987597",
    "rating": 4.82,
    "ratingCount": 280652,
    "releaseDate": "Oct 15, 2008",
    "releaseIso": "2008-10-16T00:49:33Z",
    "version": "9.5",
    "versionDate": "Dec 4, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/2d/64/8d/2d648d7d-ae05-4974-7882-9d1d89167d90/0_APP_IPHONE_55_0.png/392x696bb.png",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/a2/2c/81/a22c81f2-5225-b3f5-c76b-5ca0bc45b9b8/1_APP_IPHONE_55_1.png/392x696bb.png"
    ],
    "localesHeld": 3,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 91.6,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Recommended as a miracle for better sleep! Find out why the world is sleeping better with White Noise.\n\nDo you have trouble going to sleep? Are you traveling on a plane and need a quick power nap? Does your newborn baby "
  },
  "314498713": {
    "name": "BetterSleep: Relax and Sleep",
    "developer": "Ipnos Software Inc.",
    "bundleId": "com.ilbsoft.irelax",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/68/7a/7e/687a7e05-0a12-5d0d-c3c4-90a7d95d93e3/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/bettersleep-relax-and-sleep/id314498713",
    "rating": 4.74,
    "ratingCount": 390977,
    "releaseDate": "May 6, 2009",
    "releaseIso": "2009-05-07T02:44:52Z",
    "version": "26.22",
    "versionDate": "Dec 1, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/9c/e4/3a/9ce43a0c-6e4a-cab4-ff46-63613ad15d8f/d4cc3231-38aa-4c20-851f-1edebeab942d_BetterSleep__Green.png/392x696bb.png",
      "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ec/a6/ee/eca6ee39-90f9-b045-e3c0-c5c5bb9b4e2e/51945210-14ff-4587-ace1-9baa6b0f8449_BetterSleep__Brown.png/392x696bb.png"
    ],
    "localesHeld": 10,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 306.3,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "→ “Best app for sleep” – Reviewed.com\n→ Named Apple’s \"App of the Day\" over 65 times\n→ “The most positively reviewed app in the history of the Apple Store” – Business Insider\n\nEnjoy full access to BetterSleep during your"
  },
  "657189652": {
    "name": "Clue Period & Cycle Tracker",
    "developer": "BioWink GmbH",
    "bundleId": "com.helloclue.clue",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/5c/5c/8d/5c5c8d88-ed2b-6240-bf59-1f2bc6139865/AppIcon-0-0-1x_U007ephone-0-1-0-sRGB-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/clue-period-cycle-tracker/id657189652",
    "rating": 4.76,
    "ratingCount": 409622,
    "releaseDate": "Jul 9, 2013",
    "releaseIso": "2013-07-09T22:34:14Z",
    "version": "305.0",
    "versionDate": "Dec 2, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/67/b4/a4/67b4a478-925c-7d03-47d0-602c260a8fbc/1.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/99/3c/0e/993c0e73-5c9a-4a2e-838e-16eaa36f5f00/2.jpg/320x480bb.jpg"
    ],
    "localesHeld": 27,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 327.2,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Understand your body. Plan around your cycle. Know what’s coming next.\n\nClue is the #1 women-led period and cycle tracker – science-backed, privacy-first, and built to help you live in sync with your cycle.\n\nTrusted by m"
  },
  "723961236": {
    "name": "Booksy for Customers",
    "developer": "Booksy",
    "bundleId": "com.sensi.BooksyCUST",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/7e/7f/3f/7e7f3fe2-2d0c-a529-3f93-cefbab79b034/AppIcon-0-0-1x_U007emarketing-0-6-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/booksy-for-customers/id723961236",
    "rating": 4.92,
    "ratingCount": 864485,
    "releaseDate": "Oct 21, 2013",
    "releaseIso": "2013-10-21T21:33:48Z",
    "version": "26.12.0100",
    "versionDate": "Dec 3, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/c1/89/62/c1896240-43e8-e6f6-642c-72e94bc0b1eb/iOS-1242x2208-v1-1_US.png/392x696bb.png",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/8b/68/8e/8b688e26-7ee9-93e6-473c-77f987873a96/iOS-1242x2208-v1-2_US.png/392x696bb.png"
    ],
    "localesHeld": 8,
    "contentAdvisoryRating": "17+",
    "fileSizeMb": 196.8,
    "primaryGenreName": "Lifestyle",
    "shortDesc": "Self-care, on your schedule. Instantly book with your favorite beauty and wellness providers, anytime and anywhere.\n\nJoin over 50 million clients who use Booksy to find and book top-rated beauty and wellness professional"
  },
  "1010865877": {
    "name": "YNAB: Budget & Money Planner",
    "developer": "You Need A Budget LLC",
    "bundleId": "com.youneedabudget.evergreen.YNAB-Evergreen",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/2f/0c/bd/2f0cbd77-2fb7-2504-e010-561ea6541819/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/ynab-budget-money-planner/id1010865877",
    "rating": 4.79,
    "ratingCount": 62419,
    "releaseDate": "Oct 19, 2015",
    "releaseIso": "2015-10-20T04:08:52Z",
    "version": "26.46",
    "versionDate": "Dec 2, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/a1/bc/61/a1bc6100-b134-be1e-c10e-9586a1654516/iPhone69_USD_1.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/8e/e9/7e/8ee97e13-0ab6-6c6a-4424-f476affe0e04/iPhone69_USD_2.png/320x480bb.jpg"
    ],
    "localesHeld": 1,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 160.9,
    "primaryGenreName": "Finance",
    "shortDesc": "Have you ever worried about money? You are not alone. \n\nDownload YNAB, get good at money, and never worry about money again.\n\n“We started YNAB January 1st with $37 saved and ended the year with $42,000. Plus we paid $14,"
  },
  "1038369065": {
    "name": "Flo Cycle & Period Tracker",
    "developer": "FLO HEALTH UK LIMITED",
    "bundleId": "org.iggymedia.periodtracker",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/09/1d/cc/091dccd7-63a6-5dab-eb96-441f19468969/AppIcon-0-0-1x_U007ephone-0-1-0-0-sRGB-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/flo-cycle-period-tracker/id1038369065",
    "rating": 4.74,
    "ratingCount": 2041270,
    "releaseDate": "Oct 3, 2015",
    "releaseIso": "2015-10-03T22:28:36Z",
    "version": "10.12.0",
    "versionDate": "Dec 2, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/af/b2/35/afb2357f-67c2-674a-ebdd-3b8e841f0827/dc2385c1-7289-4611-8b0c-d4c40433351b_EN_0424_ios_SET068_v1-2_1242x2208_screenshot.jpg/392x696bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/7c/37/8b/7c378bdc-a4f4-c6d2-4dbc-4ed72c7b8fca/e24a5239-9e85-4d7b-9e21-5d2ffb349588_EN_1223_ios_SET068_v1-3_1242x2208_screenshot.jpg/392x696bb.jpg"
    ],
    "localesHeld": 21,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 362.9,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Flo Health is a science-backed cycle, ovulation, pregnancy, and period tracker with over 570 million downloads worldwide.*\n\nTrack your period (regular or irregular), predict ovulation, learn to spot fertile signs, follow"
  },
  "1083248251": {
    "name": "White Noise Deep Sleep Sounds",
    "developer": "Slumber Studios, LLC",
    "bundleId": "com.kitefaster.MagicBabySleeperFree",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/1d/8c/9e/1d8c9e8d-b5ad-fa59-9b99-3a918601eae7/classic_icon-0-0-1x_U007epad-0-1-0-sRGB-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/white-noise-deep-sleep-sounds/id1083248251",
    "rating": 4.79,
    "ratingCount": 212194,
    "releaseDate": "Feb 17, 2016",
    "releaseIso": "2016-02-17T19:28:38Z",
    "version": "3.46.0",
    "versionDate": "Nov 12, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/7a/f8/9e/7af89e85-a797-c44f-5413-2d539e5e5ae1/Image_103.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/7f/f9/42/7ff9428f-3786-2711-9012-02052633d301/Image_65.jpg/320x480bb.jpg"
    ],
    "localesHeld": 33,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 192.5,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "** Relaxing Scenes and Sounds ** — Apple\n** Best White Noise Machines for Sleep ** — ABC News\n** The Ultimate Guide to Sleep Sounds ** — Health.com\n\nSay goodbye to sleepless nights and fussy babies. White Noise and Deep "
  },
  "1225155794": {
    "name": "Flora - Green Focus",
    "developer": "AppFinca Inc.",
    "bundleId": "com.appfinca.flora.ios",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ca/1c/f6/ca1cf617-2313-efe5-2d7a-e8b793cb5c5a/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/flora-green-focus/id1225155794",
    "rating": 4.76,
    "ratingCount": 83093,
    "releaseDate": "Sep 6, 2017",
    "releaseIso": "2017-09-07T03:35:11Z",
    "version": "3.7.43",
    "versionDate": "Oct 30, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource124/v4/4a/ee/da/4aeeda37-9335-bb46-dda5-c8e350d380e1/09096b17-d6ba-4b0b-a59d-48473587dc05_poster_1_-_8p@3x.png/392x696bb.png",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource114/v4/fa/b5/e9/fab5e933-f516-bb13-5ffe-f195612983a0/46c3147f-6c12-4952-9ca8-5c66f5a6a1a5_poster_w_-_8p@3x.png/392x696bb.png"
    ],
    "localesHeld": 3,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 661.5,
    "primaryGenreName": "Productivity",
    "shortDesc": "Flora is a new way to stay off your phone, clear to-do lists, and build positive, life-changing habits. Whenever you want to make progress towards your goals, plant a seed in Flora. As you work hard, the seed will grow i"
  },
  "1438388363": {
    "name": "Habit Tracker",
    "developer": "InnerGrow",
    "bundleId": "com.davetech.habit",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/07/95/e5/0795e519-5829-2183-44bf-3b818f976af7/AppIcon-pink-gr-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/habit-tracker/id1438388363",
    "rating": 4.79,
    "ratingCount": 149558,
    "releaseDate": "Jan 31, 2019",
    "releaseIso": "2019-01-31T09:10:14Z",
    "version": "2.15.15",
    "versionDate": "Nov 26, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/5c/b8/05/5cb8051e-e125-e84e-f0b5-2551b6e9d69d/_U767d1.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/13/5d/32/135d32df-678d-5c7e-d940-4f16d5c4e396/_U767d2.jpg/320x480bb.jpg"
    ],
    "localesHeld": 11,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 303.3,
    "primaryGenreName": "Productivity",
    "shortDesc": "Habit Tracker: A simple daily planner to schedule and track your routine, making it easy to build lasting habits. \nJoin 15M+ happy users, achieve your goals, and make every day count!\nMore than a self-care companion, it "
  },
  "1447330651": {
    "name": "Copilot: Track & Budget Money",
    "developer": "Copilot Money, Inc.",
    "bundleId": "com.copilot.production",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/ce/ad/80/cead80e6-919c-3c03-541b-b2cbf2efebd7/AppIcon-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/copilot-track-budget-money/id1447330651",
    "rating": 4.75,
    "ratingCount": 31291,
    "releaseDate": "Aug 19, 2019",
    "releaseIso": "2019-08-19T16:11:05Z",
    "version": "9.0.1",
    "versionDate": "Dec 4, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/72/60/e1/7260e1ba-be36-20c1-4da3-4d63240f07ce/App_store_01_-_A.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/df/70/7b/df707bf8-41cd-ed0c-1b5b-54aff788cff6/App_store_02.jpg/320x480bb.jpg"
    ],
    "localesHeld": 1,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 345.8,
    "primaryGenreName": "Finance",
    "shortDesc": "Your whole financial life in one beautiful app, with an AI assistant that keeps it in order.\n\nApple Editors’ Choice. Apple Design Award Finalist. 4.8 stars from 31,000+ reviews.\n\n\"Made the jump from Mint years ago and ne"
  },
  "1459319842": {
    "name": "Monarch: Budget & Track Money",
    "developer": "Monarch Money, Inc.",
    "bundleId": "com.monarchmoney.mobile",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/84/8e/9d/848e9dc9-9272-35ed-d969-ef3b3890e3df/AppIcon-Default-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/monarch-budget-track-money/id1459319842",
    "rating": 4.89,
    "ratingCount": 121783,
    "releaseDate": "Nov 18, 2020",
    "releaseIso": "2020-11-18T08:00:00Z",
    "version": "2.0.137",
    "versionDate": "Dec 3, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/c5/bd/a2/c5bda240-40ca-410c-3b96-697c106c0820/AppStore_Mobile_Frame1_1179x2556.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/b6/7b/74/b67b7498-143b-571e-85db-ac2f30b5999b/AppStore_Mobile_Frame2_1179x2556.jpg/320x480bb.jpg"
    ],
    "localesHeld": 1,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 96.3,
    "primaryGenreName": "Finance",
    "shortDesc": "Consider Monarch your home base for money clarity. Simplify your finances by bringing all your accounts into one easy view, have confidence in always knowing where your money is and where it's going, and collaborate with"
  },
  "1473021827": {
    "name": "Readmio: Kids Books Read Aloud",
    "developer": "Readmio",
    "bundleId": "com.readmio.Readmio-iOS",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/6a/a4/9f/6aa49f0f-c21d-47aa-3e5e-a02a9d44d91b/AppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/readmio-kids-books-read-aloud/id1473021827",
    "rating": 4.86,
    "ratingCount": 2918,
    "releaseDate": "Oct 9, 2023",
    "releaseIso": "2023-10-09T07:00:00Z",
    "version": "2.8.0",
    "versionDate": "Dec 2, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/c7/3a/9f/c73a9f28-7d6d-eb9b-355f-8e651fe80fdf/Screenshot_1.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/bf/f7/57/bff7570b-24b3-be0b-f5ef-186a7180afa2/Screenshot_2.png/320x480bb.jpg"
    ],
    "localesHeld": 13,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 134.3,
    "primaryGenreName": "Books",
    "shortDesc": "Hundreds of enchanting stories brimming with surprises, entertainment, and wisdom, elevated by a captivating audio adventure for kids. When you read aloud, the app responds to your voice with delightful sounds and music."
  },
  "1490078804": {
    "name": "ShutEye®: Sleep Tracker, Sound",
    "developer": "Enerjoy Pte. Ltd.",
    "bundleId": "health.sleep.sounds.tracker.alarm.calm",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/c1/6a/f4/c16af4af-acff-377c-a5c5-b832eede65d2/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/shuteye-sleep-tracker-sound/id1490078804",
    "rating": 4.76,
    "ratingCount": 350685,
    "releaseDate": "Dec 9, 2019",
    "releaseIso": "2019-12-09T08:00:00Z",
    "version": "3.6.5",
    "versionDate": "Dec 4, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/02/e7/70/02e77044-0d09-891e-2f78-a1f14ca91ae3/1.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/93/77/75/93777522-d01c-7e18-4e1b-1f31605179b0/2.png/320x480bb.jpg"
    ],
    "localesHeld": 8,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 736.7,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Struggling with Sleep? Improve your rest with ShutEye®’s relaxing sounds and comprehensive sleep tracker app.\n\nAfter a hectic day, does sleep feel elusive? ShutEye® is here to ensure you get the restful sleep you need.\n\n"
  },
  "1495829322": {
    "name": "Stardust Period Tracker",
    "developer": "Stardust App LLC (New York)",
    "bundleId": "com.stardust.stardustapp",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/46/3d/41/463d41bc-77aa-7c79-13bb-38592f4c6273/AppIcon-0-0-1x_U007ephone-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/stardust-period-tracker/id1495829322",
    "rating": 4.76,
    "ratingCount": 122451,
    "releaseDate": "Jan 24, 2020",
    "releaseIso": "2020-01-24T08:00:00Z",
    "version": "4.0.5",
    "versionDate": "Dec 3, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/1d/12/e6/1d12e6a1-3c82-f88d-8675-69253e4d2dee/AppStore_6_5_01.png/392x696bb.png",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/1c/3e/1d/1c3e1d41-ad46-8156-365a-df49b81be571/AppStore_6_5_02.png/392x696bb.png"
    ],
    "localesHeld": 3,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 225.9,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Stardust is a free period, ovulation, and pregnancy tracker that helps you understand your period, hormones, and every phase of your menstrual cycle. We blend science, ancient wisdom, astronomy, and AI to make period tra"
  },
  "1523682319": {
    "name": "Widgetsmith",
    "developer": "Cross Forward Consulting, LLC",
    "bundleId": "com.crossforward.WidgetSmith",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/48/6c/5e/486c5eb0-54bc-6b58-0cf7-84edcb4fc8a9/Primary-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/widgetsmith/id1523682319",
    "rating": 4.61,
    "ratingCount": 784874,
    "releaseDate": "Sep 16, 2020",
    "releaseIso": "2020-09-16T07:00:00Z",
    "version": "9.1",
    "versionDate": "Dec 7, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/59/f6/22/59f622a9-3c30-b0c2-94ee-b27ab47a932b/01-HomeScreen.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/f4/26/74/f426744c-703b-0b4b-5ed2-145a2608d515/02-Aesthetic.png/320x480bb.jpg"
    ],
    "localesHeld": 1,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 186.9,
    "primaryGenreName": "Productivity",
    "shortDesc": "Widgetsmith lets you personalize your device like never before with a wide range of highly customizable widgets. It lets you design your home screen to remind you of the people, places, and words that matter most to you."
  },
  "1528595748": {
    "name": "Finch: Self-Care Pet",
    "developer": "Finch Care Public Benefit Corporation",
    "bundleId": "com.finch.finch",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/da/cf/10/dacf10d3-e41f-daa8-1bdc-74653b961105/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/finch-self-care-pet/id1528595748",
    "rating": 4.95,
    "ratingCount": 783268,
    "releaseDate": "May 12, 2021",
    "releaseIso": "2021-05-12T07:00:00Z",
    "version": "3.73.245",
    "versionDate": "Dec 3, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/6f/a9/fe/6fa9feb6-41c9-7c26-0f5c-296558c9f0f1/iPhone_social_large_01.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/e8/ca/ee/e8caee25-4118-702c-c751-02a9ce6b8c66/iPhone_social_large_02.jpg/320x480bb.jpg"
    ],
    "localesHeld": 1,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 572.7,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Meet your new self-care best friend! Finch is a self-care pet app that helps you feel prepared and positive, one day at a time. Take care of your pet by taking care of yourself! Choose from a wide variety of self-care ex"
  },
  "1596403446": {
    "name": "Me+ Lifestyle Routine",
    "developer": "Enerjoy Pte. Ltd.",
    "bundleId": "alarm.smart.awake.sleep.health",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/2f/0d/09/2f0d096e-9b35-c9b6-52ed-466e9a5e9825/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/me-lifestyle-routine/id1596403446",
    "rating": 4.8,
    "ratingCount": 249288,
    "releaseDate": "Jan 7, 2022",
    "releaseIso": "2022-01-07T08:00:00Z",
    "version": "2.8.9",
    "versionDate": "Jun 29, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/18/e9/10/18e91012-30d4-0a6e-be64-3f29f75a96bc/EN.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/f4/dc/d2/f4dcd295-1cc6-8704-3ba9-0d57c5032b2d/p_2.png/320x480bb.jpg"
    ],
    "localesHeld": 5,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 389.9,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "“We are what we repeatedly do. Excellence, then, is not an act but a habit”, This quote from Aristotle goes to the heart of our philosophy. We believe establishing good daily habits and healthy routines are necessary to "
  },
  "1619362440": {
    "name": "Renight: AI Sleep Sounds",
    "developer": "Munice",
    "bundleId": "com.munice.MiracleNight",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/d3/ff/08/d3ff08ec-4849-2ecf-a0e9-947703efa131/AppIcon-0-0-1x_U007ephone-0-1-0-sRGB-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/renight-ai-sleep-sounds/id1619362440",
    "rating": 4.55,
    "ratingCount": 141,
    "releaseDate": "Jul 27, 2022",
    "releaseIso": "2022-07-27T07:00:00Z",
    "version": "5.1.2",
    "versionDate": "Dec 4, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/8a/21/97/8a219726-1816-f7c6-574e-bfb780973af6/cpp_us_01.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/a5/f4/fc/a5f4fcd9-5cc0-722f-da2d-4765ec809777/cpp_us_02.jpg/320x480bb.jpg"
    ],
    "localesHeld": 5,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 352.6,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Renight (formerly Nightly) is a sleep app that tracks your sleep overnight with just your phone and forecasts today’s energy from your own sleep rhythm. It tells you when to focus, when to rest, and when to go to bed ton"
  },
  "1668000334": {
    "name": "Perplexity: AI Agent & Search",
    "developer": "Perplexity AI, Inc.",
    "bundleId": "ai.perplexity.app",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/7f/d4/63/7fd4634b-0c07-1902-ae9a-6741299f8611/AppIcon-0-0-1x_U007epad-0-0-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/perplexity-ai-agent-search/id1668000334",
    "rating": 4.82,
    "ratingCount": 533164,
    "releaseDate": "Mar 27, 2023",
    "releaseIso": "2023-03-27T07:00:00Z",
    "version": "26.48.0",
    "versionDate": "Dec 5, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/41/c0/a0/41c0a08b-5504-0f4d-a35d-a0b5f8bc6dab/ec6f3df2-07ef-4e83-a061-c1dee5d5b200_5.5_inch_iphone_01.png/392x696bb.png",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/13/3a/45/133a4581-0440-ec10-0c54-2e4fddd9b3e8/5e85343a-7a8d-4f64-a0cb-68cb84ccbf7d_5.5_inch_iphone_02.png/392x696bb.png"
    ],
    "localesHeld": 67,
    "contentAdvisoryRating": "17+",
    "fileSizeMb": 191.9,
    "primaryGenreName": "Productivity",
    "shortDesc": "Perplexity—Where Knowledge Begins. Accurate answers to any question, backed by sources and citations. \n\nCut through the clutter and get straight to credible, up-to-date answers. This free app syncs across devices and lev"
  },
  "6445905219": {
    "name": "DramaBox - Stream Drama Shorts",
    "developer": "STORYMATRIX PTE. LTD.",
    "bundleId": "com.storymatrix.drama",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/9a/8c/2a/9a8c2a52-1cc0-e772-1a61-f846c86e5160/AppIcon-0-0-1x_U007ephone-0-1-0-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/dramabox-stream-drama-shorts/id6445905219",
    "rating": 4.75,
    "ratingCount": 913819,
    "releaseDate": "Apr 18, 2023",
    "releaseIso": "2023-04-18T07:00:00Z",
    "version": "7.3.1",
    "versionDate": "Dec 6, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/6c/30/c0/6c30c0ae-24f3-1ead-f6f5-564377e42fad/01.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/7d/b6/d2/7db6d235-7d98-069d-3888-26b73277f08d/02.png/320x480bb.jpg"
    ],
    "localesHeld": 16,
    "contentAdvisoryRating": "17+",
    "fileSizeMb": 196.9,
    "primaryGenreName": "Entertainment",
    "shortDesc": "Looking for something to watch during your daily commute, lunch break, or just to unwind after a long day? Look no further than our Dramabox!\nWith our app, you can access a huge selection of high-quality content from som"
  },
  "6448176203": {
    "name": "GoodShort - Short Dramas Hub",
    "developer": "SINGAPORE NEW READING TECHNOLOGY PTE. LTD.",
    "bundleId": "com.newreading.goodreels",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/21/08/10/2108100c-f307-a2db-f04f-cdbb1eebf4c8/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/goodshort-short-dramas-hub/id6448176203",
    "rating": 4.9,
    "ratingCount": 545870,
    "releaseDate": "Jun 12, 2023",
    "releaseIso": "2023-06-12T07:00:00Z",
    "version": "2.8.6",
    "versionDate": "Nov 27, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/63/44/8c/63448c6b-4a32-9e23-7234-3ff69da4b3f4/06-When-Life-Takes-a-Turn.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/b8/6f/d4/b86fd47f-6da5-4e3c-0d2d-04abca0b4d61/02-A-Marriage.png/320x480bb.jpg"
    ],
    "localesHeld": 16,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 175.9,
    "primaryGenreName": "Entertainment",
    "shortDesc": "GoodShort: a must-have app for original dramas and movies\n\nTo enjoy original short dramas and movies of a minute or so, anytime, anywhere, whether in travel, at home, or at a restaurant\n\nWe have a myriad of short dramas "
  },
  "6670430706": {
    "name": "DramaWave - Dramas & Reels",
    "developer": "SKYWORK AI PTE LTD",
    "bundleId": "com.dramabuzz.app",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/89/9e/ef/899eef44-3153-8eff-f71d-afa81408d15d/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/dramawave-dramas-reels/id6670430706",
    "rating": 4.86,
    "ratingCount": 220365,
    "releaseDate": "Sep 23, 2024",
    "releaseIso": "2024-09-23T07:00:00Z",
    "version": "2.1.00",
    "versionDate": "Nov 22, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/db/92/80/db928090-7ff2-d931-64ad-8656095c8760/_U82f1_U8bed-07.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/49/12/c9/4912c9b1-22ec-08d5-5cb0-2ba15b582f25/_U82f1_U8bed-2.jpg/320x480bb.jpg"
    ],
    "localesHeld": 31,
    "contentAdvisoryRating": "17+",
    "fileSizeMb": 170.6,
    "primaryGenreName": "Entertainment",
    "shortDesc": "Welcome to DramaWave, a next-gen HD streaming platform offering exclusive vertical TV videos, series, and movies. Dive into 30,000+ Dramas Across 18 Languages — With Exclusive Hits You Can't Find Anywhere Else!\n \nWhy Cho"
  },
  "6504849169": {
    "name": "NetShort - Popular Dramas & TV",
    "developer": "NETSTORY PTE. LTD.",
    "bundleId": "com.netshort.abroad",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/3c/17/57/3c1757a4-0d1d-edee-0146-35a508d2d7cb/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/netshort-popular-dramas-tv/id6504849169",
    "rating": 4.75,
    "ratingCount": 275144,
    "releaseDate": "Jul 12, 2024",
    "releaseIso": "2024-07-12T07:00:00Z",
    "version": "2.5.1",
    "versionDate": "Dec 3, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/5b/d8/80/5bd880b6-8b3b-ca65-00e3-5a80450c84ff/01.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/ee/7c/eb/ee7ceb20-378d-293a-c550-12f2723ffe3a/02.jpg/320x480bb.jpg"
    ],
    "localesHeld": 17,
    "contentAdvisoryRating": "17+",
    "fileSizeMb": 172.9,
    "primaryGenreName": "Entertainment",
    "shortDesc": "NetShort – Watch Short Dramas in Minutes\n\nLooking for a quick story that is easy to start? NetShort brings vertical short dramas to your phone, with romance, secrets, emotional twists, fantasy plots, revenge stories, and"
  },
  "6514312894": {
    "name": "FlickReels - AI Story & Drama",
    "developer": "FARSUN PTE. LTD.",
    "bundleId": "com.farsun.shortplay",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/d9/00/f2/d900f2be-324d-e7de-af83-36d371aee2c2/AppIcon-1x_U007epad-0-1-0-85-220-0.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/flickreels-ai-story-drama/id6514312894",
    "rating": 4.76,
    "ratingCount": 115720,
    "releaseDate": "Jul 17, 2024",
    "releaseIso": "2024-07-17T07:00:00Z",
    "version": "2.4.2.0",
    "versionDate": "Nov 15, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/45/60/09/45600914-39c9-c6e0-b8a9-3f185d9d92f0/2.jpg/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/8d/de/97/8dde9710-7793-2623-3ea2-47659d8fdf04/3.jpg/320x480bb.jpg"
    ],
    "localesHeld": 16,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 208.7,
    "primaryGenreName": "Entertainment",
    "shortDesc": "Explore endless amazing short dramas and dive into an immersive viewing experience anytime, anywhere. FlickReels brings together popular vertical short dramas, original stories, and AI-powered innovative content to deliv"
  },
  "6744178534": {
    "name": "MeAgain: GLP-1 Tracker App",
    "developer": "Dots Future Technologies",
    "bundleId": "app.meagain.app",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/51/7d/c7/517dc7e9-3e9a-0fa9-9bd0-5be3c350e7b1/AppIcon-0-0-1x_U007ephone-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/meagain-glp-1-tracker-app/id6744178534",
    "rating": 4.79,
    "ratingCount": 42534,
    "releaseDate": "Apr 11, 2025",
    "releaseIso": "2025-04-11T07:00:00Z",
    "version": "2.4.0",
    "versionDate": "Nov 11, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/0b/f8/bd/0bf8bdc1-1c5b-f8aa-00b3-4f1a403d1aae/1.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/37/5a/47/375a47ea-e68b-006d-3736-358a04e1a9ae/2.png/320x480bb.jpg"
    ],
    "localesHeld": 1,
    "contentAdvisoryRating": "17+",
    "fileSizeMb": 130.4,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "MeAgain is a GLP-1 tracker app for shots and pills. Log every dose, track weight, food, water, protein and side effects, and get support from Capy, your AI companion, and a GLP-1 community.\n\nUse MeAgain with your prescri"
  },
  "6743368869": {
    "name": "Draft Showdown",
    "developer": "Voodoo",
    "bundleId": "com.questlab.draftwar",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/d9/ef/1f/d9ef1f72-b7f3-7823-d077-6664418fa4ff/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/draft-showdown/id6743368869",
    "rating": 4.67,
    "ratingCount": 19815,
    "releaseDate": "Mar 30, 2025",
    "releaseIso": "2025-03-30T07:00:00Z",
    "version": "1.24.1",
    "versionDate": "Dec 1, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/22/9a/69/229a69c6-d1e4-c3d3-4ace-c9df82921781/Apple_Phone_6.9_DYA_PNG.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/37/85/3e/37853ed3-0415-a556-01e8-0abbb556e08f/Apple_Phone_6.9_CEB_PNG.png/320x480bb.jpg"
    ],
    "localesHeld": 11,
    "contentAdvisoryRating": "9+",
    "fileSizeMb": 424.8,
    "primaryGenreName": "Games",
    "shortDesc": "Ready your strategy, Commander!\n\nDraft Showdown hurls you onto a dynamic battleground where every choice can crown a champion or spell defeat. In brisk duels, you’ll draft a squad, watch them clash in real‑time auto‑comb"
  },
  "6756558351": {
    "name": "Scroll The Bible",
    "developer": "Gabriel Jacobson",
    "bundleId": "com.gabrieljacobson.biblescroll",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/9e/3a/f9/9e3af9bb-bb3a-1613-a99a-3f78eae4739d/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/scroll-the-bible/id6756558351",
    "rating": 4.83,
    "ratingCount": 23098,
    "releaseDate": "Dec 17, 2025",
    "releaseIso": "2025-12-17T08:00:00Z",
    "version": "1.29",
    "versionDate": "Dec 5, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/15/62/27/15622719-2ffb-419e-076a-7915181df68e/6.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/8d/c4/d9/8dc4d9f0-9782-720d-80e7-81f944b32f37/7.png/320x480bb.jpg"
    ],
    "localesHeld": 2,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 137.8,
    "primaryGenreName": "Books",
    "shortDesc": "What if your phone could pull you closer to God instead of further away?\n\nScroll The Bible turns the same scrolling habit that drains your day into the one that fills it. Verse by verse. Just like your favorite social ap"
  },
  "6478942469": {
    "name": "Life Reset: 66 Day Habit",
    "developer": "Savvy Tech Limited",
    "bundleId": "build.designand.rise",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a9/76/31/a97631cd-58b8-ecce-6540-6bc61cea8a80/AppIcon-0-0-1x_U007ephone-0-1-0-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/life-reset-66-day-habit/id6478942469",
    "rating": 4.72,
    "ratingCount": 13888,
    "releaseDate": "Apr 11, 2024",
    "releaseIso": "2024-04-11T07:00:00Z",
    "version": "6.6.14",
    "versionDate": "Dec 6, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/cb/08/df/cb08df52-3d35-ebe6-f332-bc9c5291cde6/01-duo.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/c5/5a/48/c55a48a9-e76f-6c7a-e2e9-5f9305c6dabd/02-duo.png/320x480bb.jpg"
    ],
    "localesHeld": 17,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 271.8,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Meet Life Reset — a self-improvement app that turns your real goals into daily quests, XP, and streaks. We make building better habits feel less like a chore and more like a game you actually want to show up for.\nOver 1."
  },
  "6499510249": {
    "name": "Shotsy GLP-1 Tracker",
    "developer": "Shotsy",
    "bundleId": "com.everyday.ShotTracker",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/3a/be/4f/3abe4f3c-8c73-260a-9f2e-5519db3e4b74/AppIconIC-0-0-1x_U007ephone-0-0-0-1-0-sRGB-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/shotsy-glp-1-tracker/id6499510249",
    "rating": 4.83,
    "ratingCount": 35794,
    "releaseDate": "May 29, 2024",
    "releaseIso": "2024-05-29T07:00:00Z",
    "version": "3.4.2",
    "versionDate": "Nov 17, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/ca/da/14/cada148c-d334-c7a1-0abd-721971841ffa/iPhone_13_Pro_Max-01Screen.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/e4/11/33/e411335e-8feb-5aa3-4072-6b23234bde04/iPhone_13_Pro_Max-02Screen.png/320x480bb.jpg"
    ],
    "localesHeld": 17,
    "contentAdvisoryRating": "12+",
    "fileSizeMb": 127,
    "primaryGenreName": "Health & Fitness",
    "shortDesc": "Shotsy is the all-in-one GLP-1 medication tracker for weight loss injections and pills. Track doses of Ozempic®, Wegovy®, Wegovy™ Pill, Mounjaro®, Zepbound®, Foundayo®, Rybelsus®, Saxenda®, Victoza®, and Trulicity® — all"
  },
  "6479320349": {
    "name": "Coconote - AI Note Taker",
    "developer": "Quizlet Inc",
    "bundleId": "com.bbauman.Scripty",
    "icon": "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/6f/f0/73/6ff07365-0830-6b1d-3e44-918053cf0cce/AppIcon-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-85-220.png/512x512bb.jpg",
    "storeUrl": "https://apps.apple.com/us/app/coconote-ai-note-taker/id6479320349",
    "rating": 4.77,
    "ratingCount": 17545,
    "releaseDate": "Apr 15, 2024",
    "releaseIso": "2024-04-15T07:00:00Z",
    "version": "2.54",
    "versionDate": "Dec 2, 2026",
    "screenshots": [
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/7e/1a/a3/7e1aa3d3-a6f3-9e49-2cf1-752bd1e19ec0/0x0ss__U002818_U0029.png/320x480bb.jpg",
      "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/1a/31/2e/1a312e3c-6229-41da-b50b-23a1b0612c89/081025-coco-app-preview-student-012126-02.jpg/320x480bb.jpg"
    ],
    "localesHeld": 33,
    "contentAdvisoryRating": "4+",
    "fileSizeMb": 89.8,
    "primaryGenreName": "Education",
    "shortDesc": "Let AI take notes for you! Record lectures and automatically generate study guides, quizzes, and flashcards from lecture notes. Get the grade you want and deserve by using AI legally and ethically. Coconote is the more t"
  }
};

// Synchronize every seeded app with its verified official Apple App Store listing
for (const app of SEEDED_APPS) {
  const v = VERIFIED_APPLE_METADATA[app.id];
  if (v) {
    app.realTrackId = app.id;
    app.name = v.name;
    app.developer = v.developer;
    app.bundleId = v.bundleId;
    app.icon = v.icon || app.icon;
    app.storeUrl = v.storeUrl;
    app.rating = v.rating;
    app.ratingCount = v.ratingCount;
    app.releaseDate = v.releaseDate;
    app.localesHeld = v.localesHeld;
    app.contentAdvisoryRating = v.contentAdvisoryRating;
    if (v.fileSizeMb) app.fileSizeMb = v.fileSizeMb;
    if (v.shortDesc && v.shortDesc.length > 40) app.description = v.shortDesc;
    if (v.screenshots.length > 0) {
      app.screenshots = v.screenshots;
      app.uxScreens = app.uxScreens.map((scr, idx) => ({
        ...scr,
        screenshotUrl: v.screenshots[idx] || scr.screenshotUrl,
      }));
    }
    app.versions[0] = {
      version: v.version,
      date: v.versionDate,
      notes: 'Verified live App Store release tracked via AppLedger Store Indexer.',
    };
    app.ads = app.ads.map((ad) => ({
      ...ad,
      appId: app.id,
      appName: app.name,
      appIcon: app.icon,
    }));
    app.isLiveFetched = true;
  }
}
