import appStore, { type AppStoreCleanApp } from 'app-store-scraper';
import gplay, { type GooglePlayAppSummary } from 'google-play-scraper';
import {
  type CleanGooglePlayApp,
  LEGACY_APP_ID_REDIRECTS,
  mapGooglePlayToAppRecord,
  mapItunesToAppRecord,
  SEEDED_APPS,
} from './data.ts';
import type {
  AppRecord,
  AppReviewItem,
  LiveChartAppItem,
  ReviewSynthesis,
} from '../src/types/appmonkey.ts';

export interface KvLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}

export const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export const FRICTION_KEYWORDS: Array<{ tag: string; regex: RegExp; wedge: string }> = [
  {
    tag: 'Aggressive Paywall',
    regex: /\b(paywall|expensive|overpriced|subscription|price|cost|greedy|money grab|free trial)\b/i,
    wedge:
      'Users push back on hard upfront paywalls — win with a generous free daily core loop + transparent $29.99/yr tier.',
  },
  {
    tag: 'Bugs & Sync Glitches',
    regex: /\b(crash|bug|freeze|glitch|sync|lost|loading|slow|broken|transfer|won't work)\b/i,
    wedge: 'Reliability & offline-first instant launch are vulnerable weak spots in recent updates.',
  },
  {
    tag: 'Ad Fatigue',
    regex: /\b(ads|commercials|pop-?up|unskippable|too many ads|feels like an ad)\b/i,
    wedge:
      'Heavy ad load is driving 1★–2★ churn — offer an ad-free $2.99 one-time or lightweight subscription.',
  },
  {
    tag: 'Account / Billing Friction',
    regex: /\b(cancel|charged|refund|login|sign in|account|support)\b/i,
    wedge:
      'Zero-account local-first onboarding with 1-tap store backup eliminates early funnel drop-off.',
  },
];

export const PRAISE_KEYWORDS: Array<{ tag: string; regex: RegExp }> = [
  { tag: 'Daily Habit Stickiness', regex: /\b(every day|daily|streak|routine|consistent|helped me)\b/i },
  { tag: 'Clean UI & UX', regex: /\b(clean|beautiful|cute|simple|easy to use|design|aesthetic|widget)\b/i },
  { tag: 'Worth Subscription', regex: /\b(worth it|worth every|best app|life changing|love this app|great app)\b/i },
];

export function synthesizeReviews(
  reviews: AppReviewItem[],
  app: AppRecord,
  source: ReviewSynthesis['source']
): ReviewSynthesis {
  const starCounts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const themeCounts = new Map<string, { count: number; kind: 'praise' | 'friction' }>();
  const wedgeSet = new Set<string>();

  for (const r of reviews) {
    const s = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    starCounts[s] += 1;
    const text = `${r.title} ${r.body}`;
    for (const fk of FRICTION_KEYWORDS) {
      if (fk.regex.test(text)) {
        themeCounts.set(fk.tag, {
          count: (themeCounts.get(fk.tag)?.count || 0) + 1,
          kind: 'friction',
        });
        if (r.rating <= 3) wedgeSet.add(fk.wedge);
      }
    }
    for (const pk of PRAISE_KEYWORDS) {
      if (pk.regex.test(text)) {
        themeCounts.set(pk.tag, {
          count: (themeCounts.get(pk.tag)?.count || 0) + 1,
          kind: 'praise',
        });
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

  return {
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
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

export function isAndroidPackageId(id: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(id.trim());
}

export function parseDirectStoreQuery(
  raw: string
): { platform: 'ios' | 'android'; id: string } | null {
  const q = raw.trim();
  if (!q) return null;

  // Match Apple App Store URL e.g. https://apps.apple.com/us/app/scroll-the-bible/id6756558351
  const appleUrlMatch = q.match(/apps\.apple\.com\/[^\s]*\/id(\d{6,14})/i);
  if (appleUrlMatch) {
    return { platform: 'ios', id: appleUrlMatch[1] };
  }

  // Match Google Play URL e.g. https://play.google.com/store/apps/details?id=com.onedebit.chime
  const playUrlMatch = q.match(/play\.google\.com\/store\/apps\/details\?[^\s]*?\bid=([a-zA-Z0-9._]+)/i);
  if (playUrlMatch) {
    return { platform: 'android', id: playUrlMatch[1] };
  }

  // Match bare numeric iOS Track ID (or id123456789)
  const iosIdMatch = q.match(/^(?:id)?(\d{7,14})$/i);
  if (iosIdMatch) {
    return { platform: 'ios', id: iosIdMatch[1] };
  }

  // Match bare Android package ID e.g. com.onedebit.chime
  if (isAndroidPackageId(q) && q.split('.').length >= 3) {
    return { platform: 'android', id: q };
  }

  return null;
}

export function mapCleanIosToAppRecord(clean: AppStoreCleanApp, base?: AppRecord | null): AppRecord {
  const rawCompat = {
    trackId: Number(clean.id),
    bundleId: clean.appId,
    trackName: clean.title,
    artistName: clean.developer,
    primaryGenreName: clean.primaryGenre || clean.genres?.[0] || clean.genre || 'Productivity',
    artworkUrl512: clean.icon,
    artworkUrl100: clean.icon,
    averageUserRating: clean.score,
    userRatingCount: clean.reviews || clean.ratings,
    releaseDate: clean.released,
    currentVersionReleaseDate: clean.updated,
    version: clean.version,
    formattedPrice: clean.free ? 'Free' : clean.price ? `$${clean.price}` : 'Free',
    price: clean.price,
    description: clean.description,
    screenshotUrls: clean.screenshots,
    languageCodesISO2A: clean.languages,
    trackViewUrl: clean.url || `https://apps.apple.com/us/app/id${clean.id}`,
  };

  const target: AppRecord = base
    ? JSON.parse(JSON.stringify(base))
    : mapItunesToAppRecord(rawCompat);

  target.id = String(clean.id);
  target.realTrackId = String(clean.id);
  target.platform = 'ios';
  if (clean.title) target.name = clean.title;
  if (clean.developer) target.developer = clean.developer;
  if (clean.appId) target.bundleId = clean.appId;
  if (typeof clean.score === 'number' && clean.score > 0) {
    target.rating = Number(clean.score.toFixed(2));
  }
  const revCount = clean.reviews || clean.ratings;
  if (typeof revCount === 'number' && revCount > 0) {
    target.ratingCount = revCount;
  }
  if (clean.icon) target.icon = clean.icon;
  if (clean.url) target.storeUrl = clean.url;
  if (clean.description && clean.description.length > 40) target.description = clean.description;
  if (clean.contentRating) target.contentAdvisoryRating = clean.contentRating;
  if (clean.size) {
    const mb = Number(clean.size) / (1024 * 1024);
    if (!Number.isNaN(mb) && mb > 0) target.fileSizeMb = Number(mb.toFixed(1));
  }
  if (clean.screenshots && clean.screenshots.length > 0) {
    target.screenshots = clean.screenshots.slice(0, 6);
    target.uxScreens = target.uxScreens.map((scr, idx) => ({
      ...scr,
      screenshotUrl: clean.screenshots?.[idx] || scr.screenshotUrl,
    }));
  }
  if (clean.version) {
    const releaseDateStr = clean.updated
      ? new Date(clean.updated).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'Recent release';
    target.versions = [
      {
        version: clean.version,
        date: releaseDateStr,
        notes:
          clean.releaseNotes?.trim() ||
          'Bug fixes, onboarding polish, and performance improvements.',
      },
      ...target.versions.filter((v) => v.version !== clean.version).slice(0, 4),
    ];
  }
  if (clean.histogram) {
    target.ratingHistogram = {
      1: Number(clean.histogram[1] || 0),
      2: Number(clean.histogram[2] || 0),
      3: Number(clean.histogram[3] || 0),
      4: Number(clean.histogram[4] || 0),
      5: Number(clean.histogram[5] || 0),
    };
  }
  target.isLiveFetched = true;
  return target;
}

// ============================================================================
// 1. LIVE iOS MARKET (Powered by facundoolano/app-store-scraper)
// ============================================================================

export async function iosSearchLive(
  term: string,
  num = 10,
  kv?: KvLike
): Promise<{ apps: AppRecord[]; fallbackIds: string[] }> {
  const cleanTerm = term.trim();
  if (!cleanTerm) return { apps: [], fallbackIds: [] };

  const cacheKey = `ios:search:v2:${cleanTerm.toLowerCase()}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as AppRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return { apps: parsed.slice(0, num), fallbackIds: [] };
        }
      }
    } catch {
      // ignore
    }
  }

  // Direct ID or URL support
  const direct = parseDirectStoreQuery(cleanTerm);
  if (direct && direct.platform === 'ios') {
    const single = await iosAppLive(direct.id, kv);
    return { apps: single ? [single] : [], fallbackIds: single ? [] : [direct.id] };
  }

  // Step 1: Use facundoolano/app-store-scraper search() -> MZStore internal storefront search + lookup
  try {
    const cleanApps = (await appStore.search({
      term: cleanTerm,
      num,
      country: 'us',
    })) as AppStoreCleanApp[];

    if (Array.isArray(cleanApps) && cleanApps.length > 0) {
      const mapped = cleanApps
        .filter((a) => a && a.id && a.title)
        .map((c) => {
          const seeded = SEEDED_APPS.find((s) => s.id === String(c.id)) || null;
          return mapCleanIosToAppRecord(c, seeded);
        });

      if (kv && mapped.length > 0) {
        await kv.put(cacheKey, JSON.stringify(mapped), { expirationTtl: 3600 });
        await Promise.all(
          cleanApps.slice(0, 8).map((c) =>
            kv.put(`ios:clean:${c.id}`, JSON.stringify(c), { expirationTtl: 86400 })
          )
        );
      }
      return { apps: mapped, fallbackIds: [] };
    }
  } catch {
    // If lookup hit a transient 429 on shared Worker IP, fetch IDs via appStore.search({ idsOnly: true })!
  }

  // Step 2: Resilient ID-only MZStore search (never rate-limited by itunes.apple.com/search!)
  try {
    const ids = (await appStore.search({
      term: cleanTerm,
      num,
      country: 'us',
      idsOnly: true,
    })) as string[];

    if (Array.isArray(ids) && ids.length > 0) {
      const fromKvOrSeed: AppRecord[] = [];
      const missingIds: string[] = [];
      for (const id of ids.slice(0, num)) {
        const strId = String(id);
        let hit: AppRecord | null = SEEDED_APPS.find((s) => s.id === strId) || null;
        if (!hit && kv) {
          try {
            const rawClean = await kv.get(`ios:clean:${strId}`);
            if (rawClean) {
              hit = mapCleanIosToAppRecord(JSON.parse(rawClean) as AppStoreCleanApp);
            } else {
              const rawItunes = await kv.get(`itunes:${strId}`);
              if (rawItunes) {
                hit = mapItunesToAppRecord(JSON.parse(rawItunes));
              }
            }
          } catch {
            // ignore
          }
        }
        if (hit) fromKvOrSeed.push(hit);
        else missingIds.push(strId);
      }
      return { apps: fromKvOrSeed, fallbackIds: missingIds };
    }
  } catch {
    // ignore
  }

  return { apps: [], fallbackIds: [] };
}

export async function iosAppLive(rawId: string, kv?: KvLike): Promise<AppRecord | null> {
  const id = LEGACY_APP_ID_REDIRECTS[rawId] || rawId;
  const seededBase = SEEDED_APPS.find((a) => a.id === id) || null;

  if (kv) {
    try {
      const cachedClean = await kv.get(`ios:clean:${id}`);
      if (cachedClean) {
        const parsed = JSON.parse(cachedClean) as AppStoreCleanApp;
        if (String(parsed.id) === id) {
          return mapCleanIosToAppRecord(parsed, seededBase);
        }
      }
      const cachedItunes = await kv.get(`itunes:${id}`);
      if (cachedItunes) {
        const raw = JSON.parse(cachedItunes);
        if (String(raw.trackId) === id) {
          const rec = seededBase
            ? (JSON.parse(JSON.stringify(seededBase)) as AppRecord)
            : mapItunesToAppRecord(raw);
          rec.isLiveFetched = true;
          return rec;
        }
      }
    } catch {
      // ignore
    }
  }

  try {
    const isNumeric = /^\d+$/.test(id);
    const clean = await appStore.app(
      isNumeric
        ? { id, country: 'us', ratings: true }
        : { appId: id, country: 'us', ratings: true }
    );
    if (clean && clean.id) {
      if (kv) {
        await kv.put(`ios:clean:${clean.id}`, JSON.stringify(clean), { expirationTtl: 86400 });
      }
      return mapCleanIosToAppRecord(clean, seededBase);
    }
  } catch {
    // fallback without ratings HTML if ratings endpoint failed
    try {
      const isNumeric = /^\d+$/.test(id);
      const clean = await appStore.app(
        isNumeric ? { id, country: 'us' } : { appId: id, country: 'us' }
      );
      if (clean && clean.id) {
        if (kv) {
          await kv.put(`ios:clean:${clean.id}`, JSON.stringify(clean), { expirationTtl: 86400 });
        }
        return mapCleanIosToAppRecord(clean, seededBase);
      }
    } catch {
      // ignore
    }
  }

  return seededBase ? (JSON.parse(JSON.stringify(seededBase)) as AppRecord) : null;
}

export async function iosReviewsLive(
  app: AppRecord,
  kv?: KvLike
): Promise<{ reviews: AppReviewItem[]; synthesis: ReviewSynthesis }> {
  const trackId = app.realTrackId || app.id;
  const cacheKey = `reviews:v2:ios:${trackId}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
  }

  let reviews: AppReviewItem[] = [];
  let source: ReviewSynthesis['source'] = 'modeled';

  try {
    const rawList = await appStore.reviews({
      id: trackId,
      country: 'us',
      page: 1,
      sort: appStore.sort.RECENT,
    });

    if (Array.isArray(rawList) && rawList.length > 0) {
      source = 'apple-rss-live';
      reviews = rawList.slice(0, 35).map((r, idx) => {
        const rating = Math.min(5, Math.max(1, Number(r.score || 5)));
        const title = r.title || 'App Store Review';
        const body = r.text || '';
        const combined = `${title} ${body}`;
        const tags: string[] = [];
        for (const fk of FRICTION_KEYWORDS) if (fk.regex.test(combined)) tags.push(fk.tag);
        for (const pk of PRAISE_KEYWORDS) if (pk.regex.test(combined)) tags.push(pk.tag);
        const sentiment: AppReviewItem['sentiment'] =
          rating >= 4 ? 'positive' : rating === 3 ? 'mixed' : 'pain-point';
        return {
          id: r.id || `${trackId}-ios-rev-${idx}`,
          author: r.userName || 'AppStoreUser',
          rating,
          version: r.version,
          date: r.updated
            ? new Date(r.updated).toLocaleDateString('en-US', {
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
    }
  } catch {
    // fallback to modeled
  }

  if (reviews.length === 0) {
    reviews = app.reviews;
  }

  const synthesis = synthesizeReviews(reviews, app, source);
  const payload = { reviews, synthesis };

  if (kv && source === 'apple-rss-live') {
    await kv.put(cacheKey, JSON.stringify(payload), { expirationTtl: 1800 });
  }
  return payload;
}

export async function iosSimilarLive(id: string, kv?: KvLike): Promise<AppRecord[]> {
  const cacheKey = `ios:similar:${id}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached) as AppRecord[];
    } catch {
      // ignore
    }
  }

  try {
    const sim = await appStore.similar({ id, country: 'us' });
    if (Array.isArray(sim) && sim.length > 0) {
      const mapped = sim
        .slice(0, 6)
        .filter((c) => c && c.id && c.title)
        .map((c) => mapCleanIosToAppRecord(c, SEEDED_APPS.find((s) => s.id === String(c.id)) || null));
      if (kv && mapped.length > 0) {
        await kv.put(cacheKey, JSON.stringify(mapped), { expirationTtl: 21600 });
      }
      return mapped;
    }
  } catch {
    // ignore
  }
  return [];
}

export async function iosTopChartsLive(
  feed: 'top-free' | 'top-grossing' | 'top-paid' = 'top-free',
  limit = 24,
  kv?: KvLike
): Promise<LiveChartAppItem[]> {
  const cacheKey = `charts:v2:ios:${feed}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return (JSON.parse(cached) as LiveChartAppItem[]).slice(0, limit);
    } catch {
      // ignore
    }
  }

  const collection =
    feed === 'top-grossing'
      ? appStore.collection.TOP_GROSSING_IOS
      : feed === 'top-paid'
      ? appStore.collection.TOP_PAID_IOS
      : appStore.collection.TOP_FREE_IOS;

  try {
    const list = await appStore.list({
      collection,
      num: limit,
      country: 'us',
    });

    if (Array.isArray(list) && list.length > 0) {
      const items: LiveChartAppItem[] = list.slice(0, limit).map((r, idx) => ({
        rank: idx + 1,
        id: String(r.id),
        platform: 'ios',
        name: r.title,
        developer: r.developer,
        icon: r.icon,
        genre: r.genre || r.primaryGenre || 'Apps',
        url: r.url || `https://apps.apple.com/us/app/id${r.id}`,
        feed,
      }));
      if (kv && items.length > 0) {
        await kv.put(cacheKey, JSON.stringify(items), { expirationTtl: 1800 });
      }
      return items;
    }
  } catch {
    // Fallback to Apple marketing tools RSS for top-free / top-paid
  }

  const rssFeed = feed === 'top-paid' ? 'top-paid' : 'top-free';
  try {
    const res = await fetch(
      `https://rss.marketingtools.apple.com/api/v2/us/apps/${rssFeed}/25/apps.json`,
      { headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = (await res.json()) as {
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
      };
      const items: LiveChartAppItem[] = (data.feed?.results || [])
        .slice(0, limit)
        .map((r, idx) => ({
          rank: idx + 1,
          id: r.id,
          platform: 'ios',
          name: r.name,
          developer: r.artistName,
          icon: r.artworkUrl100,
          genre: r.genres?.[0]?.name || 'Apps',
          url: r.url,
          feed,
        }));
      if (kv && items.length > 0) {
        await kv.put(cacheKey, JSON.stringify(items), { expirationTtl: 1800 });
      }
      return items;
    }
  } catch {
    // ignore
  }
  return [];
}

export async function iosSuggestLive(term: string): Promise<string[]> {
  if (!term || term.trim().length < 2) return [];
  try {
    const list = await appStore.suggest({ term: term.trim(), country: 'us' });
    return (list || []).map((x) => x.term).filter(Boolean).slice(0, 6);
  } catch {
    return [];
  }
}

export async function androidSuggestLive(term: string): Promise<string[]> {
  if (!term || term.trim().length < 2) return [];
  try {
    const list = await gplay.suggest({ term: term.trim(), lang: 'en', country: 'us' });
    return (list || []).filter((x): x is string => typeof x === 'string' && x.length > 0).slice(0, 6);
  } catch {
    return [];
  }
}

export async function dualMarketSuggestLive(
  term: string,
  platform: 'all' | 'ios' | 'android' = 'all'
): Promise<string[]> {
  if (!term || term.trim().length < 2) return [];
  const [iosHints, gpHints] = await Promise.all([
    platform === 'all' || platform === 'ios' ? iosSuggestLive(term) : Promise.resolve([] as string[]),
    platform === 'all' || platform === 'android'
      ? androidSuggestLive(term)
      : Promise.resolve([] as string[]),
  ]);
  const out: string[] = [];
  const seen = new Set<string>();
  const maxLen = Math.max(iosHints.length, gpHints.length);
  for (let i = 0; i < maxLen; i++) {
    for (const h of [iosHints[i], gpHints[i]]) {
      if (h) {
        const k = h.toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          out.push(h);
        }
      }
    }
  }
  return out.slice(0, 8);
}

function mapGplaySummaryToClean(item: GooglePlayAppSummary): CleanGooglePlayApp {
  return {
    appId: item.appId,
    title: item.title,
    developer: item.developer || 'Google Play Publisher',
    icon: item.icon,
    genre: 'Android App',
    score: Number(item.score || item.scoreText || 4.5),
    installs: '100,000+',
    free: item.free !== false,
    priceText: item.priceText || (item.free !== false ? 'Free' : `$${(item.price || 0).toFixed(2)}`),
    summary: item.summary ? stripHtml(item.summary) : undefined,
    url: item.url || `https://play.google.com/store/apps/details?id=${encodeURIComponent(item.appId)}`,
  };
}

// ============================================================================
// 2. LIVE ANDROID MARKET (Google Play Store — play.google.com)
// ============================================================================

function extractAfBlocks(html: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const regex =
    /AF_initDataCallback\(\{key:\s*'(ds:\d+)'[\s\S]*?data:([\s\S]*?),\s*sideChannel:\s*\{\}\}\);/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(html)) !== null) {
    try {
      out[m[1]] = JSON.parse(m[2]);
    } catch {
      // skip malformed block
    }
  }
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseGplayListEntry(item: any): CleanGooglePlayApp | null {
  if (!Array.isArray(item)) return null;
  const appId = item?.[0]?.[0];
  const title = item?.[3];
  if (typeof appId !== 'string' || !isAndroidPackageId(appId) || typeof title !== 'string') {
    return null;
  }
  const screenshots = Array.isArray(item?.[2])
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      item[2].map((s: any) => s?.[3]?.[2]).filter((u: unknown): u is string => typeof u === 'string')
    : [];
  const priceMicros = item?.[8]?.[1]?.[0]?.[0];
  const free = priceMicros === 0 || priceMicros === undefined;
  return {
    appId,
    title,
    developer: typeof item?.[14] === 'string' ? item[14] : 'Google Play Publisher',
    icon: item?.[1]?.[3]?.[2],
    genre: typeof item?.[5] === 'string' ? item[5] : 'Productivity',
    score: Number(item?.[4]?.[1] || item?.[4]?.[0] || 4.5),
    installs: typeof item?.[15] === 'string' ? item[15] : '100,000+',
    free,
    priceText: free ? 'Free' : `$${(Number(priceMicros) / 1_000_000).toFixed(2)}`,
    summary: typeof item?.[13]?.[1] === 'string' ? stripHtml(item[13][1]) : undefined,
    contentRating: typeof item?.[24]?.[0] === 'string' ? item[24][0] : 'Everyone',
    screenshots,
    url: `https://play.google.com/store/apps/details?id=${encodeURIComponent(appId)}`,
  };
}

export async function androidSearchLive(
  term: string,
  num = 10,
  kv?: KvLike
): Promise<AppRecord[]> {
  const cleanTerm = term.trim();
  if (!cleanTerm) return [];

  const cacheKey = `android:search:v2:${cleanTerm.toLowerCase()}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as AppRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, num);
      }
    } catch {
      // ignore
    }
  }

  const direct = parseDirectStoreQuery(cleanTerm);
  if (direct && direct.platform === 'android') {
    const bundle = await androidAppFullLive(direct.id, kv);
    return bundle ? [bundle.app] : [];
  }

  // Primary engine: facundoolano/google-play-scraper (handles exact-match hero cards + cluster apps)
  try {
    const gpResults = await gplay.search({
      term: cleanTerm,
      num: Math.max(num, 12),
      lang: 'en',
      country: 'us',
    });
    if (Array.isArray(gpResults) && gpResults.length > 0) {
      const cleaned = gpResults
        .filter((r) => r && typeof r.appId === 'string' && isAndroidPackageId(r.appId) && r.title)
        .slice(0, num)
        .map(mapGplaySummaryToClean);
      if (cleaned.length > 0) {
        const mapped = cleaned.map((c) => mapGooglePlayToAppRecord(c));
        if (kv) {
          await kv.put(cacheKey, JSON.stringify(mapped), { expirationTtl: 3600 });
          await Promise.all(
            cleaned.slice(0, 6).map((c) =>
              kv.put(`android:summary:${c.appId}`, JSON.stringify(c), { expirationTtl: 86400 })
            )
          );
        }
        return mapped;
      }
    }
  } catch {
    // Fall through to direct ds:4 storefront HTML parser
  }

  try {
    const url = `https://play.google.com/store/search?q=${encodeURIComponent(
      cleanTerm
    )}&c=apps&hl=en&gl=us`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': BROWSER_UA,
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const blocks = extractAfBlocks(html);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ds4 = blocks['ds:4'] as any;
    if (!ds4) return [];

    const collected: CleanGooglePlayApp[] = [];
    const seen = new Set<string>();

    const sections = ds4?.[0]?.[1];
    if (Array.isArray(sections)) {
      for (const sec of sections) {
        // 1. Hero Featured Card (when Google Play highlights an exact brand match like Chime)
        const heroCard = sec?.[23]?.[16]?.[2];
        if (Array.isArray(heroCard)) {
          const heroStr = JSON.stringify(sec[23]);
          const pkgMatch = heroStr.match(/details\?id=([a-zA-Z0-9._]+)/);
          const heroTitle = heroCard?.[0]?.[0];
          if (pkgMatch?.[1] && typeof heroTitle === 'string' && !seen.has(pkgMatch[1])) {
            seen.add(pkgMatch[1]);
            const heroShots = Array.isArray(heroCard?.[78]?.[0])
              ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
                heroCard[78][0]
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  .map((s: any) => s?.[3]?.[2])
                  .filter((u: unknown): u is string => typeof u === 'string')
              : [];
            collected.push({
              appId: pkgMatch[1],
              title: heroTitle,
              developer: heroCard?.[68]?.[0] || heroCard?.[37]?.[0] || 'Google Play Publisher',
              icon: heroCard?.[95]?.[0]?.[3]?.[2],
              genre: heroCard?.[79]?.[0]?.[0]?.[0] || 'Productivity',
              score: Number(heroCard?.[51]?.[0]?.[1] || heroCard?.[51]?.[0]?.[0] || 4.6),
              ratings: Number(heroCard?.[51]?.[2]?.[1] || 0) || undefined,
              installs: heroCard?.[13]?.[0] || '1,000,000+',
              minInstalls: Number(heroCard?.[13]?.[1] || 0) || undefined,
              maxInstalls: Number(heroCard?.[13]?.[2] || 0) || undefined,
              released: heroCard?.[10]?.[0],
              version: heroCard?.[140]?.[0]?.[0]?.[0],
              updated: heroCard?.[145]?.[0]?.[0],
              recentChanges: heroCard?.[144]?.[1]?.[1]
                ? stripHtml(String(heroCard[144][1][1]))
                : undefined,
              description: heroCard?.[72]?.[0]?.[1]
                ? stripHtml(String(heroCard[72][0][1]))
                : heroCard?.[73]?.[0]?.[1],
              contentRating: heroCard?.[9]?.[0] || 'Everyone',
              screenshots: heroShots,
              url: `https://play.google.com/store/apps/details?id=${encodeURIComponent(
                pkgMatch[1]
              )}`,
            });
          }
        }

        // 2. Standard Cluster List Items
        const listItems = sec?.[22]?.[0];
        if (Array.isArray(listItems)) {
          for (const wrapper of listItems) {
            const parsed = parseGplayListEntry(wrapper?.[0]);
            if (parsed && !seen.has(parsed.appId)) {
              seen.add(parsed.appId);
              collected.push(parsed);
            }
          }
        }
      }
    }

    const mapped = collected.slice(0, num).map((c) => mapGooglePlayToAppRecord(c));
    if (kv && mapped.length > 0) {
      await kv.put(cacheKey, JSON.stringify(mapped), { expirationTtl: 3600 });
      await Promise.all(
        collected.slice(0, 6).map((c) =>
          kv.put(`android:summary:${c.appId}`, JSON.stringify(c), { expirationTtl: 86400 })
        )
      );
    }
    return mapped;
  } catch {
    return [];
  }
}

export interface AndroidFullBundle {
  app: AppRecord;
  reviews: AppReviewItem[];
  synthesis: ReviewSynthesis;
  competitors: AppRecord[];
}

export async function androidAppFullLive(
  packageId: string,
  kv?: KvLike
): Promise<AndroidFullBundle | null> {
  const cleanPkg = packageId.trim();
  if (!isAndroidPackageId(cleanPkg)) return null;

  const cacheKey = `android:full:v2:${cleanPkg}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached) as AndroidFullBundle;
    } catch {
      // ignore
    }
  }

  // Primary engine: facundoolano/google-play-scraper (gplay.app + gplay.reviews oCPfdb RPC + gplay.similar)
  try {
    const [gpAppRes, gpRevRes, gpSimRes] = await Promise.allSettled([
      gplay.app({ appId: cleanPkg, lang: 'en', country: 'us' }),
      gplay.reviews({
        appId: cleanPkg,
        sort: gplay.sort.NEWEST,
        num: 35,
        lang: 'en',
        country: 'us',
      }),
      gplay.similar({ appId: cleanPkg, lang: 'en', country: 'us' }),
    ]);

    if (gpAppRes.status === 'fulfilled' && gpAppRes.value && gpAppRes.value.title) {
      const gp = gpAppRes.value;
      const cleanApp: CleanGooglePlayApp = {
        appId: cleanPkg,
        title: gp.title,
        developer: gp.developer || 'Google Play Publisher',
        icon: gp.icon,
        genre: gp.genre || gp.categories?.[0]?.name || 'Productivity',
        score: Number(gp.score || gp.scoreText || 4.6),
        ratings: Number(gp.ratings || 150),
        installs: gp.installs,
        minInstalls: gp.minInstalls,
        maxInstalls: gp.maxInstalls,
        free: gp.free,
        priceText: gp.priceText,
        released: gp.released,
        updated: gp.updated ? new Date(gp.updated).toISOString() : undefined,
        version: gp.version,
        recentChanges: gp.recentChanges ? stripHtml(gp.recentChanges) : undefined,
        description: gp.description ? stripHtml(gp.description) : gp.summary,
        summary: gp.summary ? stripHtml(gp.summary) : undefined,
        contentRating: gp.contentRating || 'Everyone',
        screenshots: (gp.screenshots || []).filter((s): s is string => typeof s === 'string'),
        histogram: gp.histogram,
        url: gp.url || `https://play.google.com/store/apps/details?id=${encodeURIComponent(cleanPkg)}`,
      };

      const app = mapGooglePlayToAppRecord(cleanApp);

      const liveReviews: AppReviewItem[] = [];
      if (gpRevRes.status === 'fulfilled' && Array.isArray(gpRevRes.value?.data)) {
        for (let idx = 0; idx < gpRevRes.value.data.length; idx++) {
          const r = gpRevRes.value.data[idx];
          const body = String(r.text || '').trim();
          if (!body) continue;
          const rating = Math.min(5, Math.max(1, Number(r.score || 5)));
          const dateStr = r.date
            ? new Date(r.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : 'Recent';
          const firstSentence =
            (r.title && r.title.trim()) ||
            body.split(/[.!?\n]/)[0]?.slice(0, 68) ||
            'Google Play Review';
          const tags: string[] = [];
          for (const fk of FRICTION_KEYWORDS) if (fk.regex.test(body)) tags.push(fk.tag);
          for (const pk of PRAISE_KEYWORDS) if (pk.regex.test(body)) tags.push(pk.tag);
          const sentiment: AppReviewItem['sentiment'] =
            rating >= 4 ? 'positive' : rating === 3 ? 'mixed' : 'pain-point';
          liveReviews.push({
            id: r.id || `${cleanPkg}-gplay-${idx}`,
            author: r.userName || 'GooglePlayUser',
            rating,
            version: r.version || undefined,
            date: dateStr,
            title: firstSentence,
            body,
            sentiment,
            tags: tags.slice(0, 3),
            isLive: true,
          });
        }
      }

      const competitors: AppRecord[] =
        gpSimRes.status === 'fulfilled' && Array.isArray(gpSimRes.value)
          ? gpSimRes.value
              .filter((s) => s && s.appId && s.appId !== cleanPkg && s.title)
              .slice(0, 6)
              .map((s) => mapGooglePlayToAppRecord(mapGplaySummaryToClean(s)))
          : [];

      const finalReviews = liveReviews.length > 0 ? liveReviews : app.reviews;
      const synthesis = synthesizeReviews(
        finalReviews,
        app,
        liveReviews.length > 0 ? 'google-play-live' : 'modeled'
      );

      const bundle: AndroidFullBundle = {
        app,
        reviews: finalReviews,
        synthesis,
        competitors,
      };
      if (kv) {
        await kv.put(cacheKey, JSON.stringify(bundle), { expirationTtl: 3600 });
      }
      return bundle;
    }
  } catch {
    // Fall through to direct JSON-LD + AF_initDataCallback HTML scraper
  }

  try {
    const url = `https://play.google.com/store/apps/details?id=${encodeURIComponent(
      cleanPkg
    )}&hl=en&gl=us`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': BROWSER_UA,
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Parse Schema.org JSON-LD first for rock-solid baseline fields
    let ld: Record<string, unknown> = {};
    const ldMatch = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
    if (ldMatch?.[1]) {
      try {
        ld = JSON.parse(ldMatch[1]);
      } catch {
        // ignore
      }
    }

    const blocks = extractAfBlocks(html);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const info = (blocks['ds:5'] as any)?.[1]?.[2];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const agg = (ld.aggregateRating || {}) as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const author = (ld.author || {}) as any;

    const title =
      (Array.isArray(info?.[0]) ? info[0][0] : undefined) ||
      (typeof ld.name === 'string' ? ld.name : cleanPkg);
    const developer =
      info?.[68]?.[0] ||
      info?.[37]?.[0] ||
      (typeof author?.name === 'string' ? author.name : 'Google Play Publisher');
    const icon =
      info?.[95]?.[0]?.[3]?.[2] || (typeof ld.image === 'string' ? ld.image : undefined);
    const genre =
      info?.[79]?.[0]?.[0]?.[0] ||
      (typeof ld.applicationCategory === 'string' ? ld.applicationCategory : 'Productivity');
    const score = Number(
      info?.[51]?.[0]?.[1] || agg?.ratingValue || info?.[51]?.[0]?.[0] || 4.6
    );
    const ratings = Number(info?.[51]?.[2]?.[1] || agg?.ratingCount || 150);
    const installsTuple = info?.[13];
    const installs = Array.isArray(installsTuple) ? installsTuple[0] : undefined;
    const minInstalls = Array.isArray(installsTuple) ? Number(installsTuple[1] || 0) : undefined;
    const maxInstalls = Array.isArray(installsTuple) ? Number(installsTuple[2] || 0) : undefined;

    const histArr = info?.[51]?.[1];
    const histogram: Record<1 | 2 | 3 | 4 | 5, number> | undefined = Array.isArray(histArr)
      ? {
          1: Number(histArr?.[1]?.[1] || 0),
          2: Number(histArr?.[2]?.[1] || 0),
          3: Number(histArr?.[3]?.[1] || 0),
          4: Number(histArr?.[4]?.[1] || 0),
          5: Number(histArr?.[5]?.[1] || 0),
        }
      : undefined;

    const screenshots = Array.isArray(info?.[78]?.[0])
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        info[78][0]
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((s: any) => s?.[3]?.[2])
          .filter((u: unknown): u is string => typeof u === 'string')
      : [];

    const rawDesc =
      info?.[72]?.[0]?.[1] ||
      (typeof ld.description === 'string' ? ld.description : '') ||
      info?.[73]?.[0]?.[1] ||
      '';

    const cleanApp: CleanGooglePlayApp = {
      appId: cleanPkg,
      title,
      developer,
      icon,
      genre,
      score,
      ratings,
      installs,
      minInstalls,
      maxInstalls,
      released: info?.[10]?.[0],
      updated: info?.[145]?.[0]?.[0],
      version: info?.[140]?.[0]?.[0]?.[0],
      recentChanges: info?.[144]?.[1]?.[1] ? stripHtml(String(info[144][1][1])) : undefined,
      description: stripHtml(String(rawDesc)),
      contentRating:
        info?.[9]?.[0] ||
        (typeof ld.contentRating === 'string' ? ld.contentRating : 'Everyone'),
      screenshots,
      histogram,
      url: `https://play.google.com/store/apps/details?id=${encodeURIComponent(cleanPkg)}`,
    };

    const app = mapGooglePlayToAppRecord(cleanApp);

    // Extract real Google Play Customer Reviews from ds:10 (or whichever block holds review UUIDs)
    const reviews: AppReviewItem[] = [];
    for (const blockVal of Object.values(blocks)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const list = (blockVal as any)?.[0];
      if (
        Array.isArray(list) &&
        list.length > 0 &&
        Array.isArray(list[0]) &&
        typeof list[0][0] === 'string' &&
        typeof list[0][4] === 'string'
      ) {
        for (let idx = 0; idx < Math.min(25, list.length); idx++) {
          const r = list[idx];
          const rating = Math.min(5, Math.max(1, Number(r?.[2] || 5)));
          const body = String(r?.[4] || '').trim();
          if (!body) continue;
          const authorName = r?.[1]?.[0] || 'GooglePlayUser';
          const tsSec = Number(r?.[5]?.[0] || 0);
          const dateStr =
            tsSec > 1_000_000_000
              ? new Date(tsSec * 1000).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'Recent';
          const version = typeof r?.[10] === 'string' ? r[10] : undefined;
          const firstSentence = body.split(/[.!?\n]/)[0]?.slice(0, 68) || 'Google Play Review';
          const tags: string[] = [];
          for (const fk of FRICTION_KEYWORDS) if (fk.regex.test(body)) tags.push(fk.tag);
          for (const pk of PRAISE_KEYWORDS) if (pk.regex.test(body)) tags.push(pk.tag);
          const sentiment: AppReviewItem['sentiment'] =
            rating >= 4 ? 'positive' : rating === 3 ? 'mixed' : 'pain-point';
          reviews.push({
            id: r[0] || `${cleanPkg}-gp-${idx}`,
            author: authorName,
            rating,
            version,
            date: dateStr,
            title: firstSentence,
            body,
            sentiment,
            tags: tags.slice(0, 3),
            isLive: true,
          });
        }
        break;
      }
    }

    const finalReviews = reviews.length > 0 ? reviews : app.reviews;
    const source: ReviewSynthesis['source'] =
      reviews.length > 0 ? 'google-play-live' : 'modeled';
    const synthesis = synthesizeReviews(finalReviews, app, source);

    // Extract real Similar Android Apps from ds:8
    const competitors: AppRecord[] = [];
    const seenSim = new Set<string>([cleanPkg]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    function walkSimilar(node: any) {
      if (!Array.isArray(node) || competitors.length >= 6) return;
      const parsed = parseGplayListEntry(node);
      if (parsed && !seenSim.has(parsed.appId)) {
        seenSim.add(parsed.appId);
        competitors.push(mapGooglePlayToAppRecord(parsed));
        return;
      }
      for (const child of node) {
        if (Array.isArray(child)) walkSimilar(child);
      }
    }
    if (blocks['ds:8']) walkSimilar(blocks['ds:8']);

    const bundle: AndroidFullBundle = {
      app,
      reviews: finalReviews,
      synthesis,
      competitors,
    };

    if (kv) {
      await kv.put(cacheKey, JSON.stringify(bundle), { expirationTtl: 3600 });
    }
    return bundle;
  } catch {
    return null;
  }
}

export async function androidTopChartsLive(
  feed: 'top-free' | 'top-grossing' | 'top-paid' = 'top-free',
  limit = 24,
  kv?: KvLike
): Promise<LiveChartAppItem[]> {
  const cacheKey = `charts:v2:android:${feed}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return (JSON.parse(cached) as LiveChartAppItem[]).slice(0, limit);
    } catch {
      // ignore
    }
  }

  const cluster =
    feed === 'top-grossing'
      ? 'topgrossing'
      : feed === 'top-paid'
      ? 'topselling_paid'
      : 'topselling_free';

  // Primary engine: facundoolano/google-play-scraper list()
  try {
    const gpCollection =
      feed === 'top-grossing'
        ? gplay.collection.GROSSING
        : feed === 'top-paid'
        ? gplay.collection.TOP_PAID
        : gplay.collection.TOP_FREE;
    const gpList = await gplay.list({
      collection: gpCollection,
      num: limit,
      lang: 'en',
      country: 'us',
    });
    if (Array.isArray(gpList) && gpList.length > 0) {
      const items: LiveChartAppItem[] = gpList
        .filter((r) => r && r.appId && r.title)
        .slice(0, limit)
        .map((r, idx) => ({
          rank: idx + 1,
          id: r.appId,
          platform: 'android',
          name: r.title,
          developer: r.developer || 'Google Play Publisher',
          icon: r.icon || '',
          genre: 'Android App',
          url: r.url || `https://play.google.com/store/apps/details?id=${encodeURIComponent(r.appId)}`,
          feed,
          score: Number(r.score || r.scoreText || 0) || undefined,
        }));
      if (items.length > 0) {
        if (kv) await kv.put(cacheKey, JSON.stringify(items), { expirationTtl: 1800 });
        return items;
      }
    }
  } catch {
    // Fall through to direct vyAe2 batchexecute RPC
  }

  try {
    const rpcPayload = `[[["vyAe2","[[null,[[8,[20,${limit}]],true,null,[64,1,195,71,8,72,9,10,11,139,12,16,145,148,150,151,152,27,30,31,96,32,34,163,100,165,104,169,108,110,113,55,56,57,122],[null,null,[[[true],null,[[null,[]]],null,null,null,null,[null,2],null,null,null,null,null,null,[1],null,null,null,null,null,null,null,[1]],[null,[[null,[]]]],[null,[[null,[]]],null,[true]],[null,[[null,[]]]],null,null,null,null,[[[null,[]]]],[[[null,[]]]]],[[[[7,1],[[1,73,96,103,97,58,50,92,52,112,69,19,31,101,123,74,49,80,38,20,10,14,79,43,42,139]]]]]],null,null,[[[1,2],[10,8,9],[],[]]]],[2,\\"${cluster}\\",\\"APPLICATION\\"]]]",null,"generic"]]]`;
    const body = `f.req=${encodeURIComponent(rpcPayload)}&`;
    const rpcUrl =
      'https://play.google.com/_/PlayStoreUi/data/batchexecute?rpcids=vyAe2&source-path=%2Fstore%2Fapps&hl=en&gl=us&authuser=0&soc-app=121&soc-platform=1&soc-device=1&rt=c';

    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': BROWSER_UA,
      },
      body,
    });
    if (res.ok) {
      const text = await res.text();
      const lines = text.split('\n').filter((l) => l.trim().startsWith('[['));
      if (lines[0]) {
        const outer = JSON.parse(lines[0]);
        const inner = JSON.parse(outer[0][2]);
        const rawList = inner?.[0]?.[1]?.[0]?.[28]?.[0];
        if (Array.isArray(rawList) && rawList.length > 0) {
          const items: LiveChartAppItem[] = [];
          for (const entry of rawList) {
            const node = entry?.[0];
            const pkg = node?.[0]?.[0];
            const title = node?.[3];
            if (typeof pkg === 'string' && typeof title === 'string') {
              items.push({
                rank: items.length + 1,
                id: pkg,
                platform: 'android',
                name: title,
                developer: node?.[14] || 'Google Play Publisher',
                icon: node?.[1]?.[3]?.[2] || '',
                genre: node?.[5] || 'Android App',
                url: `https://play.google.com/store/apps/details?id=${encodeURIComponent(pkg)}`,
                feed,
                score: Number(node?.[4]?.[1] || node?.[4]?.[0] || 0) || undefined,
              });
            }
            if (items.length >= limit) break;
          }
          if (items.length > 0) {
            if (kv) await kv.put(cacheKey, JSON.stringify(items), { expirationTtl: 1800 });
            return items;
          }
        }
      }
    }
  } catch {
    // Fallback to parsing /store/apps ds:4
  }

  try {
    const res = await fetch('https://play.google.com/store/apps?hl=en&gl=us', {
      headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' },
    });
    if (res.ok) {
      const blocks = extractAfBlocks(await res.text());
      const items: LiveChartAppItem[] = [];
      const seen = new Set<string>();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      function walk(n: any) {
        if (!Array.isArray(n) || items.length >= limit) return;
        const parsed = parseGplayListEntry(n);
        if (parsed && !seen.has(parsed.appId)) {
          seen.add(parsed.appId);
          items.push({
            rank: items.length + 1,
            id: parsed.appId,
            platform: 'android',
            name: parsed.title,
            developer: parsed.developer,
            icon: parsed.icon || '',
            genre: parsed.genre || 'Android App',
            url: parsed.url || `https://play.google.com/store/apps/details?id=${parsed.appId}`,
            feed,
            score: parsed.score,
          });
          return;
        }
        for (const c of n) if (Array.isArray(c)) walk(c);
      }
      if (blocks['ds:4']) walk(blocks['ds:4']);
      if (kv && items.length > 0) {
        await kv.put(cacheKey, JSON.stringify(items), { expirationTtl: 1800 });
      }
      return items;
    }
  } catch {
    // ignore
  }

  return [];
}

// ============================================================================
// 3. UNIFIED CROSS-MARKET HELPERS (iOS + Android)
// ============================================================================

export async function searchAllMarketsLive(
  query: string,
  platform: 'all' | 'ios' | 'android' = 'all',
  kv?: KvLike
): Promise<{
  results: AppRecord[];
  source: string;
  iosLiveCount: number;
  androidLiveCount: number;
  iosFallbackIds: string[];
}> {
  const q = query.trim();
  if (!q) {
    return {
      results: SEEDED_APPS.slice(0, 12),
      source: 'seeded',
      iosLiveCount: 0,
      androidLiveCount: 0,
      iosFallbackIds: [],
    };
  }

  // Check if query is a direct iOS or Android URL / ID
  const direct = parseDirectStoreQuery(q);
  if (direct) {
    if (direct.platform === 'android') {
      const b = await androidAppFullLive(direct.id, kv);
      return {
        results: b ? [b.app] : [],
        source: b ? 'google-play-live' : 'none',
        iosLiveCount: 0,
        androidLiveCount: b ? 1 : 0,
        iosFallbackIds: [],
      };
    }
    const iosHit = await iosAppLive(direct.id, kv);
    return {
      results: iosHit ? [iosHit] : [],
      source: iosHit ? 'app-store-scraper-live' : 'none',
      iosLiveCount: iosHit ? 1 : 0,
      androidLiveCount: 0,
      iosFallbackIds: iosHit ? [] : [direct.id],
    };
  }

  // Short 1-char query: return instant seeded matches without burning upstream requests
  const lower = q.toLowerCase();
  const localMatches =
    platform === 'android'
      ? []
      : SEEDED_APPS.filter(
          (a) =>
            a.name.toLowerCase().includes(lower) ||
            a.developer.toLowerCase().includes(lower) ||
            a.category.toLowerCase().includes(lower) ||
            a.nicheSlug.toLowerCase().includes(lower)
        );

  if (q.length < 2) {
    return {
      results: localMatches.slice(0, 10),
      source: 'seeded',
      iosLiveCount: 0,
      androidLiveCount: 0,
      iosFallbackIds: [],
    };
  }

  const [iosRes, androidRes] = await Promise.all([
    platform === 'all' || platform === 'ios'
      ? iosSearchLive(q, platform === 'ios' ? 14 : 8, kv)
      : Promise.resolve({ apps: [] as AppRecord[], fallbackIds: [] as string[] }),
    platform === 'all' || platform === 'android'
      ? androidSearchLive(q, platform === 'android' ? 14 : 8, kv)
      : Promise.resolve([] as AppRecord[]),
  ]);

  const merged: AppRecord[] = [];
  const seen = new Set<string>();
  const pushUnique = (item: AppRecord) => {
    const key = `${item.platform}:${item.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  };

  if (platform === 'ios') {
    for (const a of iosRes.apps) pushUnique(a);
    for (const a of localMatches) pushUnique(a);
  } else if (platform === 'android') {
    for (const a of androidRes) pushUnique(a);
  } else {
    // Interleave real live iOS (app-store-scraper) & live Android (Google Play) results first!
    const maxLen = Math.max(iosRes.apps.length, androidRes.length);
    for (let i = 0; i < maxLen; i++) {
      if (iosRes.apps[i]) pushUnique(iosRes.apps[i]);
      if (androidRes[i]) pushUnique(androidRes[i]);
    }
    for (const a of localMatches) pushUnique(a);
  }

  const sourceParts: string[] = [];
  if (iosRes.apps.length > 0) sourceParts.push('app-store-scraper (iOS)');
  if (androidRes.length > 0) sourceParts.push('Google Play (Android)');
  if (sourceParts.length === 0) sourceParts.push('ledger-index');

  return {
    results: merged.slice(0, 18),
    source: sourceParts.join(' + '),
    iosLiveCount: iosRes.apps.length,
    androidLiveCount: androidRes.length,
    iosFallbackIds: iosRes.fallbackIds,
  };
}

export async function hydrateAnyMarketApp(
  platformHint: 'ios' | 'android',
  id: string,
  kv?: KvLike
): Promise<{
  app: AppRecord;
  reviews: AppReviewItem[];
  synthesis: ReviewSynthesis;
  competitors: AppRecord[];
} | null> {
  if (platformHint === 'android' || isAndroidPackageId(id)) {
    const bundle = await androidAppFullLive(id, kv);
    if (bundle) return bundle;
    return null;
  }

  const app = await iosAppLive(id, kv);
  if (!app) return null;

  const [revBundle, liveSim] = await Promise.all([
    iosReviewsLive(app, kv),
    iosSimilarLive(app.id, kv),
  ]);

  const seededComp = SEEDED_APPS.filter(
    (a) => a.id !== app.id && (a.nicheSlug === app.nicheSlug || a.categoryId === app.categoryId)
  ).slice(0, 6);

  const competitors = liveSim.length > 0 ? liveSim : seededComp;

  return {
    app,
    reviews: revBundle.reviews,
    synthesis: revBundle.synthesis,
    competitors,
  };
}
