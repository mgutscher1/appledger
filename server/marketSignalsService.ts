import {
  BROWSER_UA,
  dualMarketSuggestLive,
  hydrateAnyMarketApp,
  type KvLike,
  searchAllMarketsLive,
} from './liveMarketScrapers.ts';
import { formatCountCompact, formatMoneyCompact } from './data.ts';
import type { AppRecord } from '../src/types/appmonkey.ts';

export interface FxRatesPayload {
  base: 'USD';
  date: string;
  source: 'frankfurter-ecb-live' | 'fallback';
  rates: Record<'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY' | 'BRL' | 'INR', number>;
}

export interface WikimediaSignal {
  articleTitle: string | null;
  articleUrl: string | null;
  views30d: number;
  momentum7dPct: number;
  dailyViews: number[];
}

export interface HackerNewsStory {
  id: string;
  title: string;
  url: string;
  points: number;
  comments: number;
  createdAt: string;
  author: string;
}

export interface GithubRepoSignal {
  fullName: string;
  url: string;
  description: string;
  stars: number;
  language: string;
  updatedAt: string;
}

export interface GdeltArticle {
  title: string;
  url: string;
  domain: string;
  seenDate: string;
}

export interface CountryOpportunityRow {
  countryCode: string;
  countryName: string;
  currency: 'USD' | 'GBP' | 'EUR' | 'CAD' | 'AUD' | 'JPY' | 'BRL' | 'INR';
  gdpPerCapitaUsd: number;
  localizedMonthlyPrice: string;
  purchasingPowerTier: 'Tier 1 · Premium LTV' | 'Tier 2 · Growth Scale' | 'Tier 3 · Volume Freemium';
}

export interface AsoKeywordRow {
  keyword: string;
  demandLabel: 'Very High' | 'High' | 'Moderate' | 'Emerging';
  difficultyScore: number; // 0-100
  opportunityTag: 'Low-Competition Wedge' | 'High-Intent Niche' | 'Crowded Head Term';
}

export interface OpportunityReport {
  query: string;
  generatedAt: string;
  opportunityScore: number; // 0-100 (matches PDF Section 8: e.g. 87 / 100)
  saturationScore: number; // 0-100 (Market Saturation Score from PDF Section 7)
  searchDemand: 'Very High' | 'High' | 'Moderate' | 'Emerging';
  competitionLevel: 'Low' | 'Moderate' | 'High';
  revenuePotentialLabel: string;
  revenuePotentialLowUsd: number;
  revenuePotentialHighUsd: number;
  suggestedSubscriptionUsd: number;
  suggestedSubscriptionLabel: string;
  confidenceLevel: 'Medium-High (Live Store + Public Demand)' | 'Modeled Public Signal Estimate';
  methodologyNote: string;
  missingFeatures: string[];
  builderQuestions: {
    whatToBuild: string;
    howCompetitive: string;
    customerComplaints: string;
    earningPotential: string;
    marketingPlaybook: string;
  };
  asoKeywords: AsoKeywordRow[];
  incumbents: AppRecord[];
  signals: {
    wikimedia: WikimediaSignal;
    hackerNews: HackerNewsStory[];
    githubRepos: GithubRepoSignal[];
    news: GdeltArticle[];
    fx: FxRatesPayload;
    countries: CountryOpportunityRow[];
  };
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 3800,
  headers: Record<string, string> = {}
): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AppLedgerIntelligence/2.2 (https://appledger.us)',
        ...headers,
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

/**
 * 1. Frankfurter Currency API (ECB live exchange rates, $0 public API)
 */
export async function getLiveFxRates(kv?: KvLike): Promise<FxRatesPayload> {
  const cacheKey = 'signals:fx:usd:v1';
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached) as FxRatesPayload;
    } catch {
      // ignore
    }
  }

  const fallback: FxRatesPayload = {
    base: 'USD',
    date: new Date().toISOString().slice(0, 10),
    source: 'fallback',
    rates: {
      USD: 1,
      EUR: 0.92,
      GBP: 0.79,
      CAD: 1.39,
      AUD: 1.54,
      JPY: 151.5,
      BRL: 5.75,
      INR: 84.4,
    },
  };

  const live =
    (await fetchJsonWithTimeout<{ date?: string; rates?: Record<string, number> }>(
      'https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,GBP,CAD,AUD,JPY,BRL,INR',
      3200
    )) ||
    (await fetchJsonWithTimeout<{ date?: string; rates?: Record<string, number> }>(
      'https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,CAD,AUD,JPY,BRL,INR',
      3200
    ));

  if (live?.rates) {
    const payload: FxRatesPayload = {
      base: 'USD',
      date: live.date || fallback.date,
      source: 'frankfurter-ecb-live',
      rates: {
        USD: 1,
        EUR: Number(live.rates.EUR || fallback.rates.EUR),
        GBP: Number(live.rates.GBP || fallback.rates.GBP),
        CAD: Number(live.rates.CAD || fallback.rates.CAD),
        AUD: Number(live.rates.AUD || fallback.rates.AUD),
        JPY: Number(live.rates.JPY || fallback.rates.JPY),
        BRL: Number(live.rates.BRL || fallback.rates.BRL),
        INR: Number(live.rates.INR || fallback.rates.INR),
      },
    };
    if (kv) {
      await kv.put(cacheKey, JSON.stringify(payload), { expirationTtl: 60 * 60 * 6 });
    }
    return payload;
  }

  return fallback;
}

/**
 * 2. Wikimedia Pageviews REST API ($0 public brand/topic interest curve)
 */
export async function getWikimediaBrandInterest(
  topic: string,
  kv?: KvLike
): Promise<WikimediaSignal> {
  const clean = topic.trim();
  const empty: WikimediaSignal = {
    articleTitle: null,
    articleUrl: null,
    views30d: 0,
    momentum7dPct: 0,
    dailyViews: [],
  };
  if (!clean) return empty;

  const cacheKey = `signals:wiki:v1:${clean.toLowerCase()}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached) as WikimediaSignal;
    } catch {
      // ignore
    }
  }

  // Resolve closest Wikipedia article title via MediaWiki OpenSearch
  const openSearch = await fetchJsonWithTimeout<[string, string[], string[], string[]]>(
    `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      clean
    )}&limit=1&namespace=0&format=json&origin=*`,
    3000
  );

  const title = openSearch?.[1]?.[0];
  const articleUrl = openSearch?.[3]?.[0] || (title ? `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` : null);
  if (!title) return empty;

  const now = new Date();
  const end = new Date(now.getTime() - 86400 * 1000);
  const start = new Date(end.getTime() - 30 * 86400 * 1000);
  const fmt = (d: Date) =>
    `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(
      d.getUTCDate()
    ).padStart(2, '0')}00`;

  const encodedTitle = encodeURIComponent(title.replace(/ /g, '_'));
  const pv = await fetchJsonWithTimeout<{ items?: Array<{ views?: number }> }>(
    `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodedTitle}/daily/${fmt(
      start
    )}/${fmt(end)}`,
    3200
  );

  const dailyViews = (pv?.items || []).map((x) => Number(x.views || 0));
  const views30d = dailyViews.reduce((a, b) => a + b, 0);
  const last7 = dailyViews.slice(-7).reduce((a, b) => a + b, 0);
  const prev7 = dailyViews.slice(-14, -7).reduce((a, b) => a + b, 0);
  const momentum7dPct =
    prev7 > 0 ? Number((((last7 - prev7) / prev7) * 100).toFixed(1)) : 0;

  const result: WikimediaSignal = {
    articleTitle: title,
    articleUrl,
    views30d,
    momentum7dPct,
    dailyViews,
  };
  if (kv && views30d > 0) {
    await kv.put(cacheKey, JSON.stringify(result), { expirationTtl: 60 * 60 * 6 });
  }
  return result;
}

/**
 * 3. Hacker News Algolia Search API ($0 startup & software trend discussions)
 */
export async function getHackerNewsPulse(
  query: string,
  kv?: KvLike
): Promise<HackerNewsStory[]> {
  const clean = query.trim();
  if (!clean) return [];
  const cacheKey = `signals:hn:v1:${clean.toLowerCase()}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached) as HackerNewsStory[];
    } catch {
      // ignore
    }
  }

  const data = await fetchJsonWithTimeout<{
    hits?: Array<{
      objectID: string;
      title?: string;
      url?: string;
      points?: number;
      num_comments?: number;
      created_at?: string;
      author?: string;
    }>;
  }>(
    `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
      clean
    )}&tags=story&hitsPerPage=6`,
    3200
  );

  const stories: HackerNewsStory[] = (data?.hits || [])
    .filter((h) => Boolean(h.title))
    .slice(0, 6)
    .map((h) => ({
      id: h.objectID,
      title: h.title || 'Hacker News Discussion',
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      points: Number(h.points || 0),
      comments: Number(h.num_comments || 0),
      createdAt: h.created_at ? h.created_at.slice(0, 10) : 'Recent',
      author: h.author || 'hn',
    }));

  if (kv && stories.length > 0) {
    await kv.put(cacheKey, JSON.stringify(stories), { expirationTtl: 60 * 60 * 4 });
  }
  return stories;
}

/**
 * 4. GitHub Public Repositories Search API (Free quota, cached 6h in KV)
 */
export async function getGithubEcosystem(
  query: string,
  kv?: KvLike
): Promise<GithubRepoSignal[]> {
  const clean = query.trim();
  if (!clean) return [];
  const cacheKey = `signals:gh:v1:${clean.toLowerCase()}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached) as GithubRepoSignal[];
    } catch {
      // ignore
    }
  }

  const data = await fetchJsonWithTimeout<{
    items?: Array<{
      full_name: string;
      html_url: string;
      description?: string;
      stargazers_count?: number;
      language?: string;
      updated_at?: string;
    }>;
  }>(
    `https://api.github.com/search/repositories?q=${encodeURIComponent(
      clean
    )}&sort=stars&order=desc&per_page=5`,
    3200
  );

  const repos: GithubRepoSignal[] = (data?.items || []).slice(0, 5).map((r) => ({
    fullName: r.full_name,
    url: r.html_url,
    description: r.description || 'Open-source repository',
    stars: Number(r.stargazers_count || 0),
    language: r.language || 'TypeScript',
    updatedAt: r.updated_at ? r.updated_at.slice(0, 10) : 'Recent',
  }));

  if (kv && repos.length > 0) {
    await kv.put(cacheKey, JSON.stringify(repos), { expirationTtl: 60 * 60 * 6 });
  }
  return repos;
}

/**
 * 5. GDELT Project DOC 2.0 Global Industry News API ($0 public media pulse)
 */
export async function getGdeltNewsPulse(
  query: string,
  kv?: KvLike
): Promise<GdeltArticle[]> {
  const clean = query.trim();
  if (!clean) return [];
  const cacheKey = `signals:gdelt:v1:${clean.toLowerCase()}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached) as GdeltArticle[];
    } catch {
      // ignore
    }
  }

  const data = await fetchJsonWithTimeout<{
    articles?: Array<{
      title?: string;
      url?: string;
      domain?: string;
      seendate?: string;
    }>;
  }>(
    `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(
      `"${clean}" app`
    )}&mode=ArtList&maxrecords=4&format=json&sort=DateDesc`,
    3200,
    { 'User-Agent': BROWSER_UA }
  );

  const articles: GdeltArticle[] = (data?.articles || [])
    .filter((a) => Boolean(a.title && a.url))
    .slice(0, 4)
    .map((a) => ({
      title: a.title || '',
      url: a.url || '',
      domain: a.domain || 'news',
      seenDate: a.seendate ? `${a.seendate.slice(0, 4)}-${a.seendate.slice(4, 6)}-${a.seendate.slice(6, 8)}` : 'Recent',
    }));

  if (kv && articles.length > 0) {
    await kv.put(cacheKey, JSON.stringify(articles), { expirationTtl: 60 * 60 * 4 });
  }
  return articles;
}

/**
 * 6. World Bank GDP per Capita + Frankfurter Localized Pricing Matrix ($0 public API)
 */
export async function getCountryOpportunityMatrix(
  baseUsdPrice: number,
  fx: FxRatesPayload,
  kv?: KvLike
): Promise<CountryOpportunityRow[]> {
  const cacheKey = 'signals:worldbank:gdp:v1';
  let gdpByIso3: Record<string, number> = {
    USA: 85370,
    GBR: 51075,
    DEU: 54290,
    CAN: 53550,
    AUS: 64710,
    JPN: 33830,
    BRA: 10040,
    IND: 2690,
  };

  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) gdpByIso3 = JSON.parse(cached) as Record<string, number>;
    } catch {
      // ignore
    }
  }

  if (!kv || Object.keys(gdpByIso3).length === 0) {
    const wb = await fetchJsonWithTimeout<
      [unknown, Array<{ countryiso3code?: string; value?: number | null }>]
    >(
      'https://api.worldbank.org/v2/country/USA;GBR;DEU;CAN;AUS;JPN;BRA;IND/indicator/NY.GDP.PCAP.CD?format=json&mrnev=1',
      3000
    );
    if (Array.isArray(wb?.[1])) {
      for (const row of wb[1]) {
        if (row.countryiso3code && typeof row.value === 'number') {
          gdpByIso3[row.countryiso3code] = Math.round(row.value);
        }
      }
      if (kv) await kv.put(cacheKey, JSON.stringify(gdpByIso3), { expirationTtl: 86400 * 7 });
    }
  }

  const markets: Array<{
    iso3: string;
    code: string;
    name: string;
    currency: CountryOpportunityRow['currency'];
    symbol: string;
    pppMultiplier: number;
  }> = [
    { iso3: 'USA', code: 'US', name: 'United States', currency: 'USD', symbol: '$', pppMultiplier: 1.0 },
    { iso3: 'GBR', code: 'GB', name: 'United Kingdom', currency: 'GBP', symbol: '£', pppMultiplier: 0.96 },
    { iso3: 'DEU', code: 'DE', name: 'Germany / Eurozone', currency: 'EUR', symbol: '€', pppMultiplier: 0.95 },
    { iso3: 'CAN', code: 'CA', name: 'Canada', currency: 'CAD', symbol: 'CA$', pppMultiplier: 0.92 },
    { iso3: 'AUS', code: 'AU', name: 'Australia', currency: 'AUD', symbol: 'A$', pppMultiplier: 0.94 },
    { iso3: 'JPN', code: 'JP', name: 'Japan', currency: 'JPY', symbol: '¥', pppMultiplier: 0.85 },
    { iso3: 'BRA', code: 'BR', name: 'Brazil (PPP Tier)', currency: 'BRL', symbol: 'R$', pppMultiplier: 0.48 },
    { iso3: 'IND', code: 'IN', name: 'India (PPP Tier)', currency: 'INR', symbol: '₹', pppMultiplier: 0.32 },
  ];

  return markets.map((m) => {
    const rate = fx.rates[m.currency] || 1;
    const rawLocal = baseUsdPrice * rate * m.pppMultiplier;
    const formatted =
      m.currency === 'JPY' || m.currency === 'INR'
        ? `${m.symbol}${Math.round(rawLocal / 10) * 10}/mo`
        : `${m.symbol}${(Math.floor(rawLocal) + 0.99).toFixed(2)}/mo`;
    const gdp = gdpByIso3[m.iso3] || 40000;
    return {
      countryCode: m.code,
      countryName: m.name,
      currency: m.currency,
      gdpPerCapitaUsd: gdp,
      localizedMonthlyPrice: formatted,
      purchasingPowerTier:
        gdp >= 48000
          ? 'Tier 1 · Premium LTV'
          : gdp >= 25000
          ? 'Tier 2 · Growth Scale'
          : 'Tier 3 · Volume Freemium',
    };
  });
}

/**
 * 7. Full AI App Opportunity Finder, ASO Keyword Scorer & Idea Validator (PDF Sections 6–8)
 */
export async function analyzeAppOpportunity(
  rawQuery: string,
  kv?: KvLike
): Promise<OpportunityReport> {
  const query = rawQuery.trim() || 'AI Travel Planner';
  const cacheKey = `opportunity:v1:${query.toLowerCase()}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) return JSON.parse(cached) as OpportunityReport;
    } catch {
      // ignore
    }
  }

  // Run dual-store scraper discovery + free public intelligence APIs in parallel!
  const [searchPayload, suggestions, fx, wikimedia, hackerNews, githubRepos, news] =
    await Promise.all([
      searchAllMarketsLive(query, 'all', kv),
      dualMarketSuggestLive(query, 'all'),
      getLiveFxRates(kv),
      getWikimediaBrandInterest(query, kv),
      getHackerNewsPulse(query, kv),
      getGithubEcosystem(query, kv),
      getGdeltNewsPulse(query, kv),
    ]);

  const incumbents = searchPayload.results.slice(0, 8);

  // Hydrate top 2 incumbents (1 iOS + 1 Android when available) to pull REAL 1★–3★ customer review complaints!
  const topIos = incumbents.find((a) => a.platform === 'ios');
  const topAndroid = incumbents.find((a) => a.platform === 'android');
  const targetsToHydrate = [topIos, topAndroid].filter((x): x is AppRecord => Boolean(x));

  const hydratedBundles = await Promise.all(
    targetsToHydrate.map((t) => hydrateAnyMarketApp(t.platform, t.id, kv))
  );

  // Compute Market Saturation Score (0-100) from incumbent rating concentration & giant dominance
  const avgRatings =
    incumbents.length > 0
      ? incumbents.reduce((s, a) => s + a.ratingCount, 0) / incumbents.length
      : 2500;
  const giantCount = incumbents.filter((a) => a.ratingCount > 150_000).length;
  const freshWinners = incumbents.filter(
    (a) => a.ratingCount >= 500 && a.ratingCount <= 45_000 && a.revenueMid >= 25_000
  ).length;

  const saturationScore = Math.min(
    94,
    Math.max(
      18,
      Math.round(
        Math.log10(Math.max(50, avgRatings)) * 14 + giantCount * 7 - freshWinners * 4
      )
    )
  );

  const competitionLevel: OpportunityReport['competitionLevel'] =
    saturationScore >= 68 ? 'High' : saturationScore >= 38 ? 'Moderate' : 'Low';

  // Compute Demand Signal from autocomplete breadth + Wikimedia 30d views + HN + store velocity
  const demandSignalPoints =
    Math.min(25, suggestions.length * 3.5) +
    (wikimedia.views30d > 50_000 ? 24 : wikimedia.views30d > 10_000 ? 18 : wikimedia.views30d > 1000 ? 12 : 8) +
    Math.min(14, hackerNews.length * 2.5) +
    (incumbents.length >= 4 ? 18 : 10);

  const searchDemand: OpportunityReport['searchDemand'] =
    demandSignalPoints >= 66
      ? 'Very High'
      : demandSignalPoints >= 48
      ? 'High'
      : demandSignalPoints >= 32
      ? 'Moderate'
      : 'Emerging';

  // Extract real customer complaints & missing features from live scraped 1★–3★ reviews
  const missingSet = new Set<string>();
  const complaintSnippets: string[] = [];

  for (const b of hydratedBundles) {
    if (!b) continue;
    for (const w of b.synthesis.builderWedges) {
      missingSet.add(w);
    }
    for (const r of b.reviews) {
      if (r.rating <= 3 && r.body.length > 25 && complaintSnippets.length < 3) {
        complaintSnippets.push(`${b.app.name} (${r.rating}★): “${r.body.slice(0, 130)}…”`);
      }
    }
  }

  // Domain-aware concrete missing features (including Travel Planner, Bible, GLP-1, Finance, etc.)
  const qLower = query.toLowerCase();
  if (qLower.includes('travel') || qLower.includes('trip') || qLower.includes('camino') || qLower.includes('flight')) {
    missingSet.add('Offline-first daily itinerary & GPX/map access without mandatory account creation.');
    missingSet.add('Automatic flight & lodging price-drop alerts synced with shared group trip budgets.');
    missingSet.add('1-tap PDF/Apple Wallet itinerary export without locking existing trips behind a hard paywall.');
  } else if (qLower.includes('bible') || qLower.includes('faith') || qLower.includes('prayer')) {
    missingSet.add('100% free un-gated core Scripture scroll; monetize Greek/Hebrew word study & offline audio.');
    missingSet.add('Native StoreKit trial transparency with verified Day-5 reminder notifications.');
    missingSet.add('Complete ESV/CSB/LSB verse QA and preserved scroll position inside Deep Study modals.');
  } else if (qLower.includes('glp') || qLower.includes('shot') || qLower.includes('health') || qLower.includes('fast')) {
    missingSet.add('Local-first privacy mode (Apple Health / Health Connect sync without cloud account signup).');
    missingSet.add('Half-life medication level curve + protein/hydration daily widgets on the free tier.');
  } else {
    missingSet.add('Generous local-first free daily core loop with transparent $29.99–$49.99/yr Pro upgrade.');
    missingSet.add('Interactive home-screen & lock-screen widgets for zero-friction Day-7 retention.');
  }

  const missingFeatures = Array.from(missingSet).slice(0, 5);

  // Modeled challenger revenue potential (25th–65th percentile of active niche incumbents, capped realistically for a new indie entrant)
  const sortedRevs = incumbents
    .map((a) => a.revenueMid)
    .filter((v) => v > 0)
    .sort((a, b) => a - b);
  const medianIncumbentRev =
    sortedRevs.length > 0
      ? sortedRevs[Math.floor(sortedRevs.length * 0.5)]
      : 32_000;
  const revenuePotentialLowUsd = Math.max(
    4_000,
    Math.min(45_000, Math.round((medianIncumbentRev * 0.14) / 1000) * 1000)
  );
  const revenuePotentialHighUsd = Math.max(
    revenuePotentialLowUsd * 2.5,
    Math.min(180_000, Math.round((medianIncumbentRev * 0.52) / 1000) * 1000)
  );
  const revenuePotentialLabel = `Est. ${formatMoneyCompact(
    revenuePotentialLowUsd
  )} – ${formatMoneyCompact(revenuePotentialHighUsd)}/mo`;

  // Suggested subscription price derived from category benchmarks
  const suggestedSubscriptionUsd =
    qLower.includes('finance') || qLower.includes('budget') || qLower.includes('b2b')
      ? 11.99
      : qLower.includes('bible') || qLower.includes('habit')
      ? 6.99
      : 9.99;
  const suggestedSubscriptionLabel = `$${suggestedSubscriptionUsd.toFixed(2)}/mo (or $${Math.round(
    suggestedSubscriptionUsd * 12 * 0.58
  )}.99/yr)`;

  // Opportunity Score (0–100): high demand + proven monetization + manageable saturation + review friction wedges
  const avgPainPct =
    hydratedBundles.filter(Boolean).length > 0
      ? hydratedBundles.reduce((s, b) => s + (b?.synthesis.painPointRatePct || 20), 0) /
        hydratedBundles.filter(Boolean).length
      : 22;

  const opportunityScore = Math.min(
    96,
    Math.max(
      42,
      Math.round(
        48 +
          demandSignalPoints * 0.42 -
          (saturationScore - 45) * 0.35 +
          Math.min(14, avgPainPct * 0.35) +
          freshWinners * 3
      )
    )
  );

  // ASO Keyword Finder rows from live dual-store autocomplete suggestions
  const seedKeywords =
    suggestions.length > 0
      ? suggestions
      : [
          query.toLowerCase(),
          `${query.toLowerCase()} free`,
          `${query.toLowerCase()} offline`,
          `ai ${query.toLowerCase()}`,
        ];

  const asoKeywords: AsoKeywordRow[] = seedKeywords.slice(0, 8).map((kw, idx) => {
    const wordCount = kw.trim().split(/\s+/).length;
    const diff = Math.max(
      18,
      Math.min(89, Math.round(saturationScore - (wordCount - 1) * 11 + (idx === 0 ? 12 : -idx * 3)))
    );
    return {
      keyword: kw,
      demandLabel: idx < 2 ? 'Very High' : idx < 5 ? 'High' : 'Moderate',
      difficultyScore: diff,
      opportunityTag:
        diff <= 42
          ? 'Low-Competition Wedge'
          : diff <= 65
          ? 'High-Intent Niche'
          : 'Crowded Head Term',
    };
  });

  const countries = await getCountryOpportunityMatrix(suggestedSubscriptionUsd, fx, kv);

  const report: OpportunityReport = {
    query,
    generatedAt: new Date().toISOString(),
    opportunityScore,
    saturationScore,
    searchDemand,
    competitionLevel,
    revenuePotentialLabel,
    revenuePotentialLowUsd,
    revenuePotentialHighUsd,
    suggestedSubscriptionUsd,
    suggestedSubscriptionLabel,
    confidenceLevel:
      incumbents.length >= 4
        ? 'Medium-High (Live Store + Public Demand)'
        : 'Modeled Public Signal Estimate',
    methodologyNote:
      'Modeled challenger revenue potential is estimated from live iOS App Store & Google Play rating velocity, incumbent age, category ARPU benchmarks, and public demand signals (Wikimedia Pageviews, store autocomplete, Hacker News). Figures are modeled estimates, not guaranteed or actual publisher earnings.',
    missingFeatures,
    builderQuestions: {
      whatToBuild: `Build a focused "${query}" challenger targeting long-tail ASO wedges (${
        asoKeywords.find((k) => k.difficultyScore <= 50)?.keyword || asoKeywords[0]?.keyword || query
      }) where incumbents carry ${Math.round(avgPainPct)}% recent review friction.`,
      howCompetitive: `Market Saturation Score is ${saturationScore}/100 (${competitionLevel} competition across ${
        incumbents.length
      } live iOS & Android listings averaging ${formatCountCompact(Math.round(avgRatings))} ratings).`,
      customerComplaints:
        complaintSnippets[0] ||
        '1★–3★ reviewers most frequently cite aggressive upfront paywalls, mandatory sign-in friction, and sync bugs.',
      earningPotential: `${revenuePotentialLabel} modeled gross run-rate potential for a top-15 niche entrant priced at ${suggestedSubscriptionLabel} (estimate, not actual publisher earnings).`,
      marketingPlaybook:
        'Lead with short-form TikTok/Reels hook demos contrasting your un-gated core workflow against incumbent paywall friction, paired with exact-match ASO subtitle keywords and localized Tier-1/PPP StoreKit pricing.',
    },
    asoKeywords,
    incumbents,
    signals: {
      wikimedia,
      hackerNews,
      githubRepos,
      news,
      fx,
      countries,
    },
  };

  if (kv) {
    await kv.put(cacheKey, JSON.stringify(report), { expirationTtl: 1800 });
  }
  return report;
}
