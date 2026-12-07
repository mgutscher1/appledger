import { serve as serveInngestCloudflare } from 'inngest/cloudflare';
import {
  FEATURED_VERIFIED_REPORT_IDS,
  formatCountCompact,
  formatMoneyCompact,
  LEGACY_APP_ID_REDIRECTS,
  mapItunesToAppRecord,
  MARKET_CATEGORIES,
  NICHES,
  SEEDED_APPS,
  TICKER_ITEMS,
} from '../server/data.ts';
import {
  androidTopChartsLive,
  dualMarketSuggestLive,
  hydrateAnyMarketApp,
  iosTopChartsLive,
  isAndroidPackageId,
  searchAllMarketsLive,
} from '../server/liveMarketScrapers.ts';
import { renderEdgeOgSvg, renderTeardownOgSvg } from '../server/satoriOg.ts';
import {
  bindWorkflowKv,
  inngest,
  inngestFunctions,
  loadWorkflowLedger,
  triggerDurableWorkflow,
} from '../server/inngestWorkflows.ts';
import {
  analyzeAppOpportunity,
  getGdeltNewsPulse,
  getHackerNewsPulse,
  getLiveFxRates,
  getWikimediaBrandInterest,
} from '../server/marketSignalsService.ts';
import {
  buildLiveStripePaymentLinkUrl,
  resolveLivePriceId,
  STRIPE_LIVE_PORTAL_URL,
  STRIPE_LIVE_PRICES,
  verifyStripeWebhookSignature,
} from '../server/stripeCatalog.ts';
import type {
  AppRecord,
  BillingInterval,
  InvoiceItem,
  LiveChartAppItem,
  PlanTier,
  SubscriptionAccount,
  UsageMeters,
} from '../src/types/appmonkey.ts';

function cloneSeededApps(): AppRecord[] {
  return JSON.parse(JSON.stringify(SEEDED_APPS)) as AppRecord[];
}

const PLAN_CATALOG: Record<
  PlanTier,
  {
    name: string;
    monthlyUsd: number;
    annualMonthlyUsd: number;
    annualTotalUsd: number;
    seats: number;
    dossiersDailyLimit: number | null;
    watchlistLimit: number | null;
    mcpCallsMonthlyLimit: number;
  }
> = {
  free: {
    name: 'Reader Edition',
    monthlyUsd: 0,
    annualMonthlyUsd: 0,
    annualTotalUsd: 0,
    seats: 1,
    dossiersDailyLimit: 5,
    watchlistLimit: 5,
    mcpCallsMonthlyLimit: 25,
  },
  pro: {
    name: 'Desk Pro',
    monthlyUsd: 39,
    annualMonthlyUsd: 29,
    annualTotalUsd: 348,
    seats: 1,
    dossiersDailyLimit: null,
    watchlistLimit: 50,
    mcpCallsMonthlyLimit: 2500,
  },
  team: {
    name: 'Research Team',
    monthlyUsd: 119,
    annualMonthlyUsd: 89,
    annualTotalUsd: 1068,
    seats: 5,
    dossiersDailyLimit: null,
    watchlistLimit: null,
    mcpCallsMonthlyLimit: 25000,
  },
};

const PROMO_CODES: Record<string, { pctOff: number; label: string }> = {
  LAUNCH20: { pctOff: 20, label: '20% Launch Discount' },
  FOUNDER50: { pctOff: 50, label: '50% Indie Founder Grant' },
};

function generateMcpKey(): string {
  const bytes = new Uint8Array(14);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `al_live_${hex}`;
}

function buildLimitsForTier(tier: PlanTier, prev?: UsageMeters): UsageMeters {
  const cfg = PLAN_CATALOG[tier];
  return {
    dossiersUsedToday: prev?.dossiersUsedToday ?? 1,
    dossiersDailyLimit: cfg.dossiersDailyLimit,
    watchlistLimit: cfg.watchlistLimit,
    mcpCallsUsedMonth: prev?.mcpCallsUsedMonth ?? 2,
    mcpCallsMonthlyLimit: cfg.mcpCallsMonthlyLimit,
    exportsUsedMonth: prev?.exportsUsedMonth ?? 0,
  };
}

function defaultAccount(): SubscriptionAccount {
  return {
    email: 'reader@appledger.us',
    name: 'Desk Reader',
    tier: 'free',
    interval: 'monthly',
    status: 'free',
    trialEndsAt: null,
    currentPeriodEnd: null,
    cardBrand: 'Stripe',
    cardLast4: 'LIVE',
    mcpApiKey: generateMcpKey(),
    seats: 1,
    usage: buildLimitsForTier('free'),
    invoices: [],
    stripeConfigured: true,
    stripeLiveMode: true,
    stripePortalUrl: STRIPE_LIVE_PORTAL_URL,
    stripeCustomerId: null,
    stripeSubscriptionId: null,
  };
}

function getSessionId(request: Request): { sid: string; isNew: boolean } {
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)al_sid=([a-zA-Z0-9_-]{12,64})/);
  if (match?.[1]) {
    return { sid: match[1], isNew: false };
  }
  return { sid: crypto.randomUUID().replace(/-/g, ''), isNew: true };
}

async function loadAccount(env: Env, sid: string): Promise<SubscriptionAccount> {
  try {
    const raw = await env.APPLEDGER_KV.get(`sub:${sid}`);
    if (raw) {
      const parsed = JSON.parse(raw) as SubscriptionAccount;
      parsed.stripeConfigured = true;
      parsed.stripeLiveMode = true;
      parsed.stripePortalUrl = STRIPE_LIVE_PORTAL_URL;
      return parsed;
    }
  } catch {
    // fallback to default
  }
  const fresh = defaultAccount();
  await env.APPLEDGER_KV.put(`sub:${sid}`, JSON.stringify(fresh), {
    expirationTtl: 60 * 60 * 24 * 90,
  });
  return fresh;
}

async function saveAccount(env: Env, sid: string, account: SubscriptionAccount): Promise<void> {
  await env.APPLEDGER_KV.put(`sub:${sid}`, JSON.stringify(account), {
    expirationTtl: 60 * 60 * 24 * 90,
  });
}

const MCP_TOOLS = [
  {
    name: 'search_apps',
    description:
      'Search live Apple iOS App Store (via app-store-scraper) + live Google Play Android Store + AppLedger index with modeled monthly revenue estimates and download bands.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'App name, keyword, App Store ID, or Android package ID' },
        platform: { type: 'string', enum: ['all', 'ios', 'android'], description: 'Market filter (default: all)' },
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
      properties: { niche_slug: { type: 'string' } },
    },
  },
  {
    name: 'get_app_xray',
    description:
      'Hydrate live iOS App Store or Android Google Play telemetry, modeled revenue confidence bands, rating histograms, screenshots, and similar competitors.',
    inputSchema: {
      type: 'object',
      properties: {
        app_id: { type: 'string', description: 'iOS numeric Track ID (e.g. 6756558351) or Android package ID (e.g. com.finch.finch)' },
        platform: { type: 'string', enum: ['ios', 'android'] },
      },
      required: ['app_id'],
    },
  },
  {
    name: 'get_live_app_reviews',
    description:
      'Fetch real recent iOS App Store (Apple RSS) or Android Google Play customer reviews and extract user pain points & builder wedges.',
    inputSchema: {
      type: 'object',
      properties: {
        app_id: { type: 'string' },
        platform: { type: 'string', enum: ['ios', 'android'] },
      },
      required: ['app_id'],
    },
  },
  {
    name: 'get_live_top_charts',
    description: 'Fetch real-time US iOS App Store or Android Google Play Top Free, Top Grossing, or Top Paid chart leaders.',
    inputSchema: {
      type: 'object',
      properties: {
        platform: { type: 'string', enum: ['ios', 'android'] },
        feed: { type: 'string', enum: ['top-free', 'top-grossing', 'top-paid'] },
      },
    },
  },
  {
    name: 'compare_apps',
    description: 'Compare 2 to 4 iOS and/or Android apps head-to-head across modeled revenue estimates, RPD, ad longevity, and live review friction.',
    inputSchema: {
      type: 'object',
      properties: { app_ids: { type: 'array', items: { type: 'string' } } },
      required: ['app_ids'],
    },
  },
];

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type FunnelEventType = 'report_visit' | 'comparison_start' | 'trial_signup';

interface FunnelLedger {
  totals: Record<FunnelEventType, number>;
  bySource: Record<string, Record<FunnelEventType, number>>;
  byReport: Record<string, { name: string; visits: number }>;
  recentEvents: Array<{
    ts: string;
    eventType: FunnelEventType;
    source: string;
    detail: string;
  }>;
}

const FUNNEL_KV_KEY = 'analytics:funnel:v1';

async function loadFunnelLedger(env: Env): Promise<FunnelLedger> {
  try {
    const raw = await env.APPLEDGER_KV.get(FUNNEL_KV_KEY);
    if (raw) return JSON.parse(raw) as FunnelLedger;
  } catch {
    // ignore
  }
  return {
    totals: { report_visit: 0, comparison_start: 0, trial_signup: 0 },
    bySource: {},
    byReport: {},
    recentEvents: [],
  };
}

function buildHeadBlock(opts: {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType?: string;
  ogImage?: string;
  robots?: string;
  jsonLd?: Record<string, unknown>;
}): string {
  const img = opts.ogImage || 'https://appledger.us/logo.svg';
  const isLargeCard = img.includes('/api/v1/og/');
  const robots = opts.robots || 'index, follow';
  const ldTag = opts.jsonLd
    ? `\n    <script type="application/ld+json">${JSON.stringify(opts.jsonLd).replace(/</g, '\\u003c')}</script>`
    : '';
  return [
    `<!--SEO_HEAD_START-->`,
    `    <title>${escapeHtml(opts.title)}</title>`,
    `    <meta name="description" content="${escapeHtml(opts.description)}" />`,
    `    <link rel="canonical" href="${escapeHtml(opts.canonicalUrl)}" />`,
    `    <meta name="robots" content="${escapeHtml(robots)}" />`,
    `    <meta property="og:site_name" content="AppLedger" />`,
    `    <meta property="og:type" content="${escapeHtml(opts.ogType || 'website')}" />`,
    `    <meta property="og:title" content="${escapeHtml(opts.title)}" />`,
    `    <meta property="og:description" content="${escapeHtml(opts.description)}" />`,
    `    <meta property="og:url" content="${escapeHtml(opts.canonicalUrl)}" />`,
    `    <meta property="og:image" content="${escapeHtml(img)}" />`,
    ...(isLargeCard
      ? [
          `    <meta property="og:image:width" content="1200" />`,
          `    <meta property="og:image:height" content="630" />`,
        ]
      : []),
    `    <meta name="twitter:card" content="${isLargeCard ? 'summary_large_image' : 'summary'}" />`,
    `    <meta name="twitter:title" content="${escapeHtml(opts.title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtml(opts.description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtml(img)}" />${ldTag}`,
    `    <!--SEO_HEAD_END-->`,
  ].join('\n');
}

function renderFiveVerifiedLinksHtml(catalog: AppRecord[]): string {
  const items = FEATURED_VERIFIED_REPORT_IDS.map((id) => catalog.find((a) => a.id === id))
    .filter((a): a is AppRecord => Boolean(a))
    .map(
      (a) =>
        `<li><a href="https://appledger.us/apps/${a.platform}/${a.id}">${escapeHtml(a.name)}: Revenue Estimates, Downloads &amp; App Store Reviews</a> (Official iOS ID ${escapeHtml(a.id)} · ${a.rating.toFixed(2)}★ across ${a.ratingCount.toLocaleString()} ratings · Modeled revenue estimate: ${escapeHtml(a.revenueRangeLabel)}, not actual publisher earnings)</li>`
    )
    .join('');
  return `<ul>${items}</ul>`;
}

async function renderEdgeSeoHtml(
  request: Request,
  env: Env
): Promise<Response | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const url = new URL(request.url);
  const { pathname } = url;

  // 1. robots.txt
  if (pathname === '/robots.txt') {
    const txt = [
      'User-agent: *',
      'Allow: /',
      'Allow: /api/v1/og/',
      'Disallow: /api/',
      '',
      'Sitemap: https://appledger.us/sitemap.xml',
      '',
    ].join('\n');
    return new Response(txt, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  // 2. sitemap.xml
  if (pathname === '/sitemap.xml') {
    const catalog = cloneSeededApps();
    const today = '2026-12-07';
    const featuredSet = new Set(FEATURED_VERIFIED_REPORT_IDS);
    const urls: Array<{ loc: string; priority: string }> = [
      { loc: 'https://appledger.us/', priority: '1.0' },
      { loc: 'https://appledger.us/opportunities', priority: '0.95' },
      { loc: 'https://appledger.us/teardowns/scroll-the-bible-reviews', priority: '0.95' },
      ...FEATURED_VERIFIED_REPORT_IDS.map((id) => ({
        loc: `https://appledger.us/apps/ios/${id}`,
        priority: '0.95',
      })),
      ...catalog
        .filter((a) => !featuredSet.has(a.id))
        .map((a) => ({
          loc: `https://appledger.us/apps/${a.platform}/${a.id}`,
          priority: '0.80',
        })),
      { loc: 'https://appledger.us/compare', priority: '0.75' },
      { loc: 'https://appledger.us/charts', priority: '0.75' },
      { loc: 'https://appledger.us/board', priority: '0.75' },
    ];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) =>
          `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`
      ),
      '</urlset>',
    ].join('\n');
    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  // 3. HTTP 301 Redirects for legacy synthetic App Store IDs (e.g. /apps/ios/6499018231 -> /apps/ios/6756558351)
  const reportMatch = pathname.match(/^\/apps\/(ios|android)\/([^/]+)\/?$/);
  if (reportMatch) {
    const platform = reportMatch[1];
    const requestedId = decodeURIComponent(reportMatch[2]);
    const canonicalTarget = LEGACY_APP_ID_REDIRECTS[requestedId];
    if (canonicalTarget) {
      return Response.redirect(
        `https://appledger.us/apps/${platform}/${canonicalTarget}${url.search}`,
        301
      );
    }
  }

  if (pathname === '/teardowns') {
    return Response.redirect(
      `https://appledger.us/teardowns/scroll-the-bible-reviews${url.search}`,
      301
    );
  }

  // Fetch built index.html template from Workers Static Assets binding
  if (!env.ASSETS) return null;
  const assetRes = await env.ASSETS.fetch(new URL('/index.html', request.url));
  if (!assetRes.ok) return assetRes;
  const baseHtml = await assetRes.text();
  const catalog = cloneSeededApps();

  let headHtml = '';
  let summaryHtml = '';
  let statusCode = 200;

  if (reportMatch) {
    const platform = reportMatch[1] as 'ios' | 'android';
    const appId = decodeURIComponent(reportMatch[2]);
    const hydratedBundle = await hydrateAnyMarketApp(platform, appId, env.APPLEDGER_KV);
    const app = hydratedBundle?.app || null;

    if (!app || !hydratedBundle) {
      statusCode = 404;
      headHtml = buildHeadBlock({
        title: `App Report Not Found (${appId}) | AppLedger`,
        description: `No verified ${platform === 'android' ? 'Google Play' : 'App Store'} listing matched ID ${appId} on AppLedger.`,
        canonicalUrl: `https://appledger.us/apps/${platform}/${encodeURIComponent(appId)}`,
        robots: 'noindex, follow',
      });
      summaryHtml = `<main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:sans-serif"><h1>App Report Not Found</h1><p>We could not verify ${platform === 'android' ? 'Google Play package' : 'App Store'} ID <code>${escapeHtml(appId)}</code>. Browse our five verified flagship reports below:</p>${renderFiveVerifiedLinksHtml(catalog)}</main>`;
    } else {
      const syn = hydratedBundle.synthesis;
      const storeLabel = app.platform === 'android' ? 'Google Play' : 'App Store';
      const reportUrl = `https://appledger.us/apps/${app.platform}/${app.id}`;
      const pageTitle = `${app.name}: Revenue Estimates, Downloads & ${storeLabel} Reviews | AppLedger`;
      const pageDesc = `${app.name} by ${app.developer} (official ${storeLabel} ID ${app.id}): modeled monthly revenue estimates (${app.revenueRangeLabel}, independent estimate — not actual publisher earnings), ${app.downloadsRangeLabel}/mo estimated downloads, and ${app.rating.toFixed(2)}★ (${app.ratingCount.toLocaleString()} ratings) live ${storeLabel} review analysis.`;

      headHtml = buildHeadBlock({
        title: pageTitle,
        description: pageDesc,
        canonicalUrl: reportUrl,
        ogType: 'article',
        ogImage: `https://appledger.us/api/v1/og/${app.platform}/${encodeURIComponent(app.id)}`,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: `${app.name}: Revenue Estimates, Downloads & ${storeLabel} Reviews`,
          description: pageDesc,
          mainEntityOfPage: reportUrl,
          author: { '@type': 'Organization', name: 'AppLedger', url: 'https://appledger.us' },
          about: {
            '@type': 'SoftwareApplication',
            name: app.name,
            operatingSystem: app.platform === 'ios' ? 'iOS' : 'Android',
            applicationCategory: app.category,
            identifier: app.id,
            url:
              app.storeUrl ||
              (app.platform === 'android'
                ? `https://play.google.com/store/apps/details?id=${app.id}`
                : `https://apps.apple.com/us/app/id${app.id}`),
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: app.rating,
              ratingCount: app.ratingCount,
            },
          },
        },
      });

      const sampleReviewsHtml = hydratedBundle.reviews
        .slice(0, 3)
        .map(
          (r) =>
            `<li><strong>${r.rating}★ — ${escapeHtml(r.title)}</strong> (${escapeHtml(r.date)}): “${escapeHtml(r.body.slice(0, 240))}”</li>`
        )
        .join('');

      const wedgesHtml = syn.builderWedges
        .map((w) => `<li>${escapeHtml(w)}</li>`)
        .join('');

      const teardownLinkHtml =
        app.id === '6756558351'
          ? `<p><strong>Featured Teardown:</strong> <a href="https://appledger.us/teardowns/scroll-the-bible-reviews">What Scroll The Bible’s App Store reviews teach you about building a Bible app (3 verified findings)</a></p>`
          : '';

      const officialStoreHref =
        app.storeUrl ||
        (app.platform === 'android'
          ? `https://play.google.com/store/apps/details?id=${app.id}`
          : `https://apps.apple.com/us/app/id${app.id}`);

      summaryHtml = `<article style="max-width:920px;margin:0 auto;padding:32px 20px;line-height:1.6">
        <header>
          <p><a href="https://appledger.us/">AppLedger</a> · Verified ${storeLabel} Report · Official ID <code>${escapeHtml(app.id)}</code></p>
          <h1>${escapeHtml(app.name)}: Revenue Estimates, Downloads &amp; ${storeLabel} Reviews</h1>
          <p><strong>Publisher:</strong> ${escapeHtml(app.developer)} (<code>${escapeHtml(app.bundleId)}</code>) · <strong>Category:</strong> ${escapeHtml(app.category)} · <strong>Released:</strong> ${escapeHtml(app.releaseDate)} · <strong>Official Store Listing:</strong> <a href="${escapeHtml(officialStoreHref)}">${escapeHtml(officialStoreHref)}</a></p>
        </header>
        ${teardownLinkHtml}
        <section>
          <h2>Summary of Modeled Estimates &amp; Verified Store Signals</h2>
          <p><em>Methodology disclosure:</em> Revenue and download ranges on AppLedger are <strong>independent modeled estimates</strong> derived from public ${storeLabel} signals, storefront release age, and category LTV benchmarks — <strong>not actual publisher earnings</strong>. Store ratings, versions, and customer reviews are pulled directly from the official ${storeLabel} listing (<code>${escapeHtml(app.id)}</code>).</p>
          <ul>
            <li><strong>Modeled Monthly Gross Revenue (Estimate):</strong> ${escapeHtml(app.revenueRangeLabel)} (Midpoint estimate: ${formatMoneyCompact(app.revenueMid)}/mo — not actual publisher earnings)</li>
            <li><strong>Modeled Monthly Downloads (Estimate):</strong> ${escapeHtml(app.downloadsRangeLabel)}/mo (Midpoint estimate: ${formatCountCompact(app.downloadsMid)}/mo)</li>
            ${app.exactInstalls ? `<li><strong>Verified Google Play Lifetime Installs:</strong> ${app.exactInstalls.toLocaleString()} (${escapeHtml(app.installsLabel || '')})</li>` : ''}
            <li><strong>Verified ${storeLabel} Rating:</strong> ${app.rating.toFixed(2)}★ across ${app.ratingCount.toLocaleString()} ratings</li>
            <li><strong>Recent Customer Review Sample (${syn.totalSampled} reviews):</strong> ${syn.averageSampled}★ average · ${syn.painPointRatePct}% user friction rate (1★–3★)</li>
          </ul>
        </section>
        <section>
          <h2>Actionable Product &amp; Monetization Takeaways</h2>
          <ul>${wedgesHtml}</ul>
          <h3>Recent ${storeLabel} Customer Reviews</h3>
          <ul>${sampleReviewsHtml}</ul>
        </section>
        <nav aria-label="Verified flagship reports">
          <h2>Five Verified AppLedger Reports</h2>
          ${renderFiveVerifiedLinksHtml(catalog)}
        </nav>
      </article>`;
    }
  } else if (pathname === '/teardowns/scroll-the-bible-reviews') {
    const title =
      'What Scroll The Bible’s App Store Reviews Teach You About Building a Bible App | AppLedger';
    const desc =
      'Three verified findings from 88 live Apple App Store customer reviews of Scroll The Bible (official iOS ID 6756558351, 4.83★, 23,098 ratings), plus modeled revenue estimates.';
    const canonicalUrl = 'https://appledger.us/teardowns/scroll-the-bible-reviews';

    headHtml = buildHeadBlock({
      title,
      description: desc,
      canonicalUrl,
      ogType: 'article',
      ogImage: 'https://appledger.us/api/v1/og/teardown/scroll-the-bible-reviews',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: 'What Scroll The Bible’s App Store reviews teach you about building a Bible app',
        description: desc,
        datePublished: '2026-12-07',
        dateModified: '2026-12-07',
        mainEntityOfPage: canonicalUrl,
        author: { '@type': 'Organization', name: 'AppLedger', url: 'https://appledger.us' },
      },
    });

    summaryHtml = `<article style="max-width:920px;margin:0 auto;padding:32px 20px;line-height:1.6">
      <p><a href="https://appledger.us/">AppLedger</a> · Verified Review Teardown · Official App Store ID <a href="https://appledger.us/apps/ios/6756558351">6756558351</a></p>
      <h1>What Scroll The Bible’s App Store reviews teach you about building a Bible app</h1>
      <p>We audited 88 recent Apple App Store customer reviews (US, UK, CA, AU) for <a href="https://appledger.us/apps/ios/6756558351">Scroll The Bible (official iOS ID 6756558351)</a> by Gabriel Jacobson (<code>com.gabrieljacobson.biblescroll</code>), which earned 23,098 US ratings at 4.83★ since launching December 17, 2025. AppLedger models its monthly run rate at <strong>Est. $95K – $440K/mo</strong> on <strong>Est. 42K – 185K/mo downloads</strong> (modeled third-party estimates, not actual publisher earnings).</p>
      <ol>
        <li><strong>Single-verse vertical isolation eliminates the “chapter-wall lullaby”:</strong> 21 of 88 sampled reviews (24%) explicitly cite replacing TikTok or Instagram, noting that isolating one verse per swipe prevents skimming and drives multi-chapter sessions.</li>
        <li><strong>Never paywall raw Scripture — monetize AI Deep Study &amp; language layers:</strong> 13 of 18 non-positive (1★–3★) reviews (72%) cite paywall or billing friction when Scripture scrolling feels gated, while 5★ readers defend ~$30–$40/yr plans for Greek/Hebrew word roots, historical context, and Lock Screen widgets.</li>
        <li><strong>Trial-reminder honesty &amp; translation QA are wide-open challenger wedges:</strong> 7 of 11 1★ reviews cite missed Day-3 trial reminders or trouble canceling outside Apple ID Subscriptions, while 3★–4★ daily readers request ESV/LSB translations, complete CSB verses (e.g. Romans 2:3), and preserved scroll position in Deep Study links.</li>
      </ol>
      <p><a href="https://appledger.us/apps/ios/6756558351">Inspect the full Scroll The Bible Verified Report (id6756558351) →</a></p>
      <nav aria-label="Verified flagship reports">
        <h2>Five Verified AppLedger Reports</h2>
        ${renderFiveVerifiedLinksHtml(catalog)}
      </nav>
    </article>`;
  } else {
    const title =
      pathname === '/opportunities'
        ? 'AI App Opportunity Finder, ASO Keyword Scorer & Market Signals | AppLedger'
        : pathname === '/compare'
        ? 'Compare App Store Revenue Estimates, Downloads & Review Friction | AppLedger'
        : pathname === '/charts'
        ? 'Live US iOS App Store Top Charts & Revenue Estimates | AppLedger'
        : pathname === '/board'
        ? 'Contestable App Store Niches & Leader Concentration Matrix | AppLedger'
        : pathname === '/analytics'
        ? 'Launch Funnel Telemetry & Search Console Readiness | AppLedger'
        : 'AppLedger — Mobile App Revenue Estimates, Downloads & App Store Reviews';
    const desc =
      'Independent mobile app revenue and download estimates (modeled confidence bands, not actual publisher earnings), verified iOS App Store customer review teardowns, and Meta ad longevity archives.';
    const canonicalUrl =
      pathname === '/' ? 'https://appledger.us/' : `https://appledger.us${pathname}`;

    headHtml = buildHeadBlock({
      title,
      description: desc,
      canonicalUrl,
      jsonLd:
        pathname === '/'
          ? {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'AppLedger',
              url: 'https://appledger.us/',
              description: desc,
            }
          : undefined,
    });

    summaryHtml = `<main style="max-width:920px;margin:0 auto;padding:32px 20px;line-height:1.6">
      <h1>AppLedger — Mobile App Revenue Estimates, Downloads &amp; Verified App Store Reviews</h1>
      <p>AppLedger publishes independent modeled revenue and download confidence bands (clearly labeled as estimates, not actual publisher earnings), live Apple RSS customer review friction synthesis, and Meta ad longevity teardowns for iOS builders and researchers.</p>
      <section>
        <h2>Featured Launch Teardown</h2>
        <p><a href="https://appledger.us/teardowns/scroll-the-bible-reviews">What Scroll The Bible’s App Store reviews teach you about building a Bible app</a> — 3 verified findings from 88 recent reviews of official iOS App Store ID 6756558351.</p>
      </section>
      <section>
        <h2>Five Verified Flagship App Store Reports</h2>
        ${renderFiveVerifiedLinksHtml(catalog)}
      </section>
    </main>`;
  }

  const finalHtml = baseHtml
    .replace(/<!--SEO_HEAD_START-->[\s\S]*?<!--SEO_HEAD_END-->/, headHtml)
    .replace('<!--SSR_SUMMARY-->', summaryHtml);

  return new Response(finalHtml, {
    status: statusCode,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=120',
    },
  });
}

function jsonResponse(
  body: unknown,
  status = 200,
  sidCookie?: string
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  if (sidCookie) {
    headers.set(
      'Set-Cookie',
      `al_sid=${sidCookie}; Path=/; Max-Age=7776000; SameSite=Lax; Secure; HttpOnly`
    );
  }
  return new Response(JSON.stringify(body), { status, headers });
}

const inngestCloudflareHandler = serveInngestCloudflare({
  client: inngest,
  functions: inngestFunctions,
});

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Inngest-Signature, X-Inngest-SDK',
        },
      });
    }

    // Official Inngest Durable Execution SDK Endpoint (inngest/cloudflare)
    if (pathname === '/api/inngest') {
      bindWorkflowKv(env.APPLEDGER_KV);
      const headersWithHost = new Headers(request.headers);
      if (!headersWithHost.get('host')) {
        headersWithHost.set('host', url.host || 'appledger.us');
      }
      const normalizedReq = new Request(request, { headers: headersWithHost });
      const invokeInngest = inngestCloudflareHandler as unknown as (ctx: {
        request: Request;
        env: Record<string, string | undefined>;
      }) => Promise<Response>;
      return invokeInngest({
        request: normalizedReq,
        env: {
          INNGEST_EVENT_KEY: env.INNGEST_EVENT_KEY,
          INNGEST_SIGNING_KEY: env.INNGEST_SIGNING_KEY,
        },
      });
    }

    if (!pathname.startsWith('/api/')) {
      const seoRes = await renderEdgeSeoHtml(request, env);
      if (seoRes) return seoRes;
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response('Not Found', { status: 404 });
    }

    const { sid, isNew } = getSessionId(request);
    const cookieToSet = isNew ? sid : undefined;

    console.log(
      JSON.stringify({
        message: 'api_request',
        method: request.method,
        path: pathname,
      })
    );

    try {
      // 1. Bootstrap
      if (pathname === '/api/v1/public/bootstrap' && request.method === 'GET') {
        const catalog = cloneSeededApps();
        const account = await loadAccount(env, sid);
        return jsonResponse(
          {
            apps: catalog,
            categories: MARKET_CATEGORIES,
            niches: NICHES,
            ticker: TICKER_ITEMS,
            subscription: account,
          },
          200,
          cookieToSet
        );
      }

      // 2. Live US Top Charts (iOS App Store via app-store-scraper + Android Google Play)
      if (pathname === '/api/v1/charts/live' && request.method === 'GET') {
        const platform = url.searchParams.get('platform') === 'android' ? 'android' : 'ios';
        const rawFeed = url.searchParams.get('feed');
        const feed: 'top-free' | 'top-grossing' | 'top-paid' =
          rawFeed === 'top-paid'
            ? 'top-paid'
            : rawFeed === 'top-grossing'
            ? 'top-grossing'
            : 'top-free';
        const items: LiveChartAppItem[] =
          platform === 'android'
            ? await androidTopChartsLive(feed, 24, env.APPLEDGER_KV)
            : await iosTopChartsLive(feed, 24, env.APPLEDGER_KV);
        return jsonResponse({ platform, feed, items }, 200, cookieToSet);
      }

      // 3. Live Dual-Market App Search (iOS via app-store-scraper + Android via Google Play)
      if (pathname === '/api/v1/apps/search' && request.method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim();
        const rawPlat = url.searchParams.get('platform');
        const platform: 'all' | 'ios' | 'android' =
          rawPlat === 'ios' ? 'ios' : rawPlat === 'android' ? 'android' : 'all';
        const payload = await searchAllMarketsLive(q, platform, env.APPLEDGER_KV);
        return jsonResponse(payload, 200, cookieToSet);
      }

      // 3b. Live Dual-Market Store Autocomplete Suggestions (app-store-scraper + google-play-scraper)
      if (pathname === '/api/v1/apps/suggest' && request.method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim();
        const rawPlat = url.searchParams.get('platform');
        const platform: 'all' | 'ios' | 'android' =
          rawPlat === 'ios' ? 'ios' : rawPlat === 'android' ? 'android' : 'all';
        const suggestions = await dualMarketSuggestLive(q, platform);
        return jsonResponse({ suggestions }, 200, cookieToSet);
      }

      // 3d. Satori OpenGraph / Social Card Endpoints (/api/v1/og/:platform/:id & /api/v1/og/cache)
      if (pathname === '/api/v1/og/cache' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          key?: string;
          svg?: string;
        };
        if (
          body.key &&
          typeof body.svg === 'string' &&
          body.svg.includes('<svg') &&
          body.svg.length < 400_000
        ) {
          await env.APPLEDGER_KV.put(`satori:og:v1:${body.key}`, body.svg, {
            expirationTtl: 60 * 60 * 24 * 7,
          });
          return jsonResponse({ ok: true, cachedKey: body.key }, 200, cookieToSet);
        }
        return jsonResponse({ ok: false, error: 'Invalid SVG payload' }, 400, cookieToSet);
      }

      if (pathname.startsWith('/api/v1/og/teardown/') && request.method === 'GET') {
        const cached = await env.APPLEDGER_KV.get('satori:og:v1:teardown:scroll-the-bible-reviews');
        const svg = cached || renderTeardownOgSvg();
        return new Response(svg, {
          status: 200,
          headers: {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      const ogMatch = pathname.match(/^\/api\/v1\/og\/(ios|android)\/([^/]+)\/?$/);
      if (ogMatch && request.method === 'GET') {
        const plat = ogMatch[1] as 'ios' | 'android';
        const rawId = decodeURIComponent(ogMatch[2]);
        const targetId = LEGACY_APP_ID_REDIRECTS[rawId] || rawId;
        const cached = await env.APPLEDGER_KV.get(`satori:og:v1:${plat}:${targetId}`);
        if (cached) {
          return new Response(cached, {
            status: 200,
            headers: {
              'Content-Type': 'image/svg+xml; charset=utf-8',
              'Cache-Control': 'public, max-age=3600',
              'Access-Control-Allow-Origin': '*',
              'X-OG-Renderer': 'vercel-satori-kv',
            },
          });
        }
        const bundle = await hydrateAnyMarketApp(plat, targetId, env.APPLEDGER_KV);
        const app = bundle?.app || cloneSeededApps()[0];
        return new Response(renderEdgeOgSvg(app), {
          status: 200,
          headers: {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=1800',
            'Access-Control-Allow-Origin': '*',
            'X-OG-Renderer': 'satori-compatible-edge-svg',
          },
        });
      }

      // 3e. Inngest Workflow Status & Interactive Durable Trigger
      if (pathname === '/api/v1/workflows/status' && request.method === 'GET') {
        const ledger = await loadWorkflowLedger(env.APPLEDGER_KV);
        return jsonResponse(
          {
            engine: 'inngest-js',
            serveEndpoint: '/api/inngest',
            cloudConnected: Boolean(env.INNGEST_EVENT_KEY),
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
          },
          200,
          cookieToSet
        );
      }

      if (pathname === '/api/v1/workflows/trigger' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          kind?: 'sync-charts' | 'hydrate-app';
          platform?: 'ios' | 'android';
          appId?: string;
        };
        const result =
          body.kind === 'hydrate-app' && body.appId
            ? await triggerDurableWorkflow(
                {
                  kind: 'hydrate-app',
                  platform: body.platform === 'android' ? 'android' : 'ios',
                  appId: String(body.appId),
                },
                env.APPLEDGER_KV,
                env.INNGEST_EVENT_KEY
              )
            : await triggerDurableWorkflow(
                { kind: 'sync-charts' },
                env.APPLEDGER_KV,
                env.INNGEST_EVENT_KEY
              );
        return jsonResponse({ ok: true, ...result }, 200, cookieToSet);
      }

      // 3f. AI App Opportunity Finder, ASO Scorer, Frankfurter FX & Public Market Signals
      if (pathname === '/api/v1/opportunities/analyze' && request.method === 'GET') {
        const q = (url.searchParams.get('q') || 'AI Travel Planner').trim();
        const report = await analyzeAppOpportunity(q, env.APPLEDGER_KV);
        return jsonResponse(report, 200, cookieToSet);
      }

      if (pathname === '/api/v1/signals/fx' && request.method === 'GET') {
        const fx = await getLiveFxRates(env.APPLEDGER_KV);
        return jsonResponse(fx, 200, cookieToSet);
      }

      if (pathname === '/api/v1/signals/app' && request.method === 'GET') {
        const name = (url.searchParams.get('name') || '').trim();
        const [fx, wikimedia, hackerNews, news] = await Promise.all([
          getLiveFxRates(env.APPLEDGER_KV),
          getWikimediaBrandInterest(name, env.APPLEDGER_KV),
          getHackerNewsPulse(name, env.APPLEDGER_KV),
          getGdeltNewsPulse(name, env.APPLEDGER_KV),
        ]);
        return jsonResponse({ fx, wikimedia, hackerNews, news }, 200, cookieToSet);
      }

      // 3c. Client-side iTunes Browser Cache Writeback (when browser hydrates via ACAO: *)
      if (pathname === '/api/v1/apps/cache-itunes' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { items?: Array<Record<string, unknown>> };
        const items = Array.isArray(body.items) ? body.items.slice(0, 16) : [];
        const mapped: AppRecord[] = [];
        for (const raw of items) {
          if (raw && typeof raw.trackId === 'number' && typeof raw.trackName === 'string') {
            ctx.waitUntil(
              env.APPLEDGER_KV.put(`itunes:${raw.trackId}`, JSON.stringify(raw), {
                expirationTtl: 86400,
              })
            );
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            mapped.push(mapItunesToAppRecord(raw as any));
          }
        }
        return jsonResponse({ ok: true, results: mapped }, 200, cookieToSet);
      }

      // 4. Head-to-Head Compare (Supports ANY mix of iOS Track IDs & Android Package IDs!)
      if (pathname === '/api/v1/apps/compare' && request.method === 'GET') {
        const rawIds = (url.searchParams.get('ids') || '6756558351,1528595748,6478942469')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => LEGACY_APP_ID_REDIRECTS[s] || s)
          .slice(0, 4);

        const bundles = (
          await Promise.all(
            rawIds.map((id) =>
              hydrateAnyMarketApp(isAndroidPackageId(id) ? 'android' : 'ios', id, env.APPLEDGER_KV)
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
          const byGrowth = [...withReviews].sort(
            (a, b) => b.app.delta7dPct - a.app.delta7dPct
          );
          const highestFriction = [...withReviews].sort(
            (a, b) => b.reviewSynthesis.painPointRatePct - a.reviewSynthesis.painPointRatePct
          )[0];

          verdict = `${byRev[0].app.name} (${byRev[0].app.platform.toUpperCase()}) leads modeled gross monetization (${byRev[0].app.revenueRangeLabel}), while ${byGrowth[0].app.name} has the strongest 7-day momentum (${byGrowth[0].app.delta7dPct >= 0 ? '+' : ''}${byGrowth[0].app.delta7dPct}%). ${highestFriction.app.name} shows a ${highestFriction.reviewSynthesis.painPointRatePct}% user friction rate in recent reviews — opening a wedge around ${highestFriction.reviewSynthesis.topThemes.find((t) => t.kind === 'friction')?.tag.toLowerCase() || 'lighter annual pricing'}.`;
        }
        return jsonResponse({ compared: withReviews, verdict }, 200, cookieToSet);
      }

      // 5. Individual App Dossier (/api/v1/apps/:platform/:id — both iOS and Android!)
      const dossierMatch = pathname.match(/^\/api\/v1\/apps\/(ios|android)\/([^/]+)$/);
      if (dossierMatch && request.method === 'GET') {
        const platform = dossierMatch[1] as 'ios' | 'android';
        const appId = decodeURIComponent(dossierMatch[2]);
        const [bundle, account] = await Promise.all([
          hydrateAnyMarketApp(platform, appId, env.APPLEDGER_KV),
          loadAccount(env, sid),
        ]);
        if (!bundle) return jsonResponse({ error: 'App not found' }, 404, cookieToSet);

        account.usage.dossiersUsedToday += 1;
        ctx.waitUntil(saveAccount(env, sid, account));

        return jsonResponse(
          {
            app: bundle.app,
            competitors: bundle.competitors,
            liveReviews: bundle.reviews,
            reviewSynthesis: bundle.synthesis,
            subscription: account,
          },
          200,
          cookieToSet
        );
      }

      // 6. Market Map, Gaps Board, Ads
      if (pathname === '/api/v1/public/market-map' && request.method === 'GET') {
        return jsonResponse({ categories: MARKET_CATEGORIES }, 200, cookieToSet);
      }
      if (pathname === '/api/v1/gaps/board' && request.method === 'GET') {
        const catalog = cloneSeededApps();
        const enriched = NICHES.map((niche) => ({
          ...niche,
          apps: niche.appIds
            .map((id) => catalog.find((a) => a.id === id))
            .filter((a): a is AppRecord => Boolean(a)),
        }));
        return jsonResponse({ niches: enriched }, 200, cookieToSet);
      }
      if (pathname === '/api/v1/ads' && request.method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim().toLowerCase();
        const catalog = cloneSeededApps().filter((a) => {
          if (!q) return a.ads.length > 0;
          return (
            a.name.toLowerCase().includes(q) ||
            a.category.toLowerCase().includes(q) ||
            a.ads.some(
              (ad) =>
                ad.hookText.toLowerCase().includes(q) || ad.bodyCopy.toLowerCase().includes(q)
            )
          );
        });
        return jsonResponse({ apps: catalog }, 200, cookieToSet);
      }

      // 7. Ask AppLedger Assistant
      if (pathname === '/api/v1/assistant/query' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { prompt?: string };
        const prompt = String(body.prompt || '').trim();
        const lower = prompt.toLowerCase();
        const catalog = cloneSeededApps();

        let matchedApps = catalog.filter(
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
          const wantAndroid = lower.includes('android') || lower.includes('google play');
          const liveSearch = await searchAllMarketsLive(
            prompt,
            wantAndroid ? 'android' : 'all',
            env.APPLEDGER_KV
          );
          if (liveSearch.results.length > 0) {
            matchedApps = liveSearch.results.slice(0, 4);
          }
        }
        if (lower.includes('mover') || lower.includes('growing') || lower.includes('exploding')) {
          matchedApps = [...catalog].sort((a, b) => b.delta7dPct - a.delta7dPct).slice(0, 5);
        } else if (matchedApps.length === 0) {
          matchedApps = catalog.slice(0, 4);
        }

        const topNiches =
          matchedNiches.length > 0
            ? matchedNiches
            : NICHES.filter((n) => n.status !== 'CROWDED').slice(0, 3);
        const leadApp = matchedApps[0];
        const leadNiche = topNiches[0];

        let liveReviewLine = '';
        if (leadApp) {
          const hydrated = await hydrateAnyMarketApp(
            leadApp.platform,
            leadApp.id,
            env.APPLEDGER_KV
          );
          if (hydrated) {
            liveReviewLine = `- **Live Review Sentiment (${hydrated.app.name} [${hydrated.app.platform.toUpperCase()}] · ${hydrated.synthesis.totalSampled} recent reviews):** ${hydrated.synthesis.averageSampled}★ recent avg · **${hydrated.synthesis.painPointRatePct}% friction rate**. *Top builder wedge:* ${hydrated.synthesis.builderWedges[0]}`;
          }
        }

        const answer = [
          `Based on AppLedger's store signals across **${catalog.length}+ modeled apps**, live App Store feeds, and **${MARKET_CATEGORIES.length} categories**:`,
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

        return jsonResponse(
          {
            answer,
            apps: matchedApps.slice(0, 4),
            niches: topNiches.slice(0, 3),
            toolCalled:
              matchedNiches.length > 0 ? 'analyze_niche + live_reviews' : 'xray_app + live_reviews',
          },
          200,
          cookieToSet
        );
      }

      // 8. Live Stripe Billing, Customer Portal & Signed Webhooks (/api/v1/billing/*)
      if (pathname === '/api/v1/billing/status' && request.method === 'GET') {
        const account = await loadAccount(env, sid);
        return jsonResponse(
          {
            account,
            catalog: PLAN_CATALOG,
            promoCodes: PROMO_CODES,
            stripeLiveMode: true,
            portalUrl: STRIPE_LIVE_PORTAL_URL,
          },
          200,
          cookieToSet
        );
      }

      if (pathname === '/api/v1/billing/checkout' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          tier?: string;
          interval?: string;
          withTrial?: boolean;
          email?: string;
          name?: string;
          promoCode?: string;
        };
        const account = await loadAccount(env, sid);
        const tier: 'pro' | 'team' = body.tier === 'team' ? 'team' : 'pro';
        const interval: BillingInterval = body.interval === 'annual' ? 'annual' : 'monthly';
        const isProTrial = tier === 'pro' && Boolean(body.withTrial);
        const normalizedPromo = (body.promoCode || '').trim().toUpperCase();
        const recurringPriceId = resolveLivePriceId(tier, interval);

        // If STRIPE_SECRET_KEY is bound, create a custom Checkout Session using live Price IDs
        if (env.STRIPE_SECRET_KEY) {
          const params = new URLSearchParams();
          params.set('mode', 'subscription');
          params.set('allow_promotion_codes', 'true');
          params.set(
            'success_url',
            `${url.origin}/billing?checkout=success&tier=${tier}&interval=${interval}&trial=${isProTrial ? '1' : '0'}&session_id={CHECKOUT_SESSION_ID}`
          );
          params.set('cancel_url', `${url.origin}/upgrade?checkout=canceled`);
          params.set('client_reference_id', sid);
          if (body.email && !body.email.endsWith('@appledger.us')) {
            params.set('customer_email', body.email.trim());
          }
          if (isProTrial) {
            params.set('line_items[0][price]', STRIPE_LIVE_PRICES.trialActivationUsd1);
            params.set('line_items[0][quantity]', '1');
            params.set('line_items[1][price]', recurringPriceId);
            params.set('line_items[1][quantity]', '1');
            params.set('subscription_data[trial_period_days]', '7');
          } else {
            params.set('line_items[0][price]', recurringPriceId);
            params.set('line_items[0][quantity]', '1');
          }
          params.set('metadata[tier]', tier);
          params.set('metadata[interval]', interval);
          params.set('metadata[trial]', isProTrial ? '1' : '0');

          const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          });
          if (stripeRes.ok) {
            const session = (await stripeRes.json()) as { url?: string };
            if (session.url) {
              return jsonResponse(
                {
                  mode: 'stripe',
                  checkoutUrl: session.url,
                  portalUrl: STRIPE_LIVE_PORTAL_URL,
                  account,
                },
                200,
                cookieToSet
              );
            }
          }
        }

        // Default Live Stripe Payment Links created on Promptattack (acct_1URCRtR9U9IrgAUI)
        const checkoutUrl = buildLiveStripePaymentLinkUrl({
          tier,
          interval,
          withTrial: isProTrial,
          email: body.email,
          clientReferenceId: sid,
          promoCode: normalizedPromo,
        });

        return jsonResponse(
          {
            mode: 'stripe',
            checkoutUrl,
            portalUrl: STRIPE_LIVE_PORTAL_URL,
            account,
          },
          200,
          cookieToSet
        );
      }

      if (pathname === '/api/v1/billing/portal' && request.method === 'POST') {
        const account = await loadAccount(env, sid);
        if (env.STRIPE_SECRET_KEY && account.stripeCustomerId) {
          const params = new URLSearchParams();
          params.set('customer', account.stripeCustomerId);
          params.set('return_url', `${url.origin}/billing`);
          const portalRes = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          });
          if (portalRes.ok) {
            const portalJson = (await portalRes.json()) as { url?: string };
            if (portalJson.url) {
              return jsonResponse({ portalUrl: portalJson.url }, 200, cookieToSet);
            }
          }
        }
        return jsonResponse({ portalUrl: STRIPE_LIVE_PORTAL_URL }, 200, cookieToSet);
      }

      if (pathname === '/api/v1/billing/confirm-session' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { sessionId?: string };
        const sessionId = String(body.sessionId || '').trim();
        const account = await loadAccount(env, sid);

        if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) {
          return jsonResponse({ verified: false, account }, 400, cookieToSet);
        }

        const rawVerified = await env.APPLEDGER_KV.get(`stripe:cs:${sessionId}`);
        if (rawVerified) {
          const verifiedAccount = JSON.parse(rawVerified) as SubscriptionAccount;
          const merged: SubscriptionAccount = {
            ...verifiedAccount,
            mcpApiKey: account.mcpApiKey || verifiedAccount.mcpApiKey,
            usage: buildLimitsForTier(verifiedAccount.tier, account.usage),
            stripeConfigured: true,
            stripeLiveMode: true,
            stripePortalUrl: STRIPE_LIVE_PORTAL_URL,
          };
          await saveAccount(env, sid, merged);
          if (merged.email) {
            await env.APPLEDGER_KV.put(
              `sub:email:${merged.email.toLowerCase()}`,
              JSON.stringify(merged),
              { expirationTtl: 60 * 60 * 24 * 365 }
            );
          }
          return jsonResponse({ verified: true, account: merged }, 200, cookieToSet);
        }

        if (account.tier !== 'free') {
          return jsonResponse({ verified: true, account }, 200, cookieToSet);
        }

        return jsonResponse(
          { verified: false, pendingWebhook: true, account },
          200,
          cookieToSet
        );
      }

      if (pathname === '/api/v1/billing/sync-email' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { email?: string };
        const email = String(body.email || '').trim().toLowerCase();
        const current = await loadAccount(env, sid);
        if (!email || !email.includes('@')) {
          return jsonResponse({ matched: false, account: current }, 400, cookieToSet);
        }
        const rawByEmail = await env.APPLEDGER_KV.get(`sub:email:${email}`);
        if (!rawByEmail) {
          return jsonResponse({ matched: false, account: current }, 200, cookieToSet);
        }
        const synced = JSON.parse(rawByEmail) as SubscriptionAccount;
        const merged: SubscriptionAccount = {
          ...synced,
          stripeConfigured: true,
          stripeLiveMode: true,
          stripePortalUrl: STRIPE_LIVE_PORTAL_URL,
        };
        await saveAccount(env, sid, merged);
        return jsonResponse({ matched: true, account: merged }, 200, cookieToSet);
      }

      if (pathname === '/api/v1/billing/webhook' && request.method === 'POST') {
        const rawBody = await request.text();
        const sigHeader = request.headers.get('Stripe-Signature');
        if (!env.STRIPE_WEBHOOK_SECRET) {
          return jsonResponse({ error: 'Webhook secret not configured' }, 500);
        }
        const isValid = await verifyStripeWebhookSignature(
          rawBody,
          sigHeader,
          env.STRIPE_WEBHOOK_SECRET
        );
        if (!isValid) {
          return jsonResponse({ error: 'Invalid Stripe-Signature' }, 400);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const event = JSON.parse(rawBody) as { id: string; type: string; data?: { object?: any } };
        const obj = event.data?.object || {};

        if (event.type === 'checkout.session.completed') {
          const refSid =
            typeof obj.client_reference_id === 'string' ? obj.client_reference_id : '';
          const email = String(
            obj.customer_details?.email || obj.customer_email || 'subscriber@appledger.us'
          ).trim();
          const name = String(
            obj.customer_details?.name || email.split('@')[0] || 'Subscriber'
          ).trim();
          const customerId = typeof obj.customer === 'string' ? obj.customer : null;
          const subscriptionId = typeof obj.subscription === 'string' ? obj.subscription : null;

          const metaTier = obj.metadata?.tier;
          const amountCents = Number(obj.amount_total ?? obj.amount_subtotal ?? 0);
          const tier: 'pro' | 'team' =
            metaTier === 'team' || amountCents >= 10000 ? 'team' : 'pro';
          const interval: BillingInterval =
            obj.metadata?.interval === 'annual' || amountCents >= 20000 ? 'annual' : 'monthly';
          const isTrial = obj.metadata?.trial === '1' || amountCents === 100;

          const baseAccount = refSid ? await loadAccount(env, refSid) : defaultAccount();
          const plan = PLAN_CATALOG[tier];
          const now = new Date();
          const trialEnd = new Date(now.getTime() + 7 * 86400 * 1000);
          const periodEnd = new Date(
            now.getTime() + (interval === 'annual' ? 365 : 30) * 86400 * 1000
          );

          const invoice: InvoiceItem = {
            id: String(obj.id || crypto.randomUUID()),
            number: `STRP-${String(obj.id || '').slice(-8).toUpperCase()}`,
            date: now.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
            planName: isTrial ? `${plan.name} · 7-Day Trial` : plan.name,
            interval,
            amountPaidUsd: Math.max(0, Math.round(amountCents / 100)),
            status: isTrial ? 'trial' : 'paid',
            cardLast4: 'Stripe',
          };

          const activated: SubscriptionAccount = {
            ...baseAccount,
            email,
            name,
            tier,
            interval,
            status: isTrial ? 'trialing' : 'active',
            trialEndsAt: isTrial
              ? trialEnd.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : null,
            currentPeriodEnd: (isTrial ? trialEnd : periodEnd).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
            cardBrand: 'Stripe',
            cardLast4: 'Live',
            seats: plan.seats,
            usage: buildLimitsForTier(tier, baseAccount.usage),
            invoices: [invoice, ...baseAccount.invoices.filter((i) => i.id !== invoice.id)],
            stripeConfigured: true,
            stripeLiveMode: true,
            stripePortalUrl: STRIPE_LIVE_PORTAL_URL,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscriptionId,
          };

          const ttlYear = { expirationTtl: 60 * 60 * 24 * 365 };
          if (refSid) await saveAccount(env, refSid, activated);
          if (obj.id) {
            await env.APPLEDGER_KV.put(`stripe:cs:${obj.id}`, JSON.stringify(activated), ttlYear);
          }
          if (email) {
            await env.APPLEDGER_KV.put(
              `sub:email:${email.toLowerCase()}`,
              JSON.stringify(activated),
              ttlYear
            );
          }
          if (customerId) {
            await env.APPLEDGER_KV.put(
              `sub:cus:${customerId}`,
              JSON.stringify({ sid: refSid, email: email.toLowerCase(), account: activated }),
              ttlYear
            );
          }
        } else if (
          event.type === 'customer.subscription.updated' ||
          event.type === 'customer.subscription.deleted'
        ) {
          const customerId = typeof obj.customer === 'string' ? obj.customer : '';
          if (customerId) {
            const rawCus = await env.APPLEDGER_KV.get(`sub:cus:${customerId}`);
            if (rawCus) {
              const cusEntry = JSON.parse(rawCus) as {
                sid?: string;
                email?: string;
                account: SubscriptionAccount;
              };
              const acct = cusEntry.account;
              const priceId = String(obj.items?.data?.[0]?.price?.id || '');
              const isDeleted =
                event.type === 'customer.subscription.deleted' || obj.status === 'canceled';

              if (isDeleted) {
                acct.tier = 'free';
                acct.status = 'free';
                acct.trialEndsAt = null;
                acct.currentPeriodEnd = null;
                acct.seats = 1;
                acct.usage = buildLimitsForTier('free', acct.usage);
              } else {
                const nextTier: 'pro' | 'team' =
                  priceId === STRIPE_LIVE_PRICES.teamMonthly ||
                  priceId === STRIPE_LIVE_PRICES.teamAnnual ||
                  obj.metadata?.tier === 'team'
                    ? 'team'
                    : 'pro';
                const nextInterval: BillingInterval =
                  priceId === STRIPE_LIVE_PRICES.proAnnual ||
                  priceId === STRIPE_LIVE_PRICES.teamAnnual ||
                  obj.items?.data?.[0]?.price?.recurring?.interval === 'year'
                    ? 'annual'
                    : 'monthly';

                acct.tier = nextTier;
                acct.interval = nextInterval;
                acct.seats = PLAN_CATALOG[nextTier].seats;
                acct.usage = buildLimitsForTier(nextTier, acct.usage);
                acct.status = obj.cancel_at_period_end
                  ? 'canceling'
                  : obj.status === 'trialing'
                  ? 'trialing'
                  : 'active';
                if (typeof obj.current_period_end === 'number') {
                  acct.currentPeriodEnd = new Date(obj.current_period_end * 1000).toLocaleDateString(
                    'en-US',
                    { month: 'short', day: 'numeric', year: 'numeric' }
                  );
                }
              }

              const ttlYear = { expirationTtl: 60 * 60 * 24 * 365 };
              await env.APPLEDGER_KV.put(
                `sub:cus:${customerId}`,
                JSON.stringify({ ...cusEntry, account: acct }),
                ttlYear
              );
              if (cusEntry.sid) await saveAccount(env, cusEntry.sid, acct);
              if (cusEntry.email) {
                await env.APPLEDGER_KV.put(
                  `sub:email:${cusEntry.email}`,
                  JSON.stringify(acct),
                  ttlYear
                );
              }
            }
          }
        } else if (event.type === 'invoice.paid') {
          const customerId = typeof obj.customer === 'string' ? obj.customer : '';
          if (customerId) {
            const rawCus = await env.APPLEDGER_KV.get(`sub:cus:${customerId}`);
            if (rawCus) {
              const cusEntry = JSON.parse(rawCus) as {
                sid?: string;
                email?: string;
                account: SubscriptionAccount;
              };
              const acct = cusEntry.account;
              const invItem: InvoiceItem = {
                id: String(obj.id || crypto.randomUUID()),
                number: String(obj.number || `INV-${String(obj.id || '').slice(-6).toUpperCase()}`),
                date: new Date(
                  (typeof obj.created === 'number' ? obj.created * 1000 : Date.now())
                ).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                planName: PLAN_CATALOG[acct.tier].name,
                interval: acct.interval,
                amountPaidUsd: Math.round(Number(obj.amount_paid || 0) / 100),
                status: 'paid',
                cardLast4: 'Stripe',
                hostedInvoiceUrl:
                  typeof obj.hosted_invoice_url === 'string' ? obj.hosted_invoice_url : undefined,
              };
              acct.invoices = [invItem, ...acct.invoices.filter((i) => i.id !== invItem.id)];
              const ttlYear = { expirationTtl: 60 * 60 * 24 * 365 };
              await env.APPLEDGER_KV.put(
                `sub:cus:${customerId}`,
                JSON.stringify({ ...cusEntry, account: acct }),
                ttlYear
              );
              if (cusEntry.sid) await saveAccount(env, cusEntry.sid, acct);
              if (cusEntry.email) {
                await env.APPLEDGER_KV.put(
                  `sub:email:${cusEntry.email}`,
                  JSON.stringify(acct),
                  ttlYear
                );
              }
            }
          }
        }

        return jsonResponse({ received: true, type: event.type });
      }

      if (pathname === '/api/v1/billing/change-plan' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          tier?: string;
          interval?: string;
        };
        const account = await loadAccount(env, sid);
        const tier = (
          ['free', 'pro', 'team'].includes(body.tier || '') ? body.tier : 'pro'
        ) as PlanTier;
        const interval: BillingInterval = body.interval === 'annual' ? 'annual' : 'monthly';

        if (tier === 'free') {
          account.tier = 'free';
          account.status = 'free';
          account.trialEndsAt = null;
          account.currentPeriodEnd = null;
          account.seats = 1;
          account.usage = buildLimitsForTier('free', account.usage);
        } else {
          const plan = PLAN_CATALOG[tier];
          const periodEnd = new Date(
            Date.now() + (interval === 'annual' ? 365 : 30) * 86400 * 1000
          );
          account.tier = tier;
          account.interval = interval;
          account.status = 'active';
          account.trialEndsAt = null;
          account.currentPeriodEnd = periodEnd.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          account.seats = plan.seats;
          account.usage = buildLimitsForTier(tier, account.usage);
        }
        await saveAccount(env, sid, account);
        return jsonResponse({ account }, 200, cookieToSet);
      }

      if (pathname === '/api/v1/billing/cancel' && request.method === 'POST') {
        const account = await loadAccount(env, sid);
        if (account.tier !== 'free') account.status = 'canceling';
        await saveAccount(env, sid, account);
        return jsonResponse({ account }, 200, cookieToSet);
      }

      if (pathname === '/api/v1/billing/resume' && request.method === 'POST') {
        const account = await loadAccount(env, sid);
        if (account.tier !== 'free') {
          account.status = account.trialEndsAt ? 'trialing' : 'active';
        }
        await saveAccount(env, sid, account);
        return jsonResponse({ account }, 200, cookieToSet);
      }

      if (pathname === '/api/v1/billing/rotate-key' && request.method === 'POST') {
        const account = await loadAccount(env, sid);
        account.mcpApiKey = generateMcpKey();
        await saveAccount(env, sid, account);
        return jsonResponse({ account }, 200, cookieToSet);
      }

      if (pathname === '/api/v1/billing/record-export' && request.method === 'POST') {
        const account = await loadAccount(env, sid);
        account.usage.exportsUsedMonth += 1;
        await saveAccount(env, sid, account);
        return jsonResponse({ account }, 200, cookieToSet);
      }

      // 8b. First-Party Pre-Ad-Spend Funnel Telemetry (/api/v1/analytics/*)
      if (pathname === '/api/v1/analytics/summary' && request.method === 'GET') {
        const ledger = await loadFunnelLedger(env);
        return jsonResponse(ledger, 200, cookieToSet);
      }

      if (pathname === '/api/v1/analytics/event' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          eventType?: string;
          source?: string;
          path?: string;
          appId?: string;
          appName?: string;
          comparedIds?: string;
          tier?: string;
          withTrial?: boolean;
        };
        const allowed: FunnelEventType[] = ['report_visit', 'comparison_start', 'trial_signup'];
        if (!body.eventType || !allowed.includes(body.eventType as FunnelEventType)) {
          return jsonResponse({ error: 'Invalid eventType' }, 400, cookieToSet);
        }
        const ev = body.eventType as FunnelEventType;
        const src = String(body.source || 'direct').slice(0, 64) || 'direct';
        const ledger = await loadFunnelLedger(env);

        ledger.totals[ev] = (ledger.totals[ev] || 0) + 1;
        if (!ledger.bySource[src]) {
          ledger.bySource[src] = { report_visit: 0, comparison_start: 0, trial_signup: 0 };
        }
        ledger.bySource[src][ev] = (ledger.bySource[src][ev] || 0) + 1;

        if (ev === 'report_visit' && body.appId) {
          const cid = LEGACY_APP_ID_REDIRECTS[body.appId] || body.appId;
          const prev = ledger.byReport[cid];
          ledger.byReport[cid] = {
            name: String(body.appName || prev?.name || `App ${cid}`).slice(0, 80),
            visits: (prev?.visits || 0) + 1,
          };
        }

        const detail =
          ev === 'report_visit'
            ? `${body.appName || body.appId || 'report'} (id${body.appId || ''})`
            : ev === 'comparison_start'
            ? `Compare: ${body.comparedIds || ''}`
            : `Checkout: ${body.tier || 'pro'}${body.withTrial ? ' (7d trial)' : ''}`;

        ledger.recentEvents = [
          { ts: new Date().toISOString(), eventType: ev, source: src, detail },
          ...ledger.recentEvents,
        ].slice(0, 40);

        console.log(
          JSON.stringify({
            message: 'funnel_event',
            eventType: ev,
            source: src,
            detail,
          })
        );

        await env.APPLEDGER_KV.put(FUNNEL_KV_KEY, JSON.stringify(ledger), {
          expirationTtl: 60 * 60 * 24 * 180,
        });
        return jsonResponse({ ok: true, totals: ledger.totals }, 200, cookieToSet);
      }

      // 9. Streamable HTTP MCP Endpoint (/api/mcp)
      if (pathname === '/api/mcp' && request.method === 'GET') {
        return jsonResponse(
          {
            name: 'appledger-mcp',
            version: '2.0.0',
            protocol: 'Model Context Protocol (Streamable HTTP JSON-RPC 2.0)',
            endpoint: '/api/mcp',
            status: 'online',
            tools: MCP_TOOLS,
          },
          200,
          cookieToSet
        );
      }

      if (pathname === '/api/mcp' && request.method === 'POST') {
        const rpc = (await request.json().catch(() => ({}))) as {
          id?: unknown;
          method?: string;
          params?: { name?: string; arguments?: Record<string, unknown> };
        };
        const { id, method, params } = rpc;

        if (method === 'initialize') {
          return jsonResponse(
            {
              jsonrpc: '2.0',
              id,
              result: {
                protocolVersion: '2024-11-05',
                capabilities: { tools: {} },
                serverInfo: { name: 'appledger-mcp', version: '2.0.0' },
              },
            },
            200,
            cookieToSet
          );
        }
        if (method === 'notifications/initialized') {
          return new Response(null, { status: 204 });
        }
        if (method === 'tools/list') {
          return jsonResponse({ jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } }, 200, cookieToSet);
        }
        if (method === 'tools/call') {
          const account = await loadAccount(env, sid);
          account.usage.mcpCallsUsedMonth += 1;
          ctx.waitUntil(saveAccount(env, sid, account));

          const toolName = params?.name;
          const args = params?.arguments || {};

          if (toolName === 'search_apps') {
            const q = String(args.query || 'habit');
            const plat =
              args.platform === 'ios'
                ? 'ios'
                : args.platform === 'android'
                ? 'android'
                : 'all';
            const foundSearch = await searchAllMarketsLive(q, plat, env.APPLEDGER_KV);
            const list =
              foundSearch.results.length > 0
                ? foundSearch.results.slice(0, 10)
                : cloneSeededApps().slice(0, 5);
            return jsonResponse({
              jsonrpc: '2.0',
              id,
              result: {
                content: [
                  {
                    type: 'text',
                    text: JSON.stringify(
                      {
                        source: foundSearch.source,
                        results: list.map((m) => ({
                          id: m.id,
                          platform: m.platform,
                          name: m.name,
                          developer: m.developer,
                          revenueEstimate: m.revenueRangeLabel,
                          downloadsEstimate: m.downloadsRangeLabel,
                          installs: m.installsLabel,
                          rating: m.rating,
                          ratingCount: m.ratingCount,
                        })),
                      },
                      null,
                      2
                    ),
                  },
                ],
              },
            });
          }

          if (toolName === 'analyze_niche') {
            const slug = String(args.niche_slug || '').toLowerCase();
            const target = slug
              ? NICHES.filter((n) => n.slug.includes(slug) || n.name.toLowerCase().includes(slug))
              : NICHES;
            return jsonResponse({
              jsonrpc: '2.0',
              id,
              result: { content: [{ type: 'text', text: JSON.stringify(target, null, 2) }] },
            });
          }

          if (toolName === 'get_app_xray') {
            const appId = String(args.app_id || '1528595748');
            const plat =
              args.platform === 'android' || isAndroidPackageId(appId) ? 'android' : 'ios';
            const bundle = await hydrateAnyMarketApp(plat, appId, env.APPLEDGER_KV);
            const found = bundle?.app || cloneSeededApps()[5];
            return jsonResponse({
              jsonrpc: '2.0',
              id,
              result: {
                content: [
                  {
                    type: 'text',
                    text: JSON.stringify(
                      {
                        id: found.id,
                        platform: found.platform,
                        name: found.name,
                        developer: found.developer,
                        revenueRangeEstimate: found.revenueRangeLabel,
                        revenueMidEstimateUsd: found.revenueMid,
                        downloadsMidEstimate: formatCountCompact(found.downloadsMid),
                        exactGooglePlayInstalls: found.exactInstalls,
                        rating: found.rating,
                        ratingCount: found.ratingCount,
                        ratingHistogram: found.ratingHistogram,
                        storeUrl: found.storeUrl,
                        latestVersion: found.versions[0],
                        similarCompetitors: (bundle?.competitors || []).slice(0, 4).map((c) => ({
                          id: c.id,
                          platform: c.platform,
                          name: c.name,
                        })),
                      },
                      null,
                      2
                    ),
                  },
                ],
              },
            });
          }

          if (toolName === 'get_live_app_reviews') {
            const appId = String(args.app_id || '1528595748');
            const plat =
              args.platform === 'android' || isAndroidPackageId(appId) ? 'android' : 'ios';
            const bundle = await hydrateAnyMarketApp(plat, appId, env.APPLEDGER_KV);
            return jsonResponse({
              jsonrpc: '2.0',
              id,
              result: {
                content: [
                  {
                    type: 'text',
                    text: JSON.stringify(
                      {
                        app: bundle?.app.name || appId,
                        platform: plat,
                        synthesis: bundle?.synthesis,
                        sampleReviews: (bundle?.reviews || []).slice(0, 8),
                      },
                      null,
                      2
                    ),
                  },
                ],
              },
            });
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
                ? await androidTopChartsLive(feed, 15, env.APPLEDGER_KV)
                : await iosTopChartsLive(feed, 15, env.APPLEDGER_KV);
            return jsonResponse({
              jsonrpc: '2.0',
              id,
              result: { content: [{ type: 'text', text: JSON.stringify(charts, null, 2) }] },
            });
          }

          if (toolName === 'compare_apps') {
            const ids: string[] = Array.isArray(args.app_ids)
              ? args.app_ids.map(String)
              : ['6756558351', '1528595748'];
            const list = (
              await Promise.all(
                ids
                  .slice(0, 4)
                  .map((x) =>
                    hydrateAnyMarketApp(
                      isAndroidPackageId(x) ? 'android' : 'ios',
                      x,
                      env.APPLEDGER_KV
                    )
                  )
              )
            ).filter((b): b is NonNullable<typeof b> => Boolean(b));
            return jsonResponse({
              jsonrpc: '2.0',
              id,
              result: {
                content: [
                  {
                    type: 'text',
                    text: JSON.stringify(
                      list.map(({ app: a, synthesis }) => ({
                        id: a.id,
                        platform: a.platform,
                        name: a.name,
                        revenueBandEstimate: a.revenueRangeLabel,
                        downloadsMidEstimate: a.downloadsMid,
                        rpdUsd: Number((a.revenueMid / Math.max(1, a.downloadsMid)).toFixed(2)),
                        painPointRatePct: synthesis.painPointRatePct,
                      })),
                      null,
                      2
                    ),
                  },
                ],
              },
            });
          }

          return jsonResponse(
            { jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${toolName}` } },
            400
          );
        }

        return jsonResponse(
          { jsonrpc: '2.0', id, error: { code: -32600, message: `Unsupported method: ${method}` } },
          400
        );
      }

      return jsonResponse({ error: `Unknown API route: ${pathname}` }, 404, cookieToSet);
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'api_error',
          path: pathname,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return jsonResponse({ error: 'Internal server error' }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
