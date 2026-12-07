import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  Loader2,
  Newspaper,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import type { OpportunityReport } from '../../server/marketSignalsService';
import { useDocumentSeo } from '../utils/seoAndAnalytics';

const PRESET_IDEAS = [
  'AI Travel Planner',
  'Scrollable Bible Study',
  'GLP-1 Shot Tracker',
  'Camino Trail Guide',
  'Zero-Based Budget',
  'Lecture AI Note Taker',
];

type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY';

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$',
  JPY: '¥',
};

function formatConvertedMoney(usdAmount: number, currency: CurrencyCode, rate: number): string {
  const val = usdAmount * rate;
  const sym = CURRENCY_SYMBOLS[currency];
  if (val >= 1_000_000) return `${sym}${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${sym}${Math.round(val / 1_000)}K`;
  return `${sym}${Math.round(val)}`;
}

export const OpportunityFinderPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || 'AI Travel Planner';

  useDocumentSeo({
    title: 'AI App Opportunity Finder, ASO Keyword Scorer & Market Signals | AppLedger',
    description:
      'Discover underserved iOS & Android app niches with live store competition, ASO keyword difficulty, Wikimedia demand curves, Hacker News trends, and Frankfurter currency intelligence.',
    canonicalPath: '/opportunities',
  });

  const [input, setInput] = useState(initialQuery);
  const [report, setReport] = useState<OpportunityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');

  const runAnalysis = async (q: string) => {
    const clean = q.trim() || 'AI Travel Planner';
    setLoading(true);
    setSearchParams({ q: clean });
    try {
      const res = await fetch(`/api/v1/opportunities/analyze?q=${encodeURIComponent(clean)}`);
      if (res.ok) {
        setReport(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis(initialQuery);
  }, []);

  const rate = report?.signals.fx.rates[currency] || 1;
  const convertedRevRange = report
    ? `Est. ${formatConvertedMoney(
        report.revenuePotentialLowUsd,
        currency,
        rate
      )} – ${formatConvertedMoney(report.revenuePotentialHighUsd, currency, rate)}/mo`
    : '—';

  const convertedSubPrice = report
    ? currency === 'JPY'
      ? `¥${Math.round((report.suggestedSubscriptionUsd * rate) / 10) * 10}/mo`
      : `${CURRENCY_SYMBOLS[currency]}${(
          Math.floor(report.suggestedSubscriptionUsd * rate) + 0.99
        ).toFixed(2)}/mo`
    : '—';

  return (
    <div className="space-y-7 pt-2">
      {/* Header & Search */}
      <div className="flashy-banner rounded-[8px] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-gain">
              <span className="w-2 h-2 rounded-full bg-gain animate-ping" />
              <span>AI APP OPPORTUNITY FINDER · ASO KEYWORD SCORER · IDEA VALIDATOR</span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-[44px] text-snow">
              What app should you <span className="flashy-gradient-text italic pr-1">build next?</span>
            </h1>
            <p className="text-[13.5px] text-bone leading-relaxed">
              Combines live <code className="font-mono-num text-snow">app-store-scraper</code> (iOS) +{' '}
              <code className="font-mono-num text-snow">google-play-scraper</code> (Android) competitors &amp; 1★–3★ customer complaints with{' '}
              <strong>Wikimedia Pageviews</strong>, <strong>Hacker News</strong>, <strong>GitHub</strong>,{' '}
              <strong>GDELT News</strong>, <strong>World Bank PPP</strong>, and <strong>Frankfurter ECB</strong> currency rates.
            </p>
          </div>

          {/* Live Frankfurter FX Currency Toggle */}
          <div className="space-y-1">
            <div className="font-mono-num text-[10px] uppercase text-ash text-right">
              Frankfurter Live FX ({report?.signals.fx.date || 'ECB'})
            </div>
            <div className="inline-flex p-0.5 rounded-[5px] bg-card-sub border border-hair">
              {(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'] as CurrencyCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`px-2.5 py-1 rounded-[4px] font-mono-num text-[11.5px] font-semibold cursor-pointer ${
                    currency === c ? 'bg-snow text-obsidian' : 'text-bone hover:text-snow'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flashy-beam-wrap">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAnalysis(input);
            }}
            className="flashy-beam-inner flex flex-wrap sm:flex-nowrap items-center gap-2 pl-4 pr-2 py-1.5"
          >
            <Search className="w-4 h-4 text-vermilion shrink-0" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter any app idea, niche, or keyword (e.g. AI Travel Planner, Fasting Tracker, ADHD Planner)..."
              className="flex-1 bg-transparent text-[14px] text-snow placeholder:text-ash focus:outline-none py-1"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn-flashy inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] text-[13px] font-semibold cursor-pointer disabled:opacity-60"
            >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{loading ? 'Scoring Niche…' : 'Validate Opportunity'}</span>
          </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-[11px] uppercase text-ash">Quick ideas:</span>
          {PRESET_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => {
                setInput(idea);
                runAnalysis(idea);
              }}
              className={`px-3 py-1 rounded-[4px] border text-[12px] cursor-pointer transition-colors ${
                report?.query.toLowerCase() === idea.toLowerCase()
                  ? 'bg-gain/15 border-gain/40 text-gain font-semibold'
                  : 'bg-card-sub border-hair text-bone hover:text-snow'
              }`}
            >
              {idea}
            </button>
          ))}
        </div>
      </div>

      {loading && !report ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-bone">
          <Loader2 className="w-7 h-7 animate-spin text-gain" />
          <p className="text-[14px]">
            Querying Apple App Store, Google Play, Wikimedia Pageviews, Hacker News, GitHub &amp; Frankfurter FX…
          </p>
        </div>
      ) : report ? (
        <>
          {/* Section 8 Opportunity Score Card (Matches PDF Page 5!) */}
          <div className="rounded-[6px] bg-graphite border border-hair p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-hair">
              <div>
                <div className="font-mono-num text-[11px] uppercase tracking-wider text-ash">
                  LIVE OPPORTUNITY DOSSIER · {report.confidenceLevel.toUpperCase()}
                </div>
                <h2 className="font-editorial text-3xl sm:text-4xl text-snow mt-0.5">
                  {report.query}
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="font-mono-num text-[11px] uppercase text-ash">
                    Market Saturation
                  </div>
                  <div className="font-mono-num text-xl font-semibold text-amber">
                    {report.saturationScore} / 100
                  </div>
                </div>
                <div className="px-4 py-2.5 rounded-[6px] bg-emerald-500/15 border border-emerald-500/35 text-right">
                  <div className="font-mono-num text-[10.5px] uppercase text-gain font-semibold">
                    Opportunity Score
                  </div>
                  <div className="font-mono-num text-3xl font-bold text-gain">
                    {report.opportunityScore} / 100
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Column Opportunity Table (Search Demand | Competition | Revenue Potential | Suggested Subscription) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-[5px] bg-card-sub border border-hair p-4">
                <div className="font-mono-num text-[11px] uppercase text-ash">Search Demand</div>
                <div className="font-head text-2xl font-bold text-snow mt-1">
                  {report.searchDemand}
                </div>
                <div className="font-mono-num text-[11.5px] text-bone mt-1">
                  {report.asoKeywords.length} live store autocomplete hints
                </div>
              </div>

              <div className="rounded-[5px] bg-card-sub border border-hair p-4">
                <div className="font-mono-num text-[11px] uppercase text-ash">Competition</div>
                <div className="font-head text-2xl font-bold text-snow mt-1">
                  {report.competitionLevel}
                </div>
                <div className="font-mono-num text-[11.5px] text-bone mt-1">
                  Saturation {report.saturationScore}/100 across iOS &amp; Play
                </div>
              </div>

              <div className="rounded-[5px] bg-card-sub border border-hair p-4">
                <div className="font-mono-num text-[11px] uppercase text-ash">
                  Challenger Revenue Potential
                </div>
                <div className="font-mono-num text-xl font-bold text-gain mt-1">
                  {convertedRevRange}
                </div>
                <div className="font-mono-num text-[10.5px] text-amber mt-1">
                  Modeled estimate · Not actual earnings
                </div>
              </div>

              <div className="rounded-[5px] bg-card-sub border border-hair p-4">
                <div className="font-mono-num text-[11px] uppercase text-ash">
                  Suggested Subscription
                </div>
                <div className="font-mono-num text-2xl font-bold text-snow mt-1">
                  {convertedSubPrice}
                </div>
                <div className="font-mono-num text-[11.5px] text-bone mt-1">
                  {currency === 'USD' ? report.suggestedSubscriptionLabel : `Base ${report.suggestedSubscriptionLabel}`}
                </div>
              </div>
            </div>

            {/* Potential Missing Features + 6 Builder Answers */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
              <div className="lg:col-span-6 rounded-[5px] bg-card-sub border border-hair p-5 space-y-3">
                <div className="font-mono-num text-[11.5px] uppercase tracking-wider text-gain font-semibold">
                  Potential Missing Features (Synthesized from 1★–3★ Competitor Reviews)
                </div>
                <ul className="space-y-2 text-[13.5px] text-snow">
                  {report.missingFeatures.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-gain shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-6 rounded-[5px] bg-card-sub border border-hair p-5 space-y-2.5 text-[13px]">
                <div className="font-mono-num text-[11.5px] uppercase tracking-wider text-vermilion font-semibold">
                  Founder &amp; Investor Decision Brief
                </div>
                <div>
                  <strong className="text-snow">What to build:</strong>{' '}
                  <span className="text-bone">{report.builderQuestions.whatToBuild}</span>
                </div>
                <div>
                  <strong className="text-snow">Market competitiveness:</strong>{' '}
                  <span className="text-bone">{report.builderQuestions.howCompetitive}</span>
                </div>
                <div>
                  <strong className="text-snow">Top user complaint:</strong>{' '}
                  <span className="text-bone">{report.builderQuestions.customerComplaints}</span>
                </div>
                <div>
                  <strong className="text-snow">Go-to-market playbook:</strong>{' '}
                  <span className="text-bone">{report.builderQuestions.marketingPlaybook}</span>
                </div>
              </div>
            </div>

            <div className="rounded-[5px] bg-obsidian border border-hair px-4 py-2.5 text-[11.5px] text-ash">
              <strong className="text-bone">Methodology &amp; Confidence Disclosure:</strong>{' '}
              {report.methodologyNote}
            </div>
          </div>

          {/* ASO Keyword Finder + Live Dual-Market Incumbents */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-[6px] bg-graphite border border-hair p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono-num text-[10.5px] uppercase text-gain font-semibold">
                    ASO Keyword Finder
                  </div>
                  <h3 className="font-editorial text-2xl text-snow">
                    Live Store Autocomplete &amp; Difficulty
                  </h3>
                </div>
                <Compass className="w-5 h-5 text-gain" />
              </div>

              <div className="divide-y divide-hair text-[12.5px]">
                {report.asoKeywords.map((kw) => (
                  <div key={kw.keyword} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setInput(kw.keyword);
                          runAnalysis(kw.keyword);
                        }}
                        className="font-semibold text-snow hover:underline text-left truncate cursor-pointer"
                      >
                        {kw.keyword}
                      </button>
                      <div className="font-mono-num text-[10.5px] text-ash">
                        Demand: {kw.demandLabel} · {kw.opportunityTag}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-[4px] font-mono-num text-[11px] font-semibold ${
                        kw.difficultyScore <= 42
                          ? 'bg-emerald-500/15 text-gain'
                          : kw.difficultyScore <= 65
                          ? 'bg-amber/15 text-amber'
                          : 'bg-red-500/15 text-loss'
                      }`}
                    >
                      KD {kw.difficultyScore}/100
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-[6px] bg-graphite border border-hair p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono-num text-[10.5px] uppercase text-vermilion font-semibold">
                    Live Dual-Market Competitors
                  </div>
                  <h3 className="font-editorial text-2xl text-snow">
                    Active iOS App Store &amp; Google Play Incumbents
                  </h3>
                </div>
                {report.incumbents.length >= 2 && (
                  <Link
                    to={`/compare?ids=${report.incumbents
                      .slice(0, 3)
                      .map((a) => a.id)
                      .join(',')}`}
                    className="font-mono-num text-[11.5px] text-gain font-semibold hover:underline"
                  >
                    Compare Top 3 →
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {report.incumbents.slice(0, 6).map((app) => (
                  <Link
                    key={`${app.platform}:${app.id}`}
                    to={`/apps/${app.platform}/${encodeURIComponent(app.id)}`}
                    className="rounded-[5px] bg-card-sub border border-hair p-3.5 flex items-center gap-3 hover:border-hair-strong transition-colors"
                  >
                    <img
                      src={app.icon}
                      alt={app.name}
                      className="w-11 h-11 rounded-[8px] object-cover shrink-0 border border-hair"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.2 rounded font-mono-num text-[9.5px] font-bold uppercase ${
                            app.platform === 'android'
                              ? 'bg-emerald-500/15 text-gain'
                              : 'bg-snow/10 text-snow'
                          }`}
                        >
                          {app.platform}
                        </span>
                        <span className="font-semibold text-[13px] text-snow truncate">
                          {app.name}
                        </span>
                      </div>
                      <div className="text-[11.5px] text-ash truncate">{app.developer}</div>
                      <div className="flex items-center justify-between font-mono-num text-[11px] mt-1">
                        <span className="text-amber inline-flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber" />
                          {app.rating.toFixed(2)} ({app.ratingCount.toLocaleString()})
                        </span>
                        <span className="text-gain font-semibold">
                          {formatConvertedMoney(app.revenueMid, currency, rate)}/mo est.
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Public Market Demand Signals: Wikimedia Pageviews + Hacker News + GitHub + GDELT */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Wikimedia Pageviews */}
            <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-[11px] uppercase text-gain font-semibold">
                  Wikimedia Pageviews (30d)
                </span>
                <TrendingUp className="w-4 h-4 text-gain" />
              </div>
              {report.signals.wikimedia.articleTitle ? (
                <>
                  <div>
                    <div className="font-head text-lg font-semibold text-snow">
                      {report.signals.wikimedia.articleTitle}
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="font-mono-num text-2xl font-bold text-snow">
                        {report.signals.wikimedia.views30d.toLocaleString()}
                      </span>
                      <span
                        className={`font-mono-num text-[12px] font-semibold ${
                          report.signals.wikimedia.momentum7dPct >= 0 ? 'text-gain' : 'text-loss'
                        }`}
                      >
                        {report.signals.wikimedia.momentum7dPct >= 0 ? '+' : ''}
                        {report.signals.wikimedia.momentum7dPct}% 7d trend
                      </span>
                    </div>
                  </div>
                  {report.signals.wikimedia.dailyViews.length > 0 && (
                    <div className="flex items-end gap-1 h-14 pt-2">
                      {(() => {
                        const maxV = Math.max(1, ...report.signals.wikimedia.dailyViews);
                        return report.signals.wikimedia.dailyViews.map((v, i) => (
                          <div
                            key={i}
                            style={{ height: `${Math.max(10, Math.round((v / maxV) * 100))}%` }}
                            className="flex-1 bg-gain/60 rounded-t-[2px]"
                            title={`${v.toLocaleString()} views`}
                          />
                        ));
                      })()}
                    </div>
                  )}
                  {report.signals.wikimedia.articleUrl && (
                    <a
                      href={report.signals.wikimedia.articleUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono-num text-[11px] text-bone hover:text-snow"
                    >
                      <span>Wikipedia topic signal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </>
              ) : (
                <p className="text-[12.5px] text-ash">
                  Emerging long-tail niche — no single dominant Wikipedia entity yet.
                </p>
              )}
            </div>

            {/* Hacker News Startup Pulse */}
            <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-[11px] uppercase text-amber font-semibold">
                  Hacker News Startup Pulse
                </span>
                <Newspaper className="w-4 h-4 text-amber" />
              </div>
              {report.signals.hackerNews.length === 0 ? (
                <p className="text-[12.5px] text-ash">No recent Hacker News threads matched.</p>
              ) : (
                <ul className="divide-y divide-hair text-[12px]">
                  {report.signals.hackerNews.slice(0, 4).map((st) => (
                    <li key={st.id} className="py-2 space-y-0.5">
                      <a
                        href={st.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-snow hover:underline line-clamp-1"
                      >
                        {st.title}
                      </a>
                      <div className="font-mono-num text-[10.5px] text-ash">
                        {st.points} pts · {st.comments} comments · {st.createdAt}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* GitHub Open-Source & GDELT News */}
            <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-[11px] uppercase text-snow font-semibold">
                  GitHub &amp; Global News Signals
                </span>
                <Globe className="w-4 h-4 text-bone" />
              </div>
              {report.signals.githubRepos.length === 0 && report.signals.news.length === 0 ? (
                <p className="text-[12.5px] text-ash">
                  Low open-source crowding — greenfield commercial app opportunity.
                </p>
              ) : (
                <ul className="divide-y divide-hair text-[12px]">
                  {report.signals.githubRepos.slice(0, 3).map((repo) => (
                    <li key={repo.fullName} className="py-2 space-y-0.5">
                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono-num font-semibold text-gain hover:underline line-clamp-1"
                      >
                        {repo.fullName} (★ {repo.stars.toLocaleString()})
                      </a>
                      <div className="text-[11px] text-bone line-clamp-1">{repo.description}</div>
                    </li>
                  ))}
                  {report.signals.news.slice(0, 2).map((n) => (
                    <li key={n.url} className="py-2 space-y-0.5">
                      <a
                        href={n.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-snow hover:underline line-clamp-1"
                      >
                        {n.title}
                      </a>
                      <div className="font-mono-num text-[10.5px] text-ash">
                        GDELT · {n.domain} · {n.seenDate}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Country Opportunity & PPP Localization Matrix (World Bank + Frankfurter) */}
          <div className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono-num text-[11px] uppercase tracking-wider text-gain font-semibold">
                  COUNTRY OPPORTUNITY MAP · WORLD BANK GDP + FRANKFURTER ECB FX
                </div>
                <h3 className="font-editorial text-2xl text-snow">
                  International StoreKit &amp; Play Billing Localization Matrix
                </h3>
              </div>
              <span className="font-mono-num text-[11px] text-ash">
                Base US Tier: ${report.suggestedSubscriptionUsd.toFixed(2)}/mo
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-hair font-mono-num text-[11px] uppercase text-ash">
                    <th className="py-2.5 pr-3">Market</th>
                    <th className="py-2.5 px-3">Currency</th>
                    <th className="py-2.5 px-3 text-right">GDP / Capita (World Bank)</th>
                    <th className="py-2.5 px-3 text-right">Suggested Localized IAP</th>
                    <th className="py-2.5 pl-3 text-right">Monetization Strategy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hair font-mono-num">
                  {report.signals.countries.map((c) => (
                    <tr key={c.countryCode}>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-snow">
                        {c.countryName} ({c.countryCode})
                      </td>
                      <td className="py-2.5 px-3 text-bone">{c.currency}</td>
                      <td className="py-2.5 px-3 text-right text-bone">
                        ${c.gdpPerCapitaUsd.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-gain">
                        {c.localizedMonthlyPrice}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-[11px] text-bone">
                        {c.purchasingPowerTier}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}

      {/* Active Free API & Open-Source Integration Status Ledger */}
      <div className="rounded-[6px] bg-graphite border border-hair p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-mono-num text-[11px] uppercase tracking-wider text-gain font-semibold inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>APPLEDGER.US ACTIVE FREE API &amp; OPEN-SOURCE STACK</span>
            </div>
            <h3 className="font-editorial text-2xl text-snow mt-0.5">
              Verified Production Data Connectors ($0 Licensing Cost)
            </h3>
          </div>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1 font-mono-num text-[12px] text-vermilion font-semibold hover:underline"
          >
            <span>Inngest Pipelines &amp; Funnel</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[12px]">
          {[
            ['facundoolano/app-store-scraper', 'Live iOS search, ratings histograms, Apple RSS reviews & similar apps'],
            ['facundoolano/google-play-scraper', 'Live Android search, exact installs, oCPfdb reviews & top charts'],
            ['Apple iTunes & RSS Marketing Tools', 'Browser-direct ACAO:* fallback & US Top Free/Paid/Grossing feeds'],
            ['huggingface/transformers.js', 'On-device WebGPU/WASM DistilBERT neural review sentiment & churn audit'],
            ['vercel/satori', 'Dynamic 1200×630 OpenGraph & LinkedIn SVG/PNG social report cards'],
            ['inngest/inngest-js', 'Durable multi-step chart sync & dossier hydration workflows (/api/inngest)'],
            ['Wikimedia Pageviews API', '30-day public Wikipedia brand & topic search interest curves'],
            ['Frankfurter + World Bank APIs', 'Live ECB currency conversion & PPP localized subscription pricing'],
            ['Hacker News + GitHub + GDELT APIs', 'Live founder threads, open-source repo stars & global news signals'],
          ].map(([name, desc]) => (
            <div key={name} className="rounded-[5px] bg-card-sub border border-hair p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num font-semibold text-snow text-[11.5px]">{name}</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 font-mono-num text-[10px] text-gain font-semibold">
                  LIVE
                </span>
              </div>
              <p className="text-bone text-[11.5px] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
