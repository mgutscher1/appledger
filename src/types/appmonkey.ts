export type Platform = 'ios' | 'android';
export type ConfidenceLevel = 'high' | 'medium' | 'modeled';
export type Timeframe = '7d' | '14d' | '30d';
export type MarketMetric = 'revenue' | 'downloads';
export type NicheStatus = 'BEATABLE LEADERS' | 'CROWDED' | 'EARLY GAP';

export interface AdCreative {
  id: string;
  appId: string;
  appName: string;
  appIcon: string;
  category: string;
  format: 'Video' | 'Image' | 'Dynamic creative';
  runningDays: number;
  hookText: string;
  bodyCopy: string;
  ctaLabel: string;
  accentFrom: string;
  accentTo: string;
  aspectRatio: '9:16' | '1:1' | '4:5';
  impressionsBand: string;
}

export interface AppReviewItem {
  id: string;
  author: string;
  rating: number;
  date: string;
  version?: string;
  title: string;
  body: string;
  sentiment: 'positive' | 'mixed' | 'pain-point';
  tags?: string[];
  isLive?: boolean;
}

export interface ReviewSynthesis {
  totalSampled: number;
  averageSampled: number;
  starCounts: Record<1 | 2 | 3 | 4 | 5, number>;
  painPointRatePct: number;
  topThemes: Array<{ tag: string; count: number; kind: 'praise' | 'friction' }>;
  builderWedges: string[];
  source: 'apple-rss-live' | 'google-play-live' | 'modeled';
}

export interface VersionEntry {
  version: string;
  date: string;
  notes: string;
}

export interface AppScreenMock {
  id: string;
  title: string;
  stepType: 'Onboarding' | 'Paywall' | 'Activation' | 'Core Loop' | 'Retention';
  caption: string;
  accent: string;
  screenshotUrl?: string;
}

export interface AppRecord {
  id: string;
  realTrackId?: string;
  platform: Platform;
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
  revenueRangeLabel: string;
  revenueNowLabel: string;
  downloadsLow: number;
  downloadsMid: number;
  downloadsHigh: number;
  downloadsRangeLabel: string;
  downloadsNowLabel: string;
  confidence: ConfidenceLevel;
  delta7dUsd: number;
  delta7dPct: number;
  releaseDate: string;
  versionsTracked: number;
  localesHeld: number;
  iapTiers: string[];
  priceLabel: string;
  signals: string[];
  description: string;
  adsCount: number;
  longestAdDays: number;
  trend79d: number[];
  screenshots: string[];
  uxScreens: AppScreenMock[];
  ads: AdCreative[];
  reviews: AppReviewItem[];
  versions: VersionEntry[];
  isLiveFetched?: boolean;
  storeUrl?: string;
  contentAdvisoryRating?: string;
  fileSizeMb?: number;
  installsLabel?: string;
  exactInstalls?: number;
  ratingHistogram?: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface LiveChartAppItem {
  rank: number;
  id: string;
  platform?: Platform;
  name: string;
  developer: string;
  icon: string;
  genre: string;
  url: string;
  feed: 'top-free' | 'top-grossing' | 'top-paid';
  score?: number;
}

export interface CategoryMarketItem {
  id: string;
  name: string;
  indie: boolean;
  appsModeled: number;
  ios: {
    revenueMonthly: number;
    downloadsMonthly: number;
    revenueDeltaPct: Record<Timeframe, number>;
    downloadsDeltaPct: Record<Timeframe, number>;
  };
  android: {
    revenueMonthly: number;
    downloadsMonthly: number;
    revenueDeltaPct: Record<Timeframe, number>;
    downloadsDeltaPct: Record<Timeframe, number>;
  };
  trend79d: number[];
  midSizedAppIds: string[];
  summary: string;
}

export interface NicheItem {
  slug: string;
  name: string;
  status: NicheStatus;
  monthlyRevenue: number;
  monthlyRevenueLabel: string;
  appsCount: number;
  topAppRevenueLabel: string;
  topAppSharePct: number;
  medianEarningsLabel: string;
  description: string;
  gapThesis: string;
  appIds: string[];
}

export interface TickerItem {
  id: string;
  kind: 'MOVING' | 'TECHCRUNCH' | 'HACKER NEWS' | 'AD SURGE';
  label: string;
  delta?: string;
  positive?: boolean;
  appId?: string;
}

export type PlanTier = 'free' | 'pro' | 'team';
export type BillingInterval = 'monthly' | 'annual';
export type SubscriptionStatus = 'free' | 'trialing' | 'active' | 'canceling';

export interface InvoiceItem {
  id: string;
  number: string;
  date: string;
  planName: string;
  interval: BillingInterval;
  amountPaidUsd: number;
  discountCode?: string;
  status: 'paid' | 'trial';
  cardLast4: string;
  hostedInvoiceUrl?: string;
}

export interface UsageMeters {
  dossiersUsedToday: number;
  dossiersDailyLimit: number | null; // null = unlimited
  watchlistLimit: number | null;
  mcpCallsUsedMonth: number;
  mcpCallsMonthlyLimit: number;
  exportsUsedMonth: number;
}

export interface SubscriptionAccount {
  email: string;
  name: string;
  tier: PlanTier;
  interval: BillingInterval;
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cardBrand: string;
  cardLast4: string;
  mcpApiKey: string;
  seats: number;
  usage: UsageMeters;
  invoices: InvoiceItem[];
  stripeConfigured: boolean;
  stripeLiveMode?: boolean;
  stripePortalUrl?: string;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
}

