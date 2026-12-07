import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Download,
  ExternalLink,
  GitCompare,
  Globe,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Cpu,
} from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { AppRecord, AppReviewItem, ReviewSynthesis } from '../types/appmonkey';
import { formatNum, formatUsd } from '../utils/format';
import { trackFunnelEvent, useDocumentSeo } from '../utils/seoAndAnalytics';
import { InteractiveChart } from '../components/InteractiveChart';
import { PhoneShowcase } from '../components/PhoneShowcase';
import { SatoriShareCardStudio } from '../components/SatoriShareCardStudio';
import {
  type NeuralAuditSummary,
  runTransformersReviewAudit,
} from '../lib/transformersReviewAi';

const LEGACY_CLIENT_REDIRECTS: Record<string, string> = {
  '6499018231': '6756558351',
  '1477289100': '1459319842',
  '6503912881': '6499510249',
  '6478229012': '6479320349',
  '6476198201': '6478942469',
  '1640300501': '6445905219',
  '1664521802': '6448176203',
  '6472991203': '6670430706',
  '6468110404': '6504849169',
  '6502448905': '6514312894',
  '737467725': '723961236',
  '1590860666': '1596403446',
  '449122020': '314498713',
  '1458764301': '1490078804',
  '1589221011': '1619362440',
  '1083248271': '1083248251',
  '1514239912': '1473021827',
  '6479102344': '6743368869',
  '1495829361': '1495829322',
  '1523689910': '1523682319',
  '6504882109': '6744178534',
  '1501412399': '1010865877',
};

export const AppDossierPage: React.FC = () => {
  const { platform = 'ios', id = '' } = useParams();
  const {
    apps,
    isFollowed,
    toggleFollow,
    registerAppInState,
    hydrateIosFromBrowser,
    subscription,
    setSubscription,
    recordBriefExport,
  } = useAppMonkey();
  const [upgradePromptOpen, setUpgradePromptOpen] = useState(false);

  const [app, setApp] = useState<AppRecord | null>(
    () => apps.find((a) => a.id === id && a.platform === platform) || apps.find((a) => a.id === id) || null
  );
  const [competitors, setCompetitors] = useState<AppRecord[]>([]);
  const [liveReviews, setLiveReviews] = useState<AppReviewItem[]>([]);
  const [synthesis, setSynthesis] = useState<ReviewSynthesis | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pain-point' | 'positive'>('all');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'reviews' | 'ads' | 'competitors' | 'versions'
  >('overview');
  const [showSatoriCard, setShowSatoriCard] = useState(false);
  const [neuralAudit, setNeuralAudit] = useState<NeuralAuditSummary | null>(null);
  const [neuralRunning, setNeuralRunning] = useState(false);
  const [neuralStatus, setNeuralStatus] = useState<string | null>(null);
  const [inngestSyncing, setInngestSyncing] = useState(false);
  const [inngestNote, setInngestNote] = useState<string | null>(null);

  const redirectedId = LEGACY_CLIENT_REDIRECTS[id];

  useDocumentSeo({
    title: app
      ? `${app.name}: Revenue Estimates, Downloads & ${app.platform === 'android' ? 'Google Play' : 'App Store'} Reviews | AppLedger`
      : `App Store & Google Play Report (${id}) | AppLedger`,
    description: app
      ? `${app.name} (${app.developer}, official ${app.platform === 'android' ? 'Google Play' : 'App Store'} ID ${app.id}): modeled monthly revenue estimates (${app.revenueRangeLabel} — estimate, not actual earnings), download estimates (${app.downloadsRangeLabel}/mo), and ${app.rating.toFixed(2)}★ (${app.ratingCount.toLocaleString()} ratings) customer review analysis.`
      : `Independent App Store and Google Play revenue estimates, download bands, and live customer review analysis on AppLedger.`,
    canonicalPath: `/apps/${platform}/${redirectedId || app?.id || id}`,
  });

  useEffect(() => {
    if (redirectedId) return;
    let active = true;
    setLoading(true);
    setNeuralAudit(null);
    setNeuralStatus(null);
    setInngestNote(null);
    fetch(`/api/v1/apps/${platform}/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(async (data) => {
        if (!active) return;
        if (data?.app) {
          setApp(data.app);
          registerAppInState(data.app);
          setCompetitors(data.competitors || []);
          setLiveReviews(data.liveReviews || data.app.reviews || []);
          setSynthesis(data.reviewSynthesis || null);
          if (data.subscription) setSubscription(data.subscription);
          trackFunnelEvent('report_visit', {
            appId: data.app.id,
            appName: data.app.name,
            dedupeKey: `visit:${data.app.platform}:${data.app.id}`,
          });
        } else if (platform === 'ios' && /^\d+$/.test(id)) {
          const browserHydrated = await hydrateIosFromBrowser(id);
          if (active && browserHydrated) {
            setApp(browserHydrated);
            setLiveReviews(browserHydrated.reviews || []);
          }
        }
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [platform, id, redirectedId]);

  if (redirectedId) {
    return <Navigate to={`/apps/${platform}/${redirectedId}`} replace />;
  }

  const filteredReviews = useMemo(() => {
    if (reviewFilter === 'all') return liveReviews;
    if (reviewFilter === 'pain-point') {
      return liveReviews.filter((r) => r.rating <= 3 || r.sentiment === 'pain-point');
    }
    return liveReviews.filter((r) => r.rating >= 4);
  }, [liveReviews, reviewFilter]);

  const exportTeardownMarkdown = () => {
    if (!app) return;
    if (!subscription || subscription.tier === 'free') {
      setUpgradePromptOpen(true);
      return;
    }
    recordBriefExport();
    const slug = app.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const md = [
      `# ${app.name}: Revenue Estimates, Downloads & App Store Reviews — AppLedger (appledger.us)`,
      ``,
      `> **Disclosure:** Revenue and download ranges are independent third-party estimates modeled from public App Store rating velocity, release age, and category LTV benchmarks — **not actual publisher earnings**. Store metadata and customer reviews come from Apple's official iOS App Store listing (\`id${app.id}\`).`,
      ``,
      `- **Official App Store ID:** \`${app.id}\` (${app.storeUrl || `https://apps.apple.com/us/app/id${app.id}`})`,
      `- **Developer:** ${app.developer} (\`${app.bundleId}\`)`,
      `- **Category:** ${app.category} (${app.platform.toUpperCase()})`,
      `- **Verified Store Rating:** ${app.rating.toFixed(2)} ★ (${app.ratingCount.toLocaleString()} ratings)`,
      `- **Modeled Gross Revenue (Estimate):** ${app.revenueRangeLabel} (Midpoint estimate: ${formatUsd(app.revenueMid)}/mo · ${app.confidence} confidence)`,
      `- **Modeled Monthly Downloads (Estimate):** ${app.downloadsRangeLabel} (Midpoint estimate: ${formatNum(app.downloadsMid)}/mo)`,
      `- **7-Day Velocity:** ${app.delta7dPct >= 0 ? '+' : ''}${app.delta7dPct}% (${formatUsd(app.delta7dUsd)})`,
      `- **Active Meta Ads:** ${app.adsCount} creatives (longest running ${app.longestAdDays}d)`,
      ``,
      `## Detected IAP Pricing Tiers`,
      ...app.iapTiers.map((t) => `- ${t}`),
      ``,
      `## Builder Wedge Opportunities (from ${synthesis?.totalSampled || liveReviews.length} Recent App Store Reviews)`,
      ...(synthesis?.builderWedges || ['Differentiate on lighter annual pricing and local-first speed.']).map(
        (w) => `- ${w}`
      ),
      ``,
      `## Top Active Meta Ad Hooks`,
      ...app.ads.map(
        (ad) => `- **[${ad.format} · Running ${ad.runningDays}d]** "${ad.hookText}" — ${ad.bodyCopy}`
      ),
      ``,
      `## Recent User Pain-Point Reviews`,
      ...liveReviews
        .filter((r) => r.rating <= 3)
        .slice(0, 5)
        .map((r) => `- **${r.rating}★ ${r.title}** (${r.date}): "${r.body}"`),
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-appledger-brief.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !app) {
    return (
      <div className="py-28 flex flex-col items-center justify-center gap-3 text-bone">
        <Loader2 className="w-7 h-7 animate-spin text-gain" />
        <p className="text-[14px]">
          Hydrating live App Store artwork, screenshots &amp; recent customer reviews...
        </p>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="py-20 text-center space-y-4">
        <h1 className="font-head text-2xl font-semibold text-snow">App dossier not found</h1>
        <p className="text-ash text-[14px]">
          We couldn&apos;t locate track ID <code className="font-mono-num">{id}</code>. Try searching by name in AppXray.
        </p>
        <Link
          to="/local"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[5px] bg-snow text-obsidian text-[13px] font-semibold"
        >
          Search AppXray
        </Link>
      </div>
    );
  }

  const followed = isFollowed(app.id);
  const compareTargetId =
    competitors[0]?.id || (app.id === '1528595748' ? '1596403446' : '1528595748');

  return (
    <div className="space-y-6 pt-2">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] text-bone hover:text-snow transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Intelligence Desk</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {loading ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-card-sub border border-hair font-mono-num text-[11px] text-bone">
              <Loader2 className="w-3 h-3 animate-spin text-gain" />
              Syncing live {app.platform === 'android' ? 'Google Play' : 'Apple Storefront'} feed...
            </span>
          ) : (
            app.isLiveFetched && (
              <span className="px-2.5 py-1 rounded-[5px] bg-emerald-500/15 border border-emerald-400/30 font-mono-num text-[11px] text-gain">
                ● {app.platform === 'android' ? 'Live Google Play + Reviews' : 'Live app-store-scraper + RSS'}
              </span>
            )
          )}

          <button
            type="button"
            onClick={async () => {
              setInngestSyncing(true);
              setInngestNote(null);
              try {
                const res = await fetch('/api/v1/workflows/trigger', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    kind: 'hydrate-app',
                    platform: app.platform,
                    appId: app.id,
                  }),
                });
                const payload = await res.json();
                if (payload?.entry) {
                  setInngestNote(`Inngest ${payload.entry.runId}: ${payload.entry.summary}`);
                }
              } catch {
                setInngestNote('Inngest hydration queued.');
              } finally {
                setInngestSyncing(false);
              }
            }}
            disabled={inngestSyncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] bg-graphite border border-hair text-[12.5px] font-medium text-bone hover:text-snow cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${inngestSyncing ? 'animate-spin text-gain' : ''}`} />
            <span>{inngestSyncing ? 'Running Inngest…' : 'Inngest Sync'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSatoriCard((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] border text-[12.5px] font-medium cursor-pointer ${
              showSatoriCard
                ? 'bg-emerald-500/15 border-emerald-500/35 text-gain'
                : 'bg-graphite border-hair text-bone hover:text-snow'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Social Card (Satori)</span>
          </button>

          <button
            type="button"
            onClick={exportTeardownMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] bg-graphite border border-hair text-[12.5px] font-medium text-bone hover:text-snow cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Brief (.md)</span>
            {(!subscription || subscription.tier === 'free') && (
              <span className="font-mono-num text-[9.5px] uppercase px-1.5 py-0.2 rounded-[3px] bg-vermilion/15 text-vermilion font-semibold">
                Pro
              </span>
            )}
          </button>

          {app.storeUrl && (
            <a
              href={app.storeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[5px] bg-graphite border border-hair text-[12.5px] text-bone hover:text-snow"
            >
              <span>{app.platform === 'android' ? 'Google Play' : 'App Store'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {inngestNote && (
        <div className="rounded-[5px] bg-emerald-500/10 border border-emerald-500/30 px-4 py-2 font-mono-num text-[11.5px] text-gain">
          ● Durable Pipeline Completed — {inngestNote}
        </div>
      )}

      {showSatoriCard && <SatoriShareCardStudio app={app} />}

      {/* Main Ledger Dossier Sheet */}
      <div className="rounded-[6px] bg-graphite border border-hair p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-5 pb-5 border-b border-hair">
          <div className="flex items-start gap-4 max-w-2xl">
            <img
              src={app.icon}
              alt={app.name}
              className="w-18 h-18 rounded-[14px] border border-hair object-cover shrink-0"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
                  {app.name}
                </h1>
                <span className="px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair font-mono-num text-[11px] text-bone">
                  {app.platform === 'ios' ? 'iOS App Store' : 'Android · Google Play'} · {app.category}
                </span>
                <span className="px-2 py-0.5 rounded-[3px] bg-gain/12 border border-gain/30 font-mono-num text-[11px] text-gain font-semibold">
                  {app.platform === 'android' ? `Package · ${app.id}` : `Official ID · ${app.id}`}
                </span>
              </div>
              <div className="text-[13.5px] text-ash">
                {app.developer} · <span className="font-mono-num">{app.bundleId}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[12px] text-bone">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[5px] bg-card-sub border border-hair">
                  <Star className="w-3.5 h-3.5 text-amber fill-amber" />
                  <strong className="font-mono-num text-snow">{app.rating.toFixed(2)}</strong> (
                  {app.ratingCount.toLocaleString()} ratings)
                </span>
                {app.exactInstalls ? (
                  <span className="px-2.5 py-0.5 rounded-[5px] bg-emerald-500/12 border border-emerald-500/30 font-mono-num text-gain font-semibold">
                    {app.exactInstalls.toLocaleString()} Google Play installs
                  </span>
                ) : app.installsLabel ? (
                  <span className="px-2.5 py-0.5 rounded-[5px] bg-emerald-500/12 border border-emerald-500/30 font-mono-num text-gain font-semibold">
                    {app.installsLabel} installs
                  </span>
                ) : null}
                <span className="px-2.5 py-0.5 rounded-[5px] bg-card-sub border border-hair">
                  Released {app.releaseDate}
                </span>
                <span className="px-2.5 py-0.5 rounded-[5px] bg-card-sub border border-hair">
                  v{app.versions[0]?.version || '1.0'}
                </span>
                {app.fileSizeMb && (
                  <span className="px-2.5 py-0.5 rounded-[5px] bg-card-sub border border-hair font-mono-num">
                    {app.fileSizeMb} MB
                  </span>
                )}
                {app.contentAdvisoryRating && (
                  <span className="px-2.5 py-0.5 rounded-[5px] bg-card-sub border border-hair font-mono-num">
                    {app.contentAdvisoryRating}
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-[5px] bg-card-sub border border-hair">
                  {app.priceLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => toggleFollow(app.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                followed
                  ? 'bg-gain/12 border-gain/35 text-gain'
                  : 'bg-card-sub border-hair text-snow hover:bg-card-hover'
              }`}
            >
              {followed ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{followed ? 'Saved in Ledger' : 'Save to Ledger'}</span>
            </button>

            <Link
              to={`/compare?ids=${app.id},${compareTargetId}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] bg-card-sub border border-hair text-[12.5px] font-semibold text-snow hover:border-hair-strong transition-colors"
            >
              <GitCompare className="w-4 h-4 text-vermilion" />
              <span>Compare</span>
            </Link>

            <Link
              to={`/ads?app=${app.id}`}
              className="px-4 py-2 rounded-[5px] bg-snow text-obsidian text-[12.5px] font-semibold hover:opacity-90 transition-opacity"
            >
              Ad Archive ({app.adsCount})
            </Link>
          </div>
        </div>

        {/* Linked Teardown Callout for Scroll The Bible */}
        {app.id === '6756558351' && (
          <div className="rounded-[5px] bg-vermilion/[0.08] border border-vermilion/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-[13px]">
              <BookOpen className="w-4 h-4 text-vermilion shrink-0 mt-0.5" />
              <div className="text-snow">
                <strong>Featured Teardown:</strong> What Scroll The Bible’s 88 recent App Store reviews teach you about building a Bible app (3 verified findings).
              </div>
            </div>
            <Link
              to="/teardowns/scroll-the-bible-reviews"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-vermilion text-white text-[12px] font-semibold shrink-0"
            >
              <span>Read Full Teardown</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Explicit Estimate Methodology Disclosure */}
        <div className="rounded-[5px] bg-card-sub/70 border border-hair px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-bone">
          <span>
            <strong className="text-snow">Methodology note:</strong> Revenue and download figures below are <strong>modeled third-party estimates</strong> (not actual publisher earnings), derived from verified {app.platform === 'android' ? 'Google Play' : 'App Store'} listing <code className="font-mono-num">{app.id}</code> ({app.exactInstalls ? `${app.exactInstalls.toLocaleString()} exact lifetime installs & ` : ''}{app.ratingCount.toLocaleString()} ratings) and category LTV benchmarks.
          </span>
          <Link to="/help" className="font-mono-num text-[11px] text-vermilion font-semibold hover:underline">
            How estimates work →
          </Link>
        </div>

        {/* 4 Core Modeled Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-[6px] bg-card-sub border border-hair p-4">
            <div className="text-[12px] text-ash">Modeled Revenue (Estimate)</div>
            <div className="font-mono-num text-2xl font-semibold text-snow mt-1">
              Est. {formatUsd(app.revenueMid)}/mo
            </div>
            <div className="font-mono-num text-[12px] text-bone mt-1">
              {app.revenueRangeLabel}
            </div>
            <span className="inline-block mt-2 px-2 py-0.5 rounded-[5px] bg-amber/10 text-amber text-[10.5px] font-medium">
              Estimate · Not actual earnings
            </span>
          </div>

          <div className="rounded-[6px] bg-card-sub border border-hair p-4">
            <div className="text-[12px] text-ash">Modeled Downloads (Estimate)</div>
            <div className="font-mono-num text-2xl font-semibold text-snow mt-1">
              Est. {formatNum(app.downloadsMid)}/mo
            </div>
            <div className="font-mono-num text-[12px] text-bone mt-1">
              {app.downloadsRangeLabel}/mo
            </div>
            <span className="inline-block mt-2 text-[11px] text-ash">
              Modeled RPD ~${(app.revenueMid / Math.max(1, app.downloadsMid)).toFixed(2)}
            </span>
          </div>

          <div className="rounded-[6px] bg-card-sub border border-hair p-4">
            <div className="text-[12px] text-ash">7-Day Momentum</div>
            <div
              className={`font-mono-num text-2xl font-semibold mt-1 ${
                app.delta7dPct >= 0 ? 'text-gain' : 'text-loss'
              }`}
            >
              {app.delta7dPct >= 0 ? '+' : ''}
              {app.delta7dPct.toFixed(1)}%
            </div>
            <div className="font-mono-num text-[12px] text-bone mt-1">
              {app.delta7dUsd >= 0 ? '+' : ''}
              {formatUsd(app.delta7dUsd)} vs prior week
            </div>
            <span className="inline-block mt-2 text-[11px] text-ash">Scrub chart below</span>
          </div>

          <div className="rounded-[6px] bg-card-sub border border-hair p-4">
            <div className="text-[12px] text-ash">Live Review Sentiment</div>
            <div className="font-mono-num text-2xl font-semibold text-snow mt-1">
              {synthesis ? `${synthesis.averageSampled.toFixed(2)} ★` : `${app.rating.toFixed(2)} ★`}
            </div>
            <div className="font-mono-num text-[12px] text-bone mt-1">
              {synthesis
                ? `${synthesis.painPointRatePct}% friction in last ${synthesis.totalSampled} reviews`
                : 'Recent App Store sample'}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className="inline-block mt-2 text-[11px] text-gain hover:underline cursor-pointer"
            >
              Inspect user pain points →
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-hair pb-3">
          {(
            [
              ['overview', 'Overview & Screenshots'],
              ['reviews', `Live Reviews & Wedges (${liveReviews.length})`],
              ['ads', `Meta Ads (${app.adsCount})`],
              ['competitors', `Competitors (${competitors.length})`],
              ['versions', `Versions (${app.versions.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`shrink-0 px-4 py-1.5 rounded-[5px] text-[13px] font-medium transition-colors cursor-pointer ${
                activeTab === key
                  ? 'bg-snow text-obsidian font-semibold'
                  : 'bg-card-sub border border-hair text-bone hover:text-snow'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Interactive Hoverable Confidence Chart */}
              <div className="lg:col-span-8">
                <InteractiveChart app={app} />
              </div>

              {/* Signals, Wedges & IAP */}
              <div className="lg:col-span-4 space-y-4">
                {synthesis && synthesis.builderWedges.length > 0 && (
                  <div className="rounded-[6px] bg-emerald-500/[0.07] border border-emerald-500/25 p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11.5px] uppercase tracking-wider text-gain font-semibold">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Builder Wedge (from Live Reviews)</span>
                    </div>
                    <p className="text-[13px] text-snow leading-relaxed">
                      {synthesis.builderWedges[0]}
                    </p>
                  </div>
                )}

                {app.ratingHistogram && (
                  <div className="rounded-[6px] bg-card-sub border border-hair p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11.5px] uppercase tracking-wider text-ash font-semibold">
                      <span>Verified Store Histogram</span>
                      <span className="font-mono-num text-gain text-[10.5px]">Live Store</span>
                    </div>
                    {(() => {
                      const totalH = Math.max(
                        1,
                        (app.ratingHistogram[1] || 0) +
                          (app.ratingHistogram[2] || 0) +
                          (app.ratingHistogram[3] || 0) +
                          (app.ratingHistogram[4] || 0) +
                          (app.ratingHistogram[5] || 0)
                      );
                      return ([5, 4, 3, 2, 1] as const).map((star) => {
                        const c = app.ratingHistogram?.[star] || 0;
                        const pct = Math.round((c / totalH) * 100);
                        return (
                          <div key={star} className="flex items-center gap-2 text-[11.5px] font-mono-num">
                            <span className="w-5 text-bone">{star}★</span>
                            <div className="flex-1 h-1.5 rounded-[3px] bg-obsidian overflow-hidden">
                              <div
                                style={{ width: `${pct}%` }}
                                className={`h-full ${
                                  star >= 4 ? 'bg-gain' : star === 3 ? 'bg-amber' : 'bg-loss'
                                }`}
                              />
                            </div>
                            <span className="w-14 text-right text-ash">{c.toLocaleString()}</span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}

                <div className="rounded-[6px] bg-card-sub border border-hair p-4">
                  <div className="flex items-center gap-2 text-[11.5px] uppercase tracking-wider text-ash font-semibold mb-2.5">
                    <Tag className="w-3.5 h-3.5 text-amber" />
                    <span>IAP Pricing Architecture</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 font-mono-num text-[12px] text-bone">
                    {app.iapTiers.slice(0, 5).map((tier) => (
                      <div
                        key={tier}
                        className="px-2.5 py-1.5 rounded-lg bg-obsidian border border-hair truncate"
                      >
                        {tier}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[6px] bg-card-sub border border-hair p-4">
                  <div className="flex items-center gap-2 text-[11.5px] uppercase tracking-wider text-ash font-semibold mb-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-gain" />
                    <span>Signals Read</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {app.signals.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-[5px] bg-obsidian border border-hair font-mono-num text-[11px] text-bone"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Titanium iPhone Frame Screenshot Gallery + Lightbox */}
            <PhoneShowcase app={app} />

            {/* Store Description */}
            <div className="rounded-[6px] bg-card-sub border border-hair p-5">
              <div className="flex items-center gap-2 text-[12px] text-ash mb-2">
                <Globe className="w-3.5 h-3.5" />
                <span>App Store Listing Copy (`en-US`)</span>
              </div>
              <p className="text-[13.5px] text-bone leading-relaxed whitespace-pre-line max-h-[240px] overflow-y-auto pr-2">
                {app.description}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE CUSTOMER REVIEWS & BUILDER WEDGES */}
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            {/* On-Device Neural Sentiment Classifier (@huggingface/transformers) */}
            <div className="rounded-[6px] bg-card-sub border border-hair p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-gain" />
                    <span className="font-head font-semibold text-snow text-[14px]">
                      On-Device Neural Review Sentiment Audit (Hugging Face Transformers.js)
                    </span>
                    <span className="px-2 py-0.5 rounded-[4px] bg-obsidian border border-hair font-mono-num text-[10.5px] text-bone">
                      DistilBERT SST-2 · WebGPU / WASM
                    </span>
                  </div>
                  <p className="text-[12.5px] text-ash">
                    Runs <code className="font-mono-num">@huggingface/transformers</code> directly in your browser across live {app.platform === 'android' ? 'Google Play' : 'App Store'} customer reviews to score polarity confidence and flag hidden churn in 4★–5★ reviews.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={neuralRunning || liveReviews.length === 0}
                  onClick={async () => {
                    setNeuralRunning(true);
                    try {
                      const summary = await runTransformersReviewAudit(liveReviews, (msg) =>
                        setNeuralStatus(msg)
                      );
                      setNeuralAudit(summary);
                      setNeuralStatus(null);
                    } catch (err) {
                      setNeuralStatus(
                        `Transformers.js error: ${err instanceof Error ? err.message : 'Model load blocked'}`
                      );
                    } finally {
                      setNeuralRunning(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] bg-gain text-obsidian text-[12.5px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
                >
                  {neuralRunning ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {neuralRunning
                      ? 'Running Neural Inference…'
                      : neuralAudit
                      ? 'Re-Run Transformers.js Audit'
                      : `Classify ${Math.min(16, liveReviews.length)} Live Reviews`}
                  </span>
                </button>
              </div>

              {neuralStatus && (
                <div className="font-mono-num text-[11.5px] text-gain">{neuralStatus}</div>
              )}

              {neuralAudit && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="rounded-[5px] bg-obsidian border border-hair p-3">
                    <div className="font-mono-num text-[10.5px] uppercase text-ash">Neural Polarity</div>
                    <div className="font-mono-num text-[16px] font-semibold text-gain mt-0.5">
                      {neuralAudit.positiveCount} POS / {neuralAudit.negativeCount} NEG
                    </div>
                  </div>
                  <div className="rounded-[5px] bg-obsidian border border-hair p-3">
                    <div className="font-mono-num text-[10.5px] uppercase text-ash">Avg Confidence</div>
                    <div className="font-mono-num text-[16px] font-semibold text-snow mt-0.5">
                      {neuralAudit.avgConfidencePct}%
                    </div>
                  </div>
                  <div className="rounded-[5px] bg-obsidian border border-hair p-3">
                    <div className="font-mono-num text-[10.5px] uppercase text-ash">Hidden Churn (4–5★ NEG)</div>
                    <div className="font-mono-num text-[16px] font-semibold text-amber mt-0.5">
                      {neuralAudit.hiddenChurnCount} flagged
                    </div>
                  </div>
                  <div className="rounded-[5px] bg-obsidian border border-hair p-3">
                    <div className="font-mono-num text-[10.5px] uppercase text-ash">Runtime &amp; Latency</div>
                    <div className="font-mono-num text-[16px] font-semibold text-snow mt-0.5">
                      {neuralAudit.backend.toUpperCase()} · {neuralAudit.inferenceMs}ms
                    </div>
                  </div>
                </div>
              )}
            </div>

            {synthesis && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Rating Breakdown Bars */}
                <div className="lg:col-span-5 rounded-[6px] bg-card-sub border border-hair p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] uppercase tracking-wider text-ash font-semibold">
                      Recent Sample ({synthesis.totalSampled} reviews)
                    </span>
                    <span className="px-2 py-0.5 rounded-[5px] bg-emerald-500/15 font-mono-num text-[10.5px] text-gain">
                      {synthesis.source === 'apple-rss-live'
                        ? '● Live Apple RSS'
                        : synthesis.source === 'google-play-live'
                        ? '● Live Google Play'
                        : 'Modeled'}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {([5, 4, 3, 2, 1] as const).map((star) => {
                      const count = synthesis.starCounts[star] || 0;
                      const pct = Math.round((count / Math.max(1, synthesis.totalSampled)) * 100);
                      return (
                        <div key={star} className="flex items-center gap-2.5 text-[12px]">
                          <span className="font-mono-num w-6 text-bone">{star}★</span>
                          <div className="flex-1 h-2 rounded-[5px] bg-obsidian overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className={`h-full rounded-[5px] ${
                                star >= 4 ? 'bg-gain' : star === 3 ? 'bg-amber' : 'bg-loss'
                              }`}
                            />
                          </div>
                          <span className="font-mono-num w-9 text-right text-ash">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Extracted Themes & Builder Wedges */}
                <div className="lg:col-span-7 rounded-[6px] bg-card-sub border border-hair p-5 space-y-4">
                  <div>
                    <div className="text-[12px] uppercase tracking-wider text-ash font-semibold mb-2">
                      Recurring Praise vs. Friction Clusters
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {synthesis.topThemes.map((th) => (
                        <span
                          key={th.tag}
                          className={`px-3 py-1 rounded-[5px] text-[12px] font-medium border ${
                            th.kind === 'friction'
                              ? 'bg-red-500/12 border-red-400/30 text-loss'
                              : 'bg-emerald-500/12 border-emerald-400/30 text-gain'
                          }`}
                        >
                          {th.tag} ({th.count})
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[12px] uppercase tracking-wider text-gain font-semibold">
                      Actionable Competitor Wedges
                    </div>
                    <ul className="space-y-1.5 text-[13px] text-snow">
                      {synthesis.builderWedges.map((w) => (
                        <li key={w} className="flex items-start gap-2">
                          <span className="text-gain mt-0.5">→</span>
                          <span>{w}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Sentiment Filter Pills */}
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-[5px] bg-card-sub border border-hair">
                {(
                  [
                    ['all', `All (${liveReviews.length})`],
                    [
                      'pain-point',
                      `1–3★ Pain Points (${liveReviews.filter((r) => r.rating <= 3).length})`,
                    ],
                    ['positive', `4–5★ Praise (${liveReviews.filter((r) => r.rating >= 4).length})`],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setReviewFilter(k)}
                    className={`px-3.5 py-1 rounded-[5px] text-[12.5px] font-medium cursor-pointer ${
                      reviewFilter === k ? 'bg-snow text-obsidian font-semibold' : 'text-bone'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Review Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-[6px] bg-card-sub border border-hair p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-[12px] mb-2">
                      <span className="text-amber font-mono-num tracking-tight">
                        {'★'.repeat(rev.rating)}
                        <span className="text-ash/45">{'☆'.repeat(5 - rev.rating)}</span>
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {rev.version && (
                          <span className="font-mono-num text-[11px] text-ash">v{rev.version}</span>
                        )}
                        {neuralAudit?.byReviewId[rev.id] && (
                          <span
                            className={`px-2 py-0.5 rounded-[5px] font-mono-num text-[10px] font-semibold border ${
                              neuralAudit.byReviewId[rev.id].starMismatch
                                ? 'bg-amber/15 border-amber/40 text-amber'
                                : neuralAudit.byReviewId[rev.id].label === 'POSITIVE'
                                ? 'bg-emerald-500/15 border-emerald-500/35 text-gain'
                                : 'bg-red-500/15 border-red-500/35 text-loss'
                            }`}
                          >
                            AI {neuralAudit.byReviewId[rev.id].label} ·{' '}
                            {neuralAudit.byReviewId[rev.id].confidencePct}%
                            {neuralAudit.byReviewId[rev.id].starMismatch ? ' (Churn Risk)' : ''}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-[5px] text-[10.5px] font-medium ${
                            rev.sentiment === 'positive'
                              ? 'bg-emerald-500/15 text-gain'
                              : rev.sentiment === 'pain-point'
                              ? 'bg-red-500/15 text-loss'
                              : 'bg-amber/15 text-amber'
                          }`}
                        >
                          {rev.sentiment}
                        </span>
                      </div>
                    </div>

                    <div className="font-head font-semibold text-snow text-[14.5px] mb-1">
                      {rev.title}
                    </div>
                    <p className="text-[13px] text-bone leading-relaxed line-clamp-5">{rev.body}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hair text-[11.5px] text-ash">
                    <span>
                      @{rev.author} · {rev.date}
                    </span>
                    {rev.tags && rev.tags.length > 0 && (
                      <div className="flex gap-1">
                        {rev.tags.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.2 rounded bg-obsidian border border-hair text-[10.5px] text-bone"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: META ADS */}
        {activeTab === 'ads' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {app.ads.map((ad) => (
              <div
                key={ad.id}
                className="rounded-[6px] bg-card-sub/55 border border-hair overflow-hidden flex flex-col justify-between"
              >
                <div
                  style={{ borderTop: `3px solid ${ad.accentFrom}` }}
                  className="p-4 min-h-[165px] bg-card-sub flex flex-col justify-between border-b border-hair"
                >
                  <div className="flex items-center justify-between font-mono-num text-[10.5px]">
                    <span className="px-2 py-0.5 rounded-[3px] bg-gain/15 text-gain font-semibold">
                      LIVE {ad.runningDays}D
                    </span>
                    <span className="px-2 py-0.5 rounded-[3px] bg-graphite border border-hair text-bone">
                      {ad.format} · {ad.aspectRatio}
                    </span>
                  </div>
                  <p className="font-editorial text-[21px] leading-snug text-snow my-3">
                    “{ad.hookText}”
                  </p>
                  <span className="font-mono-num text-[11px] text-ash">
                    Est. impressions: {ad.impressionsBand}
                  </span>
                </div>
                <div className="p-4 bg-graphite space-y-2">
                  <p className="text-[13px] text-bone">{ad.bodyCopy}</p>
                  <div className="pt-1 font-mono-num text-[11.5px] font-semibold text-vermilion">
                    CTA: {ad.ctaLabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: COMPETITORS */}
        {activeTab === 'competitors' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Link
                to={`/compare?ids=${[app.id, ...competitors.slice(0, 2).map((c) => c.id)].join(',')}`}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[5px] bg-snow text-obsidian text-[12.5px] font-semibold"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Compare Top 3 Side-by-Side</span>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {competitors.map((comp) => (
                <div
                  key={comp.id}
                  className="rounded-[6px] bg-card-sub border border-hair p-4 flex items-center justify-between gap-4 hover:border-hair-strong transition-colors"
                >
                  <Link
                    to={`/apps/${comp.platform}/${comp.id}`}
                    className="flex items-center gap-3.5 min-w-0 flex-1"
                  >
                    <img src={comp.icon} alt={comp.name} className="w-12 h-12 rounded-[6px] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-head font-semibold text-snow hover:underline truncate">
                        {comp.name}
                      </div>
                      <div className="text-[12px] text-ash truncate">{comp.developer}</div>
                    </div>
                  </Link>
                  <div className="text-right shrink-0 space-y-1">
                    <div className="font-mono-num text-[13px] font-semibold text-snow">
                      {comp.revenueRangeLabel}
                    </div>
                    <Link
                      to={`/compare?ids=${app.id},${comp.id}`}
                      className="inline-block font-mono-num text-[11.5px] text-vermilion font-semibold hover:underline"
                    >
                      vs. {app.name.split(':')[0].split('–')[0]} →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: VERSIONS */}
        {activeTab === 'versions' && (
          <div className="space-y-2.5">
            {app.versions.map((v, idx) => (
              <div
                key={`${v.version}-${idx}`}
                className="rounded-[6px] bg-card-sub border border-hair px-4 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <Layers className="w-4 h-4 text-ash shrink-0 mt-1" />
                  <div>
                    <div className="font-mono-num font-semibold text-snow">v{v.version}</div>
                    <p className="text-[13px] text-bone mt-0.5 whitespace-pre-line">{v.notes}</p>
                  </div>
                </div>
                <span className="font-mono-num text-[12px] text-ash shrink-0">{v.date}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pro Export Gate Prompt Modal */}
      {upgradePromptOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setUpgradePromptOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[6px] bg-graphite border border-hair-strong p-6 space-y-4 shadow-2xl"
          >
            <div className="font-mono-num text-[10.5px] uppercase tracking-wider text-vermilion font-semibold">
              Desk Pro Feature
            </div>
            <h3 className="font-editorial text-3xl text-snow">
              Unlock Investor &amp; Builder Teardown Exports
            </h3>
            <p className="text-[13.5px] text-bone leading-relaxed">
              Exporting full Markdown intelligence briefs (revenue confidence bands, IAP pricing ladders, Meta ad hooks, and live RSS review wedges) is included in <strong>Desk Pro</strong> and <strong>Research Team</strong>.
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              <Link
                to="/upgrade?plan=pro"
                className="flex-1 text-center py-2.5 rounded-[5px] bg-vermilion text-white text-[13px] font-semibold hover:opacity-95"
              >
                Start $1 7-Day Trial →
              </Link>
              <button
                type="button"
                onClick={() => setUpgradePromptOpen(false)}
                className="px-4 py-2.5 rounded-[5px] bg-card-sub border border-hair text-[12.5px] font-medium text-bone hover:text-snow cursor-pointer"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
