import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  AppRecord,
  AppReviewItem,
  LiveChartAppItem,
  ReviewSynthesis,
} from '../src/types/appmonkey.ts';
import { LIVE_APP_CACHE, mapItunesToAppRecord, SEEDED_APPS } from './data.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, 'cache');
const CACHE_FILE = path.join(CACHE_DIR, 'store-cache.json');

interface PersistedStoreCache {
  itunesByAppId: Record<string, ItunesRawItem>;
  reviewsByTrackId: Record<
    string,
    { fetchedAt: number; reviews: AppReviewItem[]; synthesis: ReviewSynthesis }
  >;
}

let diskCache: PersistedStoreCache = {
  itunesByAppId: {},
  reviewsByTrackId: {},
};

try {
  if (fs.existsSync(CACHE_FILE)) {
    diskCache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
  }
} catch {
  // start fresh if corrupted
}

function saveDiskCache() {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(diskCache, null, 2), 'utf8');
  } catch {
    // ignore write failures
  }
}

export async function fetchJsonSafe<T>(url: string, timeoutMs = 4500): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppMonkeyIntelligence/2.0',
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface ItunesRawItem {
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
  releaseNotes?: string;
  formattedPrice?: string;
  price?: number;
  description?: string;
  screenshotUrls?: string[];
  languageCodesISO2A?: string[];
  trackViewUrl?: string;
  contentAdvisoryRating?: string;
  fileSizeBytes?: string;
}

function applyItunesMetadataToApp(target: AppRecord, raw: ItunesRawItem): AppRecord {
  target.realTrackId = String(raw.trackId);
  if (raw.artworkUrl512 || raw.artworkUrl100) {
    target.icon = raw.artworkUrl512 || raw.artworkUrl100 || target.icon;
  }
  if (raw.screenshotUrls && raw.screenshotUrls.length > 0) {
    target.screenshots = raw.screenshotUrls.slice(0, 6);
    target.uxScreens = target.uxScreens.map((scr, idx) => ({
      ...scr,
      screenshotUrl: raw.screenshotUrls?.[idx] || scr.screenshotUrl,
    }));
  }
  if (raw.trackViewUrl) {
    target.storeUrl = raw.trackViewUrl;
  }
  if (raw.description && raw.description.length > 40) {
    target.description = raw.description;
  }
  if (raw.contentAdvisoryRating) {
    target.contentAdvisoryRating = raw.contentAdvisoryRating;
  }
  if (raw.fileSizeBytes) {
    const mb = Number(raw.fileSizeBytes) / (1024 * 1024);
    if (!Number.isNaN(mb) && mb > 0) target.fileSizeMb = Number(mb.toFixed(1));
  }
  if (raw.version) {
    const releaseDateStr = raw.currentVersionReleaseDate
      ? new Date(raw.currentVersionReleaseDate).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'Recent release';
    const existingTop = target.versions[0];
    if (!existingTop || existingTop.version !== raw.version) {
      target.versions = [
        {
          version: raw.version,
          date: releaseDateStr,
          notes:
            raw.releaseNotes?.trim() ||
            'Bug fixes, onboarding polish, and performance improvements.',
        },
        ...target.versions.slice(0, 4),
      ];
    }
  }
  target.isLiveFetched = true;
  return target;
}

/**
 * Resolves and enriches any seeded OR live app with real Apple App Store artwork,
 * real screenshots, real version release notes, and real trackId (falling back to
 * search by app name if the seeded ID is synthetic like 6499018231!).
 */
export async function hydrateAppWithLiveStore(id: string): Promise<AppRecord | null> {
  const seeded = SEEDED_APPS.find((a) => a.id === id);
  const cachedMem = LIVE_APP_CACHE.get(id);
  let base = seeded || cachedMem || null;

  // Check disk cache first
  const cachedRaw = diskCache.itunesByAppId[id];
  if (cachedRaw && base) {
    return applyItunesMetadataToApp(base, cachedRaw);
  }
  if (cachedRaw && !base) {
    return applyItunesMetadataToApp(mapItunesToAppRecord(cachedRaw), cachedRaw);
  }

  // 1. Try direct iTunes ID lookup
  const lookup = await fetchJsonSafe<{ results?: ItunesRawItem[] }>(
    `https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}&country=us`
  );
  let hit = lookup?.results?.[0];

  // 2. If seeded app had a synthetic ID (e.g. Scroll The Bible = 6499018231), search by title!
  if (!hit && base) {
    const cleanTitle = base.name.split('–')[0].split(':')[0].split('(')[0].trim();
    const searchRes = await fetchJsonSafe<{ results?: ItunesRawItem[] }>(
      `https://itunes.apple.com/search?term=${encodeURIComponent(
        `${cleanTitle} ${base.category}`
      )}&entity=software&country=us&limit=5`
    );
    const candidates = searchRes?.results || [];
    // Prefer exact/close title match, otherwise top genre match
    hit =
      candidates.find((c) =>
        c.trackName.toLowerCase().includes(cleanTitle.toLowerCase().slice(0, 8))
      ) || candidates[0];
  }

  if (hit) {
    diskCache.itunesByAppId[id] = hit;
    diskCache.itunesByAppId[String(hit.trackId)] = hit;
    saveDiskCache();

    if (base) {
      return applyItunesMetadataToApp(base, hit);
    }
    const mapped = mapItunesToAppRecord(hit);
    return applyItunesMetadataToApp(mapped, hit);
  }

  return base;
}

/**
 * Background warm-up for homepage seeded apps so real App Store icons & screenshots
 * populate automatically without blocking startup.
 */
export async function warmUpSeededIcons(): Promise<void> {
  const priorityIds = SEEDED_APPS.slice(0, 18).map((a) => a.id);
  for (const id of priorityIds) {
    const app = SEEDED_APPS.find((a) => a.id === id);
    if (app && (!app.isLiveFetched || app.screenshots.length === 0)) {
      await hydrateAppWithLiveStore(id);
    }
  }
}

// ============================================================================
// Live Apple Customer Reviews RSS Parser + Pain-Point Wedge Analyzer
// ============================================================================
const FRICTION_KEYWORDS: Array<{ tag: string; regex: RegExp; wedge: string }> = [
  {
    tag: 'Aggressive Paywall',
    regex: /\b(paywall|expensive|overpriced|subscription|price|cost|greedy|money grab|free trial)\b/i,
    wedge: 'Users push back on hard upfront paywalls — win with a generous free daily core loop + transparent $29.99/yr tier.',
  },
  {
    tag: 'Bugs & Sync Glitches',
    regex: /\b(crash|bug|freeze|glitch|sync|lost|loading|slow|broken)\b/i,
    wedge: 'Reliability & offline-first instant launch are vulnerable weak spots in recent updates.',
  },
  {
    tag: 'Ad Fatigue',
    regex: /\b(ads|commercials|pop-?up|unskippable|too many ads)\b/i,
    wedge: 'Heavy ad load is driving 1★–2★ churn — offer an ad-free $2.99 one-time or lightweight subscription.',
  },
  {
    tag: 'Account / Billing Friction',
    regex: /\b(cancel|charged|refund|login|sign in|account)\b/i,
    wedge: 'Zero-account local-first onboarding with 1-tap Apple ID backup eliminates early funnel drop-off.',
  },
];

const PRAISE_KEYWORDS: Array<{ tag: string; regex: RegExp }> = [
  { tag: 'Daily Habit Stickiness', regex: /\b(every day|daily|streak|routine|consistent|helped me)\b/i },
  { tag: 'Clean UI & UX', regex: /\b(clean|beautiful|cute|simple|easy to use|design|aesthetic|widget)\b/i },
  { tag: 'Worth Subscription', regex: /\b(worth it|worth every|best app|life changing|love this app)\b/i },
];

export async function fetchLiveAppReviews(
  app: AppRecord
): Promise<{ reviews: AppReviewItem[]; synthesis: ReviewSynthesis }> {
  const trackId = app.realTrackId || app.id;
  const cached = diskCache.reviewsByTrackId[trackId];
  if (cached && Date.now() - cached.fetchedAt < 1000 * 60 * 30) {
    return { reviews: cached.reviews, synthesis: cached.synthesis };
  }

  interface AppleRssResponse {
    feed?: {
      entry?: Array<{
        id?: { label?: string };
        author?: { name?: { label?: string } };
        'im:rating'?: { label?: string };
        'im:version'?: { label?: string };
        title?: { label?: string };
        content?: { label?: string };
        updated?: { label?: string };
      }>;
    };
  }

  const rss = await fetchJsonSafe<AppleRssResponse>(
    `https://itunes.apple.com/us/rss/customerreviews/id=${encodeURIComponent(
      trackId
    )}/sortBy=mostRecent/json`
  );

  const rawEntries = (rss?.feed?.entry || []).filter((e) => e['im:rating']?.label);

  let reviews: AppReviewItem[] = [];
  let source: 'apple-rss-live' | 'modeled' = 'modeled';

  if (rawEntries.length > 0) {
    source = 'apple-rss-live';
    reviews = rawEntries.slice(0, 30).map((entry, idx) => {
      const rating = Math.min(5, Math.max(1, Number(entry['im:rating']?.label || 5)));
      const title = entry.title?.label || 'App Store Review';
      const body = entry.content?.label || '';
      const combined = `${title} ${body}`;

      const tags: string[] = [];
      for (const fk of FRICTION_KEYWORDS) {
        if (fk.regex.test(combined)) tags.push(fk.tag);
      }
      for (const pk of PRAISE_KEYWORDS) {
        if (pk.regex.test(combined)) tags.push(pk.tag);
      }

      const sentiment: AppReviewItem['sentiment'] =
        rating >= 4 ? 'positive' : rating === 3 ? 'mixed' : 'pain-point';

      return {
        id: entry.id?.label || `${trackId}-live-${idx}`,
        author: entry.author?.name?.label || 'AppStoreUser',
        rating,
        version: entry['im:version']?.label,
        date: entry.updated?.label
          ? new Date(entry.updated.label).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })
          : 'Recent',
        title,
        body,
        sentiment,
        tags: tags.slice(0, 3),
        isLive: true,
      };
    });
  } else {
    reviews = app.reviews;
  }

  // Synthesize distribution & wedges
  const starCounts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const themeCounts = new Map<string, { count: number; kind: 'praise' | 'friction' }>();
  const wedgeSet = new Set<string>();

  for (const r of reviews) {
    const s = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    starCounts[s] += 1;

    const text = `${r.title} ${r.body}`;
    for (const fk of FRICTION_KEYWORDS) {
      if (fk.regex.test(text)) {
        const prev = themeCounts.get(fk.tag)?.count || 0;
        themeCounts.set(fk.tag, { count: prev + 1, kind: 'friction' });
        if (r.rating <= 3) wedgeSet.add(fk.wedge);
      }
    }
    for (const pk of PRAISE_KEYWORDS) {
      if (pk.regex.test(text)) {
        const prev = themeCounts.get(pk.tag)?.count || 0;
        themeCounts.set(pk.tag, { count: prev + 1, kind: 'praise' });
      }
    }
  }

  const totalSampled = Math.max(1, reviews.length);
  const sumRatings = reviews.reduce((acc, r) => acc + r.rating, 0);
  const lowStars = starCounts[1] + starCounts[2] + starCounts[3];

  if (wedgeSet.size === 0) {
    wedgeSet.add(
      `Differentiate on localized niches and lighter annual pricing below ${
        app.iapTiers[1] || '$39.99/yr'
      } while keeping ${app.name.split(':')[0]}'s fast Day-1 activation loop.`
    );
  }

  const synthesis: ReviewSynthesis = {
    totalSampled: reviews.length,
    averageSampled: Number((sumRatings / totalSampled).toFixed(2)),
    starCounts,
    painPointRatePct: Math.round((lowStars / totalSampled) * 100),
    topThemes: Array.from(themeCounts.entries())
      .map(([tag, v]) => ({ tag, count: v.count, kind: v.kind }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    builderWedges: Array.from(wedgeSet).slice(0, 3),
    source,
  };

  if (source === 'apple-rss-live') {
    diskCache.reviewsByTrackId[trackId] = {
      fetchedAt: Date.now(),
      reviews,
      synthesis,
    };
    saveDiskCache();
  }

  return { reviews, synthesis };
}

// ============================================================================
// Live US App Store Top Charts (Apple Marketing Tools JSON Feed)
// ============================================================================
let cachedCharts: Record<string, { fetchedAt: number; items: LiveChartAppItem[] }> = {};

export async function fetchLiveAppleTopCharts(
  feed: 'top-free' | 'top-paid' = 'top-free',
  limit = 24
): Promise<LiveChartAppItem[]> {
  const hit = cachedCharts[feed];
  if (hit && Date.now() - hit.fetchedAt < 1000 * 60 * 20) {
    return hit.items.slice(0, limit);
  }

  interface AppleChartResponse {
    feed?: {
      results?: Array<{
        id: string;
        name: string;
        artistName: string;
        artworkUrl100: string;
        genres?: Array<{ name: string }>;
        url: string;
      }>;
    };
  }

  const data = await fetchJsonSafe<AppleChartResponse>(
    `https://rss.marketingtools.apple.com/api/v2/us/apps/${feed}/25/apps.json`
  );

  const results = data?.feed?.results || [];
  const items: LiveChartAppItem[] = results.map((r, idx) => ({
    rank: idx + 1,
    id: r.id,
    name: r.name,
    developer: r.artistName,
    icon: r.artworkUrl100,
    genre: r.genres?.[0]?.name || 'Apps',
    url: r.url,
    feed,
  }));

  if (items.length > 0) {
    cachedCharts[feed] = { fetchedAt: Date.now(), items };
  }
  return items.slice(0, limit);
}
