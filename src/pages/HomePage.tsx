import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, GitCompare, Loader2, Search, ShieldCheck, Star } from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { AppRecord, NicheStatus } from '../types/appmonkey';
import { formatUsd } from '../utils/format';
import { useDocumentSeo } from '../utils/seoAndAnalytics';
import { MarketMapSection } from '../components/MarketMapSection';
import { AdShowcaseSection } from '../components/AdShowcaseSection';
import { UnderTheHoodSection } from '../components/UnderTheHoodSection';
import { McpConnectSection } from '../components/McpConnectSection';

function stampForNiche(status: NicheStatus): { label: string; cls: string } {
  if (status === 'EARLY GAP') {
    return {
      label: 'OPEN WEDGE',
      cls: 'bg-vermilion/12 text-vermilion border-vermilion/30',
    };
  }
  if (status === 'BEATABLE LEADERS') {
    return {
      label: 'CONTESTABLE',
      cls: 'bg-gain/12 text-gain border-gain/30',
    };
  }
  return {
    label: 'CONCENTRATED',
    cls: 'bg-card-sub text-ash border-hair',
  };
}

const FIVE_VERIFIED_REPORT_IDS = [
  '6756558351', // Scroll The Bible
  '1528595748', // Finch: Self-Care Pet
  '1459319842', // Monarch: Budget & Track Money
  '6499510249', // Shotsy GLP-1 Tracker
  '6479320349', // Coconote - AI Note Taker
];

export const HomePage: React.FC = () => {
  useDocumentSeo({
    title: 'AppLedger — Mobile App Revenue Estimates, Downloads & App Store Reviews',
    description:
      'Independent mobile app revenue and download estimates (modeled confidence bands, not actual earnings), verified iOS App Store customer review teardowns, and Meta ad longevity archives.',
    canonicalPath: '/',
  });

  const { apps, niches, categories, searchApps } = useAppMonkey();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [searchMarket, setSearchMarket] = useState<'all' | 'ios' | 'android'>('all');
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [results, setResults] = useState<AppRecord[]>([]);
  const [searchSource, setSearchSource] = useState<string>('live');
  const [activeWatchSlug, setActiveWatchSlug] = useState<string>('habit');
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      const res = await searchApps(trimmed, searchMarket);
      if (!cancelled) {
        setResults(res.results);
        setSearchSource(res.source);
        setSearching(false);
        setDropdownOpen(true);
      }
    }, 340);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchMarket]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate(`/local?platform=${searchMarket}`);
      return;
    }
    if (results.length > 0) {
      navigate(`/apps/${results[0].platform}/${results[0].id}`);
      return;
    }
    setSearching(true);
    const res = await searchApps(trimmed, searchMarket);
    setSearching(false);
    if (res.results.length > 0) {
      navigate(`/apps/${res.results[0].platform}/${res.results[0].id}`);
    } else {
      navigate(`/local?q=${encodeURIComponent(trimmed)}&platform=${searchMarket}`);
    }
  };

  const threeWatchNiches = useMemo(() => {
    return ['habit', 'drama', 'sleep']
      .map((slug) => niches.find((n) => n.slug === slug))
      .filter((n): n is NonNullable<typeof n> => Boolean(n));
  }, [niches]);

  const selectedWatchNiche =
    threeWatchNiches.find((n) => n.slug === activeWatchSlug) || threeWatchNiches[0];

  const selectedWatchApps = useMemo(() => {
    if (!selectedWatchNiche) return [];
    return selectedWatchNiche.appIds
      .map((id) => apps.find((a) => a.id === id))
      .filter((a): a is AppRecord => Boolean(a))
      .slice(0, 5);
  }, [selectedWatchNiche, apps]);

  const weeklyMovers = useMemo(() => {
    return [...apps]
      .filter((a) => a.revenueMid >= 20_000 && a.revenueMid <= 950_000)
      .sort((a, b) => b.delta7dPct - a.delta7dPct)
      .slice(0, 6);
  }, [apps]);

  const maxMoverPct = Math.max(1, ...weeklyMovers.map((m) => m.delta7dPct));

  return (
    <div className="space-y-14">
      {/* =====================================================================
          ASYMMETRIC EDITORIAL INTELLIGENCE DESK (Masthead + 2-Column Split)
      ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Columns: Editorial Masthead + Inline X-Ray Search + Breakout Ledger */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 font-mono-num text-[10.5px] uppercase tracking-[0.12em] text-bone">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-vermilion/20 border border-vermilion/45 text-snow font-semibold shadow-[0_0_18px_-4px_rgba(255,90,38,0.55)]">
                <span className="w-1.5 h-1.5 rounded-full bg-vermilion animate-pulse" />
                <span>Live Store Intelligence</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-cyan-400/12 border border-cyan-400/35 text-cyan-300 font-semibold">
                ✦ 9 Live API Engines
              </span>
              <span className="text-ash">
                {apps.length}+ Modeled Apps · {categories.length} Sectors
              </span>
            </div>

            <h1 className="font-editorial text-[40px] sm:text-[54px] text-snow drop-shadow-[0_2px_22px_rgba(255,90,38,0.14)]">
              Where subscription spend{' '}
              <span className="flashy-gradient-text italic pr-1">compounds,</span> which niches stay
              open, and the ads funding it.
            </h1>

            <p className="text-[15px] text-bone leading-relaxed max-w-2xl">
              Independent revenue confidence bands, live iOS App Store &amp; Google Play review friction, ASO opportunity scoring, and Meta ad survival telemetry for mobile builders and investors.
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/opportunities?q=AI+Travel+Planner"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px] bg-gradient-to-r from-emerald-500/20 via-cyan-500/15 to-emerald-500/20 border border-gain/45 text-[12.5px] font-semibold text-gain shadow-[0_0_22px_-6px_rgba(16,245,160,0.45)] hover:brightness-110 transition-all"
              >
                <span>✦ AI Opportunity Finder &amp; ASO Scorer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/teardowns/scroll-the-bible-reviews"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px] bg-card-sub/90 border border-hair text-[12.5px] font-medium text-snow hover:border-vermilion/50 transition-colors"
              >
                <span>Bible App Review Teardown (id6756558351) →</span>
              </Link>
            </div>

            {/* Rotating Conic Border-Beam Store X-Ray Search Bar (iOS + Android Live) */}
            <div ref={searchBoxRef} className="relative pt-1 max-w-xl">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="inline-flex p-0.5 rounded-[6px] bg-card-sub/90 border border-hair text-[11.5px] font-semibold">
                  {(
                    [
                      ['all', 'All Markets (iOS + Android)'],
                      ['ios', 'iOS App Store'],
                      ['android', 'Google Play'],
                    ] as const
                  ).map(([mKey, mLabel]) => (
                    <button
                      key={mKey}
                      type="button"
                      onClick={() => setSearchMarket(mKey)}
                      className={`px-2.5 py-1 rounded-[4.5px] transition-all cursor-pointer ${
                        searchMarket === mKey
                          ? 'bg-snow text-obsidian shadow-xs'
                          : 'text-bone hover:text-snow'
                      }`}
                    >
                      {mLabel}
                    </button>
                  ))}
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 font-mono-num text-[10.5px] text-gain">
                  <span className="w-1.5 h-1.5 rounded-full bg-gain animate-ping" />
                  <span>Live Dual Scraper</span>
                </span>
              </div>

              <div className="flashy-beam-wrap">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flashy-beam-inner flex items-center pl-3.5 pr-1.5 py-1.5"
                >
                  <Search className="w-4 h-4 text-vermilion shrink-0 mr-2.5" />
                  <input
                    type="text"
                    value={query}
                    onFocus={() => {
                      if (query.trim()) setDropdownOpen(true);
                    }}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search any live iOS or Android app (Chime, Camino, Duolingo)..."
                    aria-label="Search an app"
                    className="flex-1 min-w-0 bg-transparent pr-3 text-[14px] text-snow placeholder:text-ash focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="btn-flashy shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] text-[12.5px] font-semibold cursor-pointer"
                  >
                    {searching ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Inspect</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Quick Ticker Shortcuts */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-[11.5px]">
                <span className="font-mono-num text-ash mr-1">Verified Reports:</span>
                {[
                  { label: 'Scroll The Bible', id: '6756558351' },
                  { label: 'Finch', id: '1528595748' },
                  { label: 'Monarch Money', id: '1459319842' },
                  { label: 'Shotsy GLP-1', id: '6499510249' },
                  { label: 'Coconote AI', id: '6479320349' },
                ].map((qItem) => (
                  <Link
                    key={qItem.id}
                    to={`/apps/ios/${qItem.id}`}
                    className="px-2 py-0.5 rounded-[4px] bg-card-sub border border-hair text-bone hover:text-snow hover:border-hair-strong font-medium transition-colors"
                  >
                    {qItem.label}
                  </Link>
                ))}
              </div>

              {/* Instant Live App Store & Google Play Dropdown */}
              {dropdownOpen && query.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-[92px] rounded-[6px] bg-graphite border border-hair-strong shadow-2xl overflow-hidden z-30">
                  <div className="px-4 py-2 bg-card-sub border-b border-hair flex items-center justify-between text-[11px] font-mono-num text-ash">
                    <span>
                      {searching
                        ? 'Querying live App Store & Google Play...'
                        : `${results.length} live matches`}
                    </span>
                    <span className="text-gain font-semibold truncate max-w-[240px]">
                      ● {searchSource}
                    </span>
                  </div>
                  <div className="max-h-[340px] overflow-y-auto divide-y divide-hair">
                    {results.map((app) => (
                      <Link
                        key={`${app.platform}-${app.id}`}
                        to={`/apps/${app.platform}/${app.id}`}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-card-sub transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={app.icon}
                            alt={app.name}
                            className="w-9 h-9 rounded-[7px] object-cover border border-hair shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.2 rounded-[3px] font-mono-num text-[9.5px] font-bold uppercase shrink-0 ${
                                  app.platform === 'android'
                                    ? 'bg-emerald-500/15 text-gain border border-emerald-500/30'
                                    : 'bg-card-sub text-snow border border-hair'
                                }`}
                              >
                                {app.platform === 'android' ? 'ANDROID' : 'iOS'}
                              </span>
                              <span className="font-semibold text-[13.5px] text-snow truncate">
                                {app.name}
                              </span>
                            </div>
                            <div className="text-[11.5px] text-ash truncate">
                              {app.developer} · {app.category}
                              {app.installsLabel ? ` · ${app.installsLabel} installs` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-num text-[12px] font-semibold text-snow">
                            {app.revenueRangeLabel}
                          </div>
                          <div className="font-mono-num text-[10.5px] text-ash">
                            {app.rating.toFixed(1)}★ ({app.ratingCount.toLocaleString()})
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4 Neon Live Platform Pulse Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 max-w-2xl">
              <div className="flashy-card rounded-[7px] px-3 py-2.5">
                <div className="font-mono-num text-[9.5px] uppercase tracking-wider text-ash">
                  Modeled Volume
                </div>
                <div className="font-mono-num text-[15px] font-bold text-gain mt-0.5">
                  Est. $142M+/mo
                </div>
              </div>
              <div className="flashy-card rounded-[7px] px-3 py-2.5">
                <div className="font-mono-num text-[9.5px] uppercase tracking-wider text-ash">
                  Dual Storefronts
                </div>
                <div className="font-mono-num text-[15px] font-bold text-cyan-300 mt-0.5">
                  iOS + Google Play
                </div>
              </div>
              <div className="flashy-card rounded-[7px] px-3 py-2.5">
                <div className="font-mono-num text-[9.5px] uppercase tracking-wider text-ash">
                  On-Device Neural
                </div>
                <div className="font-mono-num text-[15px] font-bold text-purple-300 mt-0.5">
                  WebGPU SST-2 AI
                </div>
              </div>
              <div className="flashy-card rounded-[7px] px-3 py-2.5">
                <div className="font-mono-num text-[9.5px] uppercase tracking-wider text-ash">
                  Global Pricing
                </div>
                <div className="font-mono-num text-[15px] font-bold text-amber mt-0.5">
                  ECB FX + PPP
                </div>
              </div>
            </div>
          </div>

          {/* § 01 · Mid-Cap Weekly Breakout Ledger */}
          <div className="pt-2">
            <div className="ledger-rule-double py-2.5 mb-3 flex items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono-num text-[11px] font-semibold text-vermilion">§ 01</span>
                <h2 className="font-editorial text-2xl text-snow">
                  Mid-Cap Breakout Ledger (7-Day Velocity)
                </h2>
              </div>
              <Link
                to="/movers"
                className="font-mono-num text-[11.5px] text-bone hover:text-vermilion transition-colors"
              >
                Full tape →
              </Link>
            </div>

            <div className="flashy-card rounded-[8px] divide-y divide-hair overflow-hidden">
              {weeklyMovers.map((app, i) => (
                <Link
                  key={app.id}
                  to={`/apps/${app.platform}/${app.id}`}
                  className="grid grid-cols-12 items-center gap-3 px-4 py-3 hover:bg-card-sub/75 transition-colors"
                >
                  <div className="col-span-7 sm:col-span-6 flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-[11.5px] text-ash w-4 shrink-0">
                      0{i + 1}
                    </span>
                    <img
                      src={app.icon}
                      alt={app.name}
                      className="w-9 h-9 rounded-[7px] border border-hair object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-[13.5px] text-snow truncate">
                        {app.name}
                      </div>
                      <div className="text-[11.5px] text-ash truncate">
                        {app.category} · {app.rating.toFixed(2)}★
                      </div>
                    </div>
                  </div>

                  <div className="hidden sm:block sm:col-span-3 font-mono-num text-right">
                    <div className="text-[12.5px] font-semibold text-snow">
                      Est. {formatUsd(app.revenueMid)}/mo
                    </div>
                    <div className="text-[10.5px] text-ash">{app.confidence} est.</div>
                  </div>

                  <div className="col-span-5 sm:col-span-3 flex flex-col items-end gap-1">
                    <span className="font-mono-num text-[12px] font-semibold text-gain">
                      +{app.delta7dPct.toFixed(1)}% ({formatUsd(app.delta7dUsd)})
                    </span>
                    <div className="w-20 h-1.5 bg-card-sub rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, (app.delta7dPct / maxMoverPct) * 100)}%` }}
                        className="h-full bg-gradient-to-r from-emerald-400 to-cyan-300"
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Sector Accumulation Dispatch Card */}
        <div className="lg:col-span-5 flashy-card rounded-[8px] p-5 space-y-5 overflow-hidden">
          <div className="border-b border-hair pb-3.5 flex items-start justify-between gap-2">
            <div>
              <div className="font-mono-num text-[10.5px] uppercase tracking-[0.12em] text-vermilion font-semibold">
                § 02 · Sector Watchlist
              </div>
              <h2 className="font-editorial text-[28px] text-snow mt-0.5">
                Three Niches Under Accumulation
              </h2>
            </div>
            <Link
              to="/board"
              className="font-mono-num text-[11px] text-ash hover:text-snow shrink-0 mt-1"
            >
              All 8 wedges →
            </Link>
          </div>

          {/* Segmented Editorial Tab Bar */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-[5px] bg-card-sub border border-hair">
            {threeWatchNiches.map((n) => (
              <button
                key={n.slug}
                type="button"
                onClick={() => setActiveWatchSlug(n.slug)}
                className={`py-1.5 px-1.5 rounded-[4px] text-[11.5px] font-semibold transition-colors cursor-pointer truncate ${
                  selectedWatchNiche?.slug === n.slug
                    ? 'bg-graphite text-snow shadow-2xs border border-hair'
                    : 'text-ash hover:text-snow'
                }`}
              >
                {n.slug === 'habit' ? 'Habit & care' : n.name}
              </button>
            ))}
          </div>

          {selectedWatchNiche && (
            <>
              <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-[5px] bg-card-sub/65 border border-hair font-mono-num">
                <div>
                  <div className="text-[10px] uppercase text-ash">Sector Run Rate</div>
                  <div className="text-[13px] font-semibold text-snow mt-0.5">
                    {selectedWatchNiche.monthlyRevenueLabel.replace(' a month', '/mo')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-ash">#1 Concentration</div>
                  <div className="text-[13px] font-semibold text-snow mt-0.5">
                    {selectedWatchNiche.topAppSharePct}% share
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-ash">Median App</div>
                  <div className="text-[13px] font-semibold text-gain mt-0.5">
                    {selectedWatchNiche.medianEarningsLabel.replace('median ', '')}/mo
                  </div>
                </div>
              </div>

              <ol className="divide-y divide-hair">
                {selectedWatchApps.map((app, idx) => (
                  <li key={app.id}>
                    <Link
                      to={`/apps/${app.platform}/${app.id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-card-sub/50 px-2 -mx-2 rounded-[4px] transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num text-[12px] text-ash w-4 shrink-0">
                          {idx + 1}.
                        </span>
                        <img
                          src={app.icon}
                          alt={app.name}
                          className="w-10 h-10 rounded-[8px] border border-hair object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[13.5px] text-snow group-hover:underline truncate">
                            {app.name}
                          </div>
                          <div className="font-mono-num text-[11px] text-ash flex items-center gap-1">
                            <span>{app.developer}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 text-amber">
                              {app.rating.toFixed(1)}
                              <Star className="w-2.5 h-2.5 fill-current" />
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 font-mono-num">
                        <div className="text-[12px] font-semibold text-snow">
                          {app.revenueRangeLabel.replace(' /mo', '')}
                        </div>
                        <div className="text-[10.5px] text-gain">+{app.delta7dPct}% 7d</div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>

              <div className="pt-2 border-t border-hair flex items-center justify-between gap-3">
                <Link
                  to={`/compare?ids=${selectedWatchApps
                    .slice(0, 3)
                    .map((a) => a.id)
                    .join(',')}`}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-vermilion hover:underline"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  <span>Compare top 3 in {selectedWatchNiche.name}</span>
                </Link>
                <Link
                  to={`/board?niche=${selectedWatchNiche.slug}`}
                  className="text-[12px] text-bone hover:text-snow"
                >
                  Read thesis →
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* =====================================================================
          FEATURED TEARDOWN + FIVE VERIFIED FLAGSHIP REPORTS (EASY TO FIND)
      ===================================================================== */}
      <section className="space-y-5">
        {/* Launch Teardown Callout Banner */}
        <div
          style={{ borderLeft: '4px solid var(--signal-vermilion)' }}
          className="flashy-banner rounded-[8px] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
        >
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.12em]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-vermilion text-white font-semibold">
                <BookOpen className="w-3 h-3" />
                Featured Teardown
              </span>
              <span className="text-gain font-semibold">
                ✓ Official App Store ID 6756558351 · 88 Live Apple RSS Reviews Audited
              </span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl text-snow">
              <Link to="/teardowns/scroll-the-bible-reviews" className="hover:underline">
                What Scroll The Bible’s App Store reviews teach you about building a Bible app
              </Link>
            </h2>
            <p className="text-[13.5px] text-bone leading-relaxed">
              Three verified findings from 23,098 US ratings (4.83★): why single-verse vertical isolation beats dense chapter walls (24% cite replacing TikTok/IG), why paywalling raw Scripture triggers 1★ backlash while AI study layers convert, and how trial-reminder honesty creates an immediate indie wedge.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/teardowns/scroll-the-bible-reviews"
              className="btn-flashy inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[6px] text-[12.5px] font-semibold"
            >
              <span>Read Teardown</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/apps/ios/6756558351"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[5px] bg-card-sub border border-hair text-[12.5px] font-semibold text-snow hover:border-hair-strong"
            >
              <span>Verified Report (id6756558351)</span>
            </Link>
          </div>
        </div>

        {/* 5 Verified Flagship Reports Strip */}
        <div>
          <div className="ledger-rule-double py-3 mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono-num text-[11.5px] font-semibold text-gain inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                VERIFIED REPORTS
              </span>
              <h2 className="font-editorial text-3xl text-snow">
                Five Audited Flagship App Store Reports
              </h2>
            </div>
            <span className="font-mono-num text-[11px] text-ash">
              Official Apple Track IDs verified · Revenue bands are modeled estimates, not actual earnings
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {FIVE_VERIFIED_REPORT_IDS.map((vid) => apps.find((a) => a.id === vid))
              .filter((a): a is AppRecord => Boolean(a))
              .map((rep) => (
                <Link
                  key={rep.id}
                  to={`/apps/${rep.platform}/${rep.id}`}
                  className="flashy-card rounded-[8px] p-4 flex flex-col justify-between gap-3.5 group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <img
                        src={rep.icon}
                        alt={rep.name}
                        className="w-11 h-11 rounded-[9px] border border-hair object-cover shrink-0"
                      />
                      <span className="px-1.5 py-0.5 rounded-[3px] bg-gain/12 border border-gain/30 font-mono-num text-[9.5px] text-gain font-semibold">
                        id{rep.id}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-head font-semibold text-[14.5px] text-snow group-hover:underline leading-snug">
                        {rep.name}
                      </h3>
                      <div className="text-[11.5px] text-ash truncate mt-0.5">{rep.developer}</div>
                      <div className="font-mono-num text-[11px] text-amber mt-1 inline-flex items-center gap-1">
                        <span>{rep.rating.toFixed(2)}★</span>
                        <span className="text-ash">({rep.ratingCount.toLocaleString()})</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-hair space-y-1">
                    <div className="font-mono-num text-[10px] uppercase text-ash">
                      Modeled Revenue Estimate
                    </div>
                    <div className="font-mono-num text-[12px] font-semibold text-snow">
                      {rep.revenueRangeLabel}
                    </div>
                    <div className="text-[10.5px] text-vermilion font-semibold inline-flex items-center gap-1 pt-0.5">
                      <span>Open Verified Report</span>
                      <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          § 03 · CAPITAL ROTATION TREEMAP
      ===================================================================== */}
      <MarketMapSection />

      {/* =====================================================================
          § 04 · MARKET CONCENTRATION & EARLY WEDGES
      ===================================================================== */}
      <section>
        <div className="ledger-rule-double py-3 mb-6 flex flex-wrap items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span className="font-mono-num text-[11.5px] font-semibold text-vermilion">§ 04</span>
            <h2 className="font-editorial text-3xl text-snow">
              Market Structure &amp; Contestable Wedges
            </h2>
          </div>
          <Link
            to="/board"
            className="inline-flex items-center gap-1 font-mono-num text-[12px] text-snow font-semibold hover:text-vermilion"
          >
            <span>Open Full Wedge Matrix</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {niches.map((niche) => {
            const stamp = stampForNiche(niche.status);
            const previewApps = niche.appIds
              .map((id) => apps.find((a) => a.id === id))
              .filter((a): a is AppRecord => Boolean(a))
              .slice(0, 5);

            return (
              <div
                key={niche.slug}
                className="flashy-card rounded-[8px] p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <h3 className="font-head font-semibold text-[15.5px] text-snow">
                      {niche.name}
                    </h3>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-[3px] border font-mono-num text-[9.5px] font-semibold tracking-wider uppercase ${stamp.cls}`}
                    >
                      {stamp.label}
                    </span>
                  </div>

                  <div className="font-mono-num text-lg font-semibold text-snow">
                    {niche.monthlyRevenueLabel}
                  </div>
                  <div className="font-mono-num text-[11.5px] text-ash mt-1">
                    {niche.appsCount} apps · leader {niche.topAppSharePct}% ·{' '}
                    <span className="text-gain font-medium">{niche.medianEarningsLabel}</span>
                  </div>

                  <p className="text-[12.5px] text-bone mt-3 leading-relaxed line-clamp-3">
                    {niche.gapThesis}
                  </p>
                </div>

                <div className="pt-3 border-t border-hair flex items-center justify-between gap-2">
                  <div className="flex -space-x-1.5">
                    {previewApps.map((a) => (
                      <Link key={a.id} to={`/apps/${a.platform}/${a.id}`} title={a.name}>
                        <img
                          src={a.icon}
                          alt={a.name}
                          className="w-6.5 h-6.5 rounded-[5px] border border-graphite object-cover"
                        />
                      </Link>
                    ))}
                  </div>
                  <Link
                    to={`/board?niche=${niche.slug}`}
                    className="font-mono-num text-[11.5px] font-semibold text-snow hover:text-vermilion inline-flex items-center gap-1"
                  >
                    <span>Dossier</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          § 05 · PAID SOCIAL LONGEVITY ARCHIVE
      ===================================================================== */}
      <AdShowcaseSection />

      {/* =====================================================================
          § 06 · ANATOMY OF AN APPLEDGER DOSSIER
      ===================================================================== */}
      <UnderTheHoodSection />

      {/* =====================================================================
          § 07 · PROGRAMMATIC MCP PROTOCOL
      ===================================================================== */}
      <McpConnectSection />
    </div>
  );
};
