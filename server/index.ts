import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import { serve as serveInngestExpress } from 'inngest/express';
import {
  formatCountCompact,
  formatMoneyCompact,
  LIVE_APP_CACHE,
  mapItunesToAppRecord,
  MARKET_CATEGORIES,
  NICHES,
  SEEDED_APPS,
  TICKER_ITEMS,
} from './data.ts';
import {
  fetchJsonSafe,
  fetchLiveAppReviews,
  hydrateAppWithLiveStore,
  warmUpSeededIcons,
} from './storeService.ts';
import {
  androidTopChartsLive,
  dualMarketSuggestLive,
  hydrateAnyMarketApp,
  iosTopChartsLive,
  isAndroidPackageId,
  searchAllMarketsLive,
} from './liveMarketScrapers.ts';
import { buildSatoriAppVNode, renderEdgeOgSvg, renderTeardownOgSvg } from './satoriOg.ts';
import {
  inngest,
  inngestFunctions,
  loadWorkflowLedger,
  triggerDurableWorkflow,
} from './inngestWorkflows.ts';
import {
  analyzeAppOpportunity,
  getGdeltNewsPulse,
  getHackerNewsPulse,
  getLiveFxRates,
  getWikimediaBrandInterest,
} from './marketSignalsService.ts';
import {
  cancelSubscriptionAtPeriodEnd,
  getSubscriptionAccount,
  PLAN_CATALOG,
  processSubscriptionCheckout,
  PROMO_CODES,
  recordDossierView,
  recordExport,
  recordMcpCall,
  resumeSubscription,
  rotateMcpApiKey,
  updateSubscriptionPlan,
} from './billingService.ts';
import {
  STRIPE_LIVE_PORTAL_URL,
  verifyStripeWebhookSignature,
} from './stripeCatalog.ts';
import type { AppRecord, BillingInterval, PlanTier } from '../src/types/appmonkey.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as unknown as { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  })
);

// Mount official Inngest Express handler (https://github.com/inngest/inngest-js)
app.use('/api/inngest', serveInngestExpress({ client: inngest, functions: inngestFunctions }));

let cachedSatoriFont: ArrayBuffer | null = null;
async function getSatoriFont(): Promise<ArrayBuffer | null> {
  if (cachedSatoriFont) return cachedSatoriFont;
  try {
    const res = await fetch(
      'https://cdn.jsdelivr.net/fontsource/fonts/plus-jakarta-sans@latest/latin-700-normal.ttf'
    );
    if (res.ok) {
      cachedSatoriFont = await res.arrayBuffer();
      return cachedSatoriFont;
    }
  } catch {
    // ignore
  }
  return null;
}

function getAllKnownApps(): AppRecord[] {
  const map = new Map<string, AppRecord>();
  for (const item of SEEDED_APPS) map.set(item.id, item);
  for (const [id, item] of LIVE_APP_CACHE.entries()) {
    if (!map.has(id)) map.set(id, item);
  }
  return Array.from(map.values());
}

// Bootstrap payload for fast landing page render
app.get('/api/v1/public/bootstrap', (_req, res) => {
  res.json({
    apps: SEEDED_APPS,
    categories: MARKET_CATEGORIES,
    niches: NICHES,
    ticker: TICKER_ITEMS,
    subscription: getSubscriptionAccount(),
  });
});

// ============================================================================
// Subscription, Quota Metering, Invoices & Stripe Checkout Routes
// ============================================================================
app.get('/api/v1/billing/status', (_req, res) => {
  res.json({
    account: getSubscriptionAccount(),
    catalog: PLAN_CATALOG,
    promoCodes: PROMO_CODES,
  });
});

app.post('/api/v1/billing/checkout', async (req, res) => {
  const { tier, interval, withTrial, email, name, promoCode } = req.body || {};
  const validTier: 'pro' | 'team' = tier === 'team' ? 'team' : 'pro';
  const validInterval: BillingInterval = interval === 'annual' ? 'annual' : 'monthly';
  const originUrl = `${req.protocol}://${req.get('host')}`;

  const result = await processSubscriptionCheckout({
    tier: validTier,
    interval: validInterval,
    withTrial: Boolean(withTrial),
    email,
    name,
    promoCode,
    originUrl,
  });

  res.json(result);
});

app.post('/api/v1/billing/portal', (_req, res) => {
  res.json({ portalUrl: STRIPE_LIVE_PORTAL_URL });
});

app.post('/api/v1/billing/confirm-session', (_req, res) => {
  res.json({ verified: getSubscriptionAccount().tier !== 'free', account: getSubscriptionAccount() });
});

app.post('/api/v1/billing/sync-email', (_req, res) => {
  res.json({ matched: getSubscriptionAccount().tier !== 'free', account: getSubscriptionAccount() });
});

app.post('/api/v1/billing/change-plan', (req, res) => {
  const tier = (['free', 'pro', 'team'].includes(req.body?.tier) ? req.body.tier : 'pro') as PlanTier;
  const interval: BillingInterval = req.body?.interval === 'annual' ? 'annual' : 'monthly';
  const account = updateSubscriptionPlan(tier, interval);
  res.json({ account });
});

app.post('/api/v1/billing/cancel', (_req, res) => {
  res.json({ account: cancelSubscriptionAtPeriodEnd() });
});

app.post('/api/v1/billing/resume', (_req, res) => {
  res.json({ account: resumeSubscription() });
});

app.post('/api/v1/billing/rotate-key', (_req, res) => {
  res.json({ account: rotateMcpApiKey() });
});

app.post('/api/v1/billing/record-export', (_req, res) => {
  recordExport();
  res.json({ account: getSubscriptionAccount() });
});

app.post('/api/v1/billing/webhook', async (req, res) => {
  const whSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (whSecret) {
    const rawBody = (req as unknown as { rawBody?: string }).rawBody || JSON.stringify(req.body);
    const sig = req.header('stripe-signature') || null;
    const valid = await verifyStripeWebhookSignature(rawBody, sig, whSecret);
    if (!valid) {
      res.status(400).json({ error: 'Invalid Stripe-Signature' });
      return;
    }
  }
  const event = req.body;
  if (event?.type === 'checkout.session.completed') {
    const obj = event.data?.object || {};
    const tier: PlanTier = obj.metadata?.tier === 'team' ? 'team' : 'pro';
    const interval: BillingInterval = obj.metadata?.interval === 'annual' ? 'annual' : 'monthly';
    updateSubscriptionPlan(tier, interval, {
      email: obj.customer_details?.email || obj.customer_email,
      name: obj.customer_details?.name,
      withTrial: obj.metadata?.trial === '1',
      stripeCustomerId: typeof obj.customer === 'string' ? obj.customer : null,
      stripeSubscriptionId: typeof obj.subscription === 'string' ? obj.subscription : null,
    });
  } else if (event?.type === 'customer.subscription.deleted') {
    updateSubscriptionPlan('free', 'monthly');
  }
  res.json({ received: true });
});

// Live US App Store & Google Play Top Charts
app.get('/api/v1/charts/live', async (req, res) => {
  const platform = req.query.platform === 'android' ? 'android' : 'ios';
  const feed: 'top-free' | 'top-grossing' | 'top-paid' =
    req.query.feed === 'top-paid'
      ? 'top-paid'
      : req.query.feed === 'top-grossing'
      ? 'top-grossing'
      : 'top-free';
  const items =
    platform === 'android'
      ? await androidTopChartsLive(feed, 24)
      : await iosTopChartsLive(feed, 24);
  res.json({ platform, feed, items });
});

// Live Dual-Market App Search (iOS via app-store-scraper + Android via Google Play)
app.get('/api/v1/apps/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const platform: 'all' | 'ios' | 'android' =
    req.query.platform === 'ios'
      ? 'ios'
      : req.query.platform === 'android'
      ? 'android'
      : 'all';
  const payload = await searchAllMarketsLive(q, platform);
  res.json(payload);
});

app.get('/api/v1/apps/suggest', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const platform: 'all' | 'ios' | 'android' =
    req.query.platform === 'ios'
      ? 'ios'
      : req.query.platform === 'android'
      ? 'android'
      : 'all';
  const suggestions = await dualMarketSuggestLive(q, platform);
  res.json({ suggestions });
});

// Vercel Satori OpenGraph / Social Card Endpoints
app.get('/api/v1/og/teardown/:slug', (_req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.send(renderTeardownOgSvg());
});

app.get('/api/v1/og/:platform/:id', async (req, res) => {
  const plat = req.params.platform === 'android' ? 'android' : 'ios';
  const bundle = await hydrateAnyMarketApp(plat, req.params.id);
  const targetApp = bundle?.app || SEEDED_APPS[0];
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  const fontData = await getSatoriFont();
  if (fontData) {
    try {
      const svg = await satori(buildSatoriAppVNode(targetApp), {
        width: 1200,
        height: 630,
        fonts: [
          {
            name: 'Plus Jakarta Sans',
            data: fontData,
            weight: 700,
            style: 'normal',
          },
        ],
      });
      res.setHeader('X-OG-Renderer', 'vercel-satori');
      res.send(svg);
      return;
    } catch {
      // Fall back to deterministic SVG if font glyph missing
    }
  }
  res.send(renderEdgeOgSvg(targetApp));
});

app.post('/api/v1/og/cache', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/v1/workflows/status', async (_req, res) => {
  const ledger = await loadWorkflowLedger();
  res.json({
    engine: 'inngest-js',
    serveEndpoint: '/api/inngest',
    cloudConnected: Boolean(process.env.INNGEST_EVENT_KEY),
    functions: [
      {
        id: 'hydrate-market-dossier',
        name: 'Hydrate iOS & Android Market Dossier',
        trigger: 'event: appledger/app.hydrate.requested',
      },
      {
        id: 'sync-dual-market-top-charts',
        name: 'Sync Live US iOS & Google Play Top Charts',
        trigger: 'cron: TZ=America/Chicago 0 */6 * * * | event: appledger/charts.sync.requested',
      },
      {
        id: 'record-conversion-funnel-event',
        name: 'Record Conversion Funnel Attribution',
        trigger: 'event: appledger/funnel.event.recorded',
      },
    ],
    ledger,
  });
});

app.post('/api/v1/workflows/trigger', async (req, res) => {
  const { kind, platform, appId } = req.body || {};
  const result =
    kind === 'hydrate-app' && appId
      ? await triggerDurableWorkflow(
          {
            kind: 'hydrate-app',
            platform: platform === 'android' ? 'android' : 'ios',
            appId: String(appId),
          },
          undefined,
          process.env.INNGEST_EVENT_KEY
        )
      : await triggerDurableWorkflow({ kind: 'sync-charts' }, undefined, process.env.INNGEST_EVENT_KEY);
  res.json({ ok: true, ...result });
});

app.get('/api/v1/opportunities/analyze', async (req, res) => {
  const q = String(req.query.q || 'AI Travel Planner').trim();
  const report = await analyzeAppOpportunity(q);
  res.json(report);
});

app.get('/api/v1/signals/fx', async (_req, res) => {
  res.json(await getLiveFxRates());
});

app.get('/api/v1/signals/app', async (req, res) => {
  const name = String(req.query.name || '').trim();
  const [fx, wikimedia, hackerNews, news] = await Promise.all([
    getLiveFxRates(),
    getWikimediaBrandInterest(name),
    getHackerNewsPulse(name),
    getGdeltNewsPulse(name),
  ]);
  res.json({ fx, wikimedia, hackerNews, news });
});

app.post('/api/v1/apps/cache-itunes', (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 16) : [];
  const mapped: AppRecord[] = [];
  for (const raw of items) {
    if (raw?.trackId && raw?.trackName) mapped.push(mapItunesToAppRecord(raw));
  }
  res.json({ ok: true, results: mapped });
});

// Head-to-Head Multi-App Comparison Endpoint (iOS & Android)
app.get('/api/v1/apps/compare', async (req, res) => {
  const rawIds = String(req.query.ids || '6756558351,1528595748,6478942469')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const bundles = (
    await Promise.all(
      rawIds.map((id) =>
        hydrateAnyMarketApp(isAndroidPackageId(id) ? 'android' : 'ios', id)
      )
    )
  ).filter((b): b is NonNullable<typeof b> => Boolean(b));

  const withReviews = bundles.map((b) => ({
    app: b.app,
    reviewSynthesis: b.synthesis,
  }));

  let verdict = '';
  if (withReviews.length >= 2) {
    const byRev = [...withReviews].sort((a, b) => b.app.revenueMid - a.app.revenueMid);
    const byGrowth = [...withReviews].sort((a, b) => b.app.delta7dPct - a.app.delta7dPct);
    const highestFriction = [...withReviews].sort(
      (a, b) => b.reviewSynthesis.painPointRatePct - a.reviewSynthesis.painPointRatePct
    )[0];

    verdict = `${byRev[0].app.name} (${byRev[0].app.platform.toUpperCase()}) leads modeled gross monetization (${byRev[0].app.revenueRangeLabel}), while ${byGrowth[0].app.name} has the strongest 7-day momentum (${byGrowth[0].app.delta7dPct >= 0 ? '+' : ''}${byGrowth[0].app.delta7dPct}%). ${highestFriction.app.name} shows a ${highestFriction.reviewSynthesis.painPointRatePct}% user friction rate in recent reviews — opening a wedge around ${highestFriction.reviewSynthesis.topThemes.find((t) => t.kind === 'friction')?.tag.toLowerCase() || 'lighter annual pricing'}.`;
  }

  res.json({ compared: withReviews, verdict });
});

// Individual App X-Ray Dossier (Both iOS & Android!)
app.get('/api/v1/apps/:platform/:id', async (req, res) => {
  const platform = req.params.platform === 'android' ? 'android' : 'ios';
  const { id } = req.params;
  const bundle = await hydrateAnyMarketApp(platform, id);

  if (!bundle) {
    res.status(404).json({ error: 'App not found' });
    return;
  }

  recordDossierView();

  res.json({
    app: bundle.app,
    competitors: bundle.competitors,
    liveReviews: bundle.reviews,
    reviewSynthesis: bundle.synthesis,
    subscription: getSubscriptionAccount(),
  });
});

app.get('/api/v1/public/market-map', (_req, res) => {
  res.json({ categories: MARKET_CATEGORIES });
});

app.get('/api/v1/gaps/board', (_req, res) => {
  const enriched = NICHES.map((niche) => ({
    ...niche,
    apps: niche.appIds
      .map((id) => SEEDED_APPS.find((a) => a.id === id))
      .filter((a): a is AppRecord => Boolean(a)),
  }));
  res.json({ niches: enriched });
});

app.get('/api/v1/ads', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const appsWithAds = getAllKnownApps().filter((a) => {
    if (!q) return a.ads.length > 0;
    return (
      a.name.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      a.ads.some(
        (ad) => ad.hookText.toLowerCase().includes(q) || ad.bodyCopy.toLowerCase().includes(q)
      )
    );
  });
  res.json({ apps: appsWithAds });
});

// Ask AppMonkey conversational intelligence endpoint
app.post('/api/v1/assistant/query', async (req, res) => {
  const prompt = String(req.body?.prompt || '').trim();
  const lower = prompt.toLowerCase();

  let matchedApps = getAllKnownApps().filter(
    (a) =>
      lower.includes(a.name.toLowerCase().split(':')[0].split('–')[0].trim()) ||
      lower.includes(a.nicheSlug) ||
      lower.includes(a.category.toLowerCase())
  );

  const matchedNiches = NICHES.filter(
    (n) =>
      lower.includes(n.name.toLowerCase()) ||
      lower.includes(n.slug) ||
      (lower.includes('uncrowded') && n.status !== 'CROWDED') ||
      (lower.includes('gap') && n.status === 'EARLY GAP') ||
      (lower.includes('beatable') && n.status === 'BEATABLE LEADERS')
  );

  if (matchedApps.length === 0 && prompt.length > 2) {
    const itunesData = await fetchJsonSafe<{ results?: Parameters<typeof mapItunesToAppRecord>[0][] }>(
      `https://itunes.apple.com/search?term=${encodeURIComponent(prompt)}&entity=software&country=us&limit=4`
    );
    if (itunesData?.results?.length) {
      matchedApps = itunesData.results.map(mapItunesToAppRecord);
    }
  }

  if (lower.includes('mover') || lower.includes('growing') || lower.includes('exploding')) {
    matchedApps = [...SEEDED_APPS].sort((a, b) => b.delta7dPct - a.delta7dPct).slice(0, 5);
  } else if (matchedApps.length === 0) {
    matchedApps = SEEDED_APPS.slice(0, 4);
  }

  const topNiches =
    matchedNiches.length > 0
      ? matchedNiches
      : NICHES.filter((n) => n.status !== 'CROWDED').slice(0, 3);
  const leadApp = matchedApps[0];
  const leadNiche = topNiches[0];

  let liveReviewLine = '';
  if (leadApp) {
    const hydrated = await hydrateAppWithLiveStore(leadApp.id);
    if (hydrated) {
      const rev = await fetchLiveAppReviews(hydrated);
      liveReviewLine = `- **Live Review Sentiment (${hydrated.name} · ${rev.synthesis.totalSampled} recent reviews):** ${rev.synthesis.averageSampled}★ recent avg · **${rev.synthesis.painPointRatePct}% friction rate**. *Top builder wedge:* ${rev.synthesis.builderWedges[0]}`;
    }
  }

  const answer = [
    `Based on AppLedger's store signals across **${getAllKnownApps().length}+ modeled apps**, live App Store feeds, and **${MARKET_CATEGORIES.length} categories**:`,
    leadNiche
      ? `- **Niche Signal (${leadNiche.name} · ${leadNiche.status}):** Generates **${leadNiche.monthlyRevenueLabel}** across ${leadNiche.appsCount} tracked apps, where the #1 leader holds **${leadNiche.topAppSharePct}%** share and the median app earns **${leadNiche.medianEarningsLabel}**. *Thesis:* ${leadNiche.gapThesis}`
      : '',
    leadApp
      ? `- **Benchmark App (${leadApp.name}):** Modeled at **${leadApp.revenueRangeLabel}** (${formatMoneyCompact(leadApp.revenueMid)} midpoint) on **${leadApp.downloadsRangeLabel}** monthly downloads, running **${leadApp.adsCount} active Meta creatives** (longest running **${leadApp.longestAdDays}d**).`
      : '',
    liveReviewLine,
  ]
    .filter(Boolean)
    .join('\n\n');

  res.json({
    answer,
    apps: matchedApps.slice(0, 4),
    niches: topNiches.slice(0, 3),
    toolCalled: matchedNiches.length > 0 ? 'analyze_niche + live_reviews' : 'xray_app + live_reviews',
  });
});

// ============================================================================
// Model Context Protocol (MCP) Streamable HTTP Server (/api/mcp) — 6 Live Tools
// ============================================================================
const MCP_TOOLS = [
  {
    name: 'search_apps',
    description:
      'Search live Apple App Store + AppLedger index with modeled monthly revenue bands, download estimates, and Meta ad counts.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'App name, keyword, or category to search' },
      },
      required: ['query'],
    },
  },
  {
    name: 'analyze_niche',
    description:
      'Analyze app store niches for revenue size, leader concentration %, median app earnings, and gap opportunities.',
    inputSchema: {
      type: 'object',
      properties: {
        niche_slug: {
          type: 'string',
          description: 'Optional niche slug (drama, habit, sleep, period, budget, glp1, faith, ai-notes)',
        },
      },
    },
  },
  {
    name: 'get_app_xray',
    description:
      'Hydrate live App Store telemetry, revenue confidence bands, IAP pricing tiers, screenshots, and active Meta ads for an app ID.',
    inputSchema: {
      type: 'object',
      properties: {
        app_id: { type: 'string', description: 'App Store trackId (e.g. 1528595748 for Finch)' },
      },
      required: ['app_id'],
    },
  },
  {
    name: 'get_live_app_reviews',
    description:
      'Fetch up to 30 real recent Apple App Store customer reviews via RSS and extract user pain points & builder wedges.',
    inputSchema: {
      type: 'object',
      properties: {
        app_id: { type: 'string', description: 'App Store trackId (e.g. 1528595748)' },
      },
      required: ['app_id'],
    },
  },
  {
    name: 'get_live_top_charts',
    description: 'Fetch real-time US App Store Top Free or Top Paid chart leaders.',
    inputSchema: {
      type: 'object',
      properties: {
        feed: { type: 'string', enum: ['top-free', 'top-paid'] },
      },
    },
  },
  {
    name: 'compare_apps',
    description: 'Compare 2 to 4 apps head-to-head across revenue, RPD, ad longevity, and review friction.',
    inputSchema: {
      type: 'object',
      properties: {
        app_ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of App Store trackIds to compare',
        },
      },
      required: ['app_ids'],
    },
  },
];

app.get('/api/mcp', (_req, res) => {
  res.json({
    name: 'appledger-mcp',
    version: '2.0.0',
    protocol: 'Model Context Protocol (Streamable HTTP JSON-RPC 2.0)',
    endpoint: '/api/mcp',
    status: 'online',
    tools: MCP_TOOLS,
  });
});

app.post('/api/mcp', async (req, res) => {
  const { id, method, params } = req.body || {};

  if (method === 'initialize') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'appledger-mcp', version: '2.0.0' },
      },
    });
    return;
  }

  if (method === 'notifications/initialized') {
    res.status(204).end();
    return;
  }

  if (method === 'tools/list') {
    res.json({ jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } });
    return;
  }

  if (method === 'tools/call') {
    recordMcpCall();
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === 'search_apps') {
      const q = String(args.query || 'habit');
      const itunesData = await fetchJsonSafe<{ results?: Parameters<typeof mapItunesToAppRecord>[0][] }>(
        `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=software&country=us&limit=6`
      );
      const matches = (itunesData?.results || []).map(mapItunesToAppRecord);
      const list = matches.length > 0 ? matches : SEEDED_APPS.slice(0, 5);
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                list.map((m) => ({
                  id: m.id,
                  name: m.name,
                  developer: m.developer,
                  revenueBand: m.revenueRangeLabel,
                  downloadsBand: m.downloadsRangeLabel,
                  rating: m.rating,
                  activeMetaAds: m.adsCount,
                })),
                null,
                2
              ),
            },
          ],
        },
      });
      return;
    }

    if (toolName === 'analyze_niche') {
      const slug = String(args.niche_slug || '').toLowerCase();
      const target = slug
        ? NICHES.filter((n) => n.slug.includes(slug) || n.name.toLowerCase().includes(slug))
        : NICHES;
      res.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(target, null, 2) }] },
      });
      return;
    }

    if (toolName === 'get_app_xray') {
      const appId = String(args.app_id || '1528595748');
      const found = (await hydrateAppWithLiveStore(appId)) || SEEDED_APPS[5];
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  id: found.id,
                  realTrackId: found.realTrackId || found.id,
                  name: found.name,
                  developer: found.developer,
                  revenueRange: found.revenueRangeLabel,
                  revenueMidUsd: found.revenueMid,
                  downloadsMid: formatCountCompact(found.downloadsMid),
                  confidence: found.confidence,
                  iapTiers: found.iapTiers,
                  adsRunning: found.adsCount,
                  longestAdDays: found.longestAdDays,
                  screenshotsCount: found.screenshots.length,
                  latestVersion: found.versions[0],
                },
                null,
                2
              ),
            },
          ],
        },
      });
      return;
    }

    if (toolName === 'get_live_app_reviews') {
      const appId = String(args.app_id || '1528595748');
      const found = (await hydrateAppWithLiveStore(appId)) || SEEDED_APPS[5];
      const bundle = await fetchLiveAppReviews(found);
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  app: found.name,
                  synthesis: bundle.synthesis,
                  sampleReviews: bundle.reviews.slice(0, 8),
                },
                null,
                2
              ),
            },
          ],
        },
      });
      return;
    }

    if (toolName === 'get_live_top_charts') {
      const plat = args.platform === 'android' ? 'android' : 'ios';
      const feed: 'top-free' | 'top-grossing' | 'top-paid' =
        args.feed === 'top-paid'
          ? 'top-paid'
          : args.feed === 'top-grossing'
          ? 'top-grossing'
          : 'top-free';
      const charts =
        plat === 'android'
          ? await androidTopChartsLive(feed, 15)
          : await iosTopChartsLive(feed, 15);
      res.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(charts, null, 2) }] },
      });
      return;
    }

    if (toolName === 'compare_apps') {
      const ids: string[] = Array.isArray(args.app_ids)
        ? args.app_ids.map(String)
        : ['1528595748', '1590860666'];
      const list = (await Promise.all(ids.slice(0, 4).map(hydrateAppWithLiveStore))).filter(
        (a): a is AppRecord => Boolean(a)
      );
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                list.map((a) => ({
                  id: a.id,
                  name: a.name,
                  revenueBand: a.revenueRangeLabel,
                  downloadsMid: a.downloadsMid,
                  rpdUsd: Number((a.revenueMid / Math.max(1, a.downloadsMid)).toFixed(2)),
                  delta7dPct: a.delta7dPct,
                  adsCount: a.adsCount,
                })),
                null,
                2
              ),
            },
          ],
        },
      });
      return;
    }

    res.status(400).json({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Unknown tool: ${toolName}` },
    });
    return;
  }

  res.status(400).json({
    jsonrpc: '2.0',
    id,
    error: { code: -32600, message: `Unsupported JSON-RPC method: ${method}` },
  });
});

// Serve static SPA in production mode
const distDir = path.resolve(__dirname, '../dist');
app.use(express.static(distDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    next();
    return;
  }
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) next();
  });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`AppLedger (appledger.us) Intelligence & MCP v2.0 Server listening on http://127.0.0.1:${PORT}`);
  // Warm up real App Store icons & screenshots in the background!
  warmUpSeededIcons().catch(() => {});
});
