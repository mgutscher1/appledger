import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Play, Search, Sparkles, Star } from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { AppRecord, NicheStatus, Platform, Timeframe } from '../types/appmonkey';
import { formatNum, formatSignedPct, formatUsd } from '../utils/format';
import { Sparkline } from '../components/Sparkline';

// 1. /exploding — Exploding Categories Explorer
export const ExplodingCategoriesPage: React.FC = () => {
  const { categories, apps } = useAppMonkey();
  const [searchParams] = useSearchParams();
  const highlightCat = searchParams.get('category');

  const [platform, setPlatform] = useState<Platform>('ios');
  const [timeframe, setTimeframe] = useState<Timeframe>('30d');
  const [indieOnly, setIndieOnly] = useState(false);

  const sorted = useMemo(() => {
    const base = indieOnly ? categories.filter((c) => c.indie) : categories;
    return [...base].sort(
      (a, b) => b[platform].revenueDeltaPct[timeframe] - a[platform].revenueDeltaPct[timeframe]
    );
  }, [categories, platform, timeframe, indieOnly]);

  return (
    <div className="space-y-6 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
            EXPLODING CATEGORIES
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
            Category momentum across App Store &amp; Google Play
          </h1>
          <p className="text-[14px] text-bone mt-1">
            Ranked by modeled {timeframe} gross revenue velocity across {categories.length} store categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-[5px] bg-graphite border border-hair">
            {(['ios', 'android'] as Platform[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                className={`px-3.5 py-1 rounded-[5px] text-[13px] font-medium cursor-pointer ${
                  platform === p ? 'bg-snow text-obsidian font-semibold' : 'text-bone'
                }`}
              >
                {p === 'ios' ? 'iOS' : 'Android'}
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 rounded-[5px] bg-graphite border border-hair">
            {(['7d', '14d', '30d'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1 rounded-[5px] text-[13px] font-mono-num cursor-pointer ${
                  timeframe === tf ? 'bg-snow text-obsidian font-semibold' : 'text-bone'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIndieOnly((v) => !v)}
            className={`px-3.5 py-1.5 rounded-[5px] border text-[13px] font-medium cursor-pointer ${
              indieOnly
                ? 'bg-emerald-500/15 border-emerald-400/40 text-gain'
                : 'bg-graphite border-hair text-bone'
            }`}
          >
            Indie-friendly only
          </button>
        </div>
      </div>

      <div className="rounded-[6px] bg-graphite border border-hair overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hair text-[11.5px] uppercase tracking-wider text-ash">
                <th className="py-3.5 px-5">Category</th>
                <th className="py-3.5 px-4">Monthly Revenue</th>
                <th className="py-3.5 px-4">Rev Shift ({timeframe})</th>
                <th className="py-3.5 px-4">Monthly Downloads</th>
                <th className="py-3.5 px-4">79d Trend</th>
                <th className="py-3.5 px-5">Breakout Apps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hair text-[13.5px]">
              {sorted.map((cat) => {
                const revDelta = cat[platform].revenueDeltaPct[timeframe];
                const dlDelta = cat[platform].downloadsDeltaPct[timeframe];
                const catApps = cat.midSizedAppIds
                  .map((id) => apps.find((a) => a.id === id))
                  .filter((a): a is AppRecord => Boolean(a));

                return (
                  <tr
                    key={cat.id}
                    className={`hover:bg-white/[0.03] transition-colors ${
                      highlightCat === cat.id ? 'bg-emerald-500/[0.07]' : ''
                    }`}
                  >
                    <td className="py-4 px-5">
                      <div className="font-head font-semibold text-snow">{cat.name}</div>
                      <div className="text-[12px] text-ash">
                        {cat.appsModeled.toLocaleString()} apps modeled
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono-num font-semibold text-snow">
                      {formatUsd(cat[platform].revenueMonthly)}/mo
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-[5px] font-mono-num text-[12.5px] font-semibold ${
                          revDelta >= 0
                            ? 'bg-emerald-500/15 text-gain'
                            : 'bg-red-500/15 text-loss'
                        }`}
                      >
                        {formatSignedPct(revDelta)}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-mono-num text-bone">
                      {formatNum(cat[platform].downloadsMonthly)}/mo{' '}
                      <span className={dlDelta >= 0 ? 'text-gain text-[12px]' : 'text-loss text-[12px]'}>
                        ({formatSignedPct(dlDelta)})
                      </span>
                    </td>
                    <td className="py-4 px-4 w-[130px]">
                      <Sparkline data={cat.trend79d} positive={revDelta >= 0} height={34} />
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        {catApps.slice(0, 3).map((a) => (
                          <Link
                            key={a.id}
                            to={`/apps/${a.platform}/${a.id}`}
                            title={`${a.name} (${a.revenueRangeLabel})`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card-sub border border-hair hover:border-hair-strong text-[12px] text-snow"
                          >
                            <img src={a.icon} alt={a.name} className="w-4.5 h-4.5 rounded" />
                            <span className="truncate max-w-[95px]">{a.name.split(':')[0]}</span>
                          </Link>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// 2. /board — Early Bird Niche Gap Finder
export const EarlyBirdBoardPage: React.FC = () => {
  const { niches, apps } = useAppMonkey();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSlug = searchParams.get('niche') || niches[0]?.slug || 'glp1';
  const [filterStatus, setFilterStatus] = useState<'ALL' | NicheStatus>('ALL');

  const filteredNiches = useMemo(
    () => (filterStatus === 'ALL' ? niches : niches.filter((n) => n.status === filterStatus)),
    [niches, filterStatus]
  );

  const currentNiche =
    filteredNiches.find((n) => n.slug === selectedSlug) || filteredNiches[0] || niches[0];

  const currentApps = useMemo(() => {
    if (!currentNiche) return [];
    return currentNiche.appIds
      .map((id) => apps.find((a) => a.id === id))
      .filter((a): a is AppRecord => Boolean(a));
  }, [currentNiche, apps]);

  return (
    <div className="space-y-6 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
            EARLY BIRD · NICHE GAP BOARD
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
            Find niches where challengers earn real money
          </h1>
          <p className="text-[14px] text-bone mt-1 max-w-2xl">
            Compare total monthly niche revenue against #1 leader concentration and median app earnings.
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-[5px] bg-graphite border border-hair">
          {(['ALL', 'EARLY GAP', 'BEATABLE LEADERS', 'CROWDED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3.5 py-1 rounded-[5px] text-[12px] font-semibold cursor-pointer ${
                filterStatus === st ? 'bg-snow text-obsidian' : 'text-bone hover:text-snow'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Niche Cards */}
        <div className="lg:col-span-5 space-y-3">
          {filteredNiches.map((n) => {
            const active = currentNiche?.slug === n.slug;
            return (
              <button
                key={n.slug}
                type="button"
                onClick={() => setSearchParams({ niche: n.slug })}
                className={`w-full text-left rounded-[6px] p-4 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-card-sub border-snow/70'
                    : 'bg-graphite border-hair hover:border-hair-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-head font-semibold text-[16px] text-snow">{n.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-[5px] text-[10px] font-bold uppercase ${
                      n.status === 'EARLY GAP'
                        ? 'bg-cyan-500/15 text-cyan-300'
                        : n.status === 'BEATABLE LEADERS'
                        ? 'bg-emerald-500/15 text-gain'
                        : 'bg-white/10 text-bone'
                    }`}
                  >
                    {n.status}
                  </span>
                </div>
                <div className="font-mono-num text-[13px] text-snow font-medium">
                  {n.monthlyRevenueLabel} · <span className="text-gain">{n.medianEarningsLabel}</span>
                </div>
                <div className="font-mono-num text-[11.5px] text-ash mt-0.5">
                  {n.appsCount} apps · {n.topAppRevenueLabel} ({n.topAppSharePct}% leader share)
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Selected Niche Deep Dive */}
        {currentNiche && (
          <div className="lg:col-span-7 rounded-[6px] bg-graphite border border-hair p-5 sm:p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-head text-2xl font-semibold text-snow">{currentNiche.name}</h2>
                <span className="font-mono-num text-lg font-semibold text-gain">
                  {currentNiche.monthlyRevenueLabel}
                </span>
              </div>
              <p className="text-[13.5px] text-bone mt-2 leading-relaxed">
                {currentNiche.description}
              </p>
            </div>

            <div className="rounded-[5px] bg-emerald-500/[0.07] border border-emerald-500/25 p-4">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-gain mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Builder Wedge &amp; Gap Thesis</span>
              </div>
              <p className="text-[13.5px] text-snow leading-relaxed">{currentNiche.gapThesis}</p>
            </div>

            <div className="space-y-3">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-ash">
                Top Modeled Performers in {currentNiche.name}
              </div>
              {currentApps.map((app, idx) => (
                <Link
                  key={app.id}
                  to={`/apps/${app.platform}/${app.id}`}
                  className="flex items-center justify-between gap-4 rounded-[5px] bg-card-sub border border-hair p-3.5 hover:border-hair-strong transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono-num text-ash text-sm w-4">{idx + 1}</span>
                    <img src={app.icon} alt={app.name} className="w-11 h-11 rounded-[5px] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-head font-semibold text-snow truncate">{app.name}</div>
                      <div className="text-[12px] text-ash truncate">
                        {app.developer} · {app.adsCount} active Meta ads
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-[13px] font-semibold text-snow">
                      {app.revenueRangeLabel}
                    </div>
                    <div className="font-mono-num text-[11.5px] text-gain">
                      {app.delta7dPct >= 0 ? '+' : ''}
                      {app.delta7dPct}% (7d)
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// 3. /ads — Meta Ad Library & Ad Model Builder
export const AdLibraryPage: React.FC = () => {
  const { apps } = useAppMonkey();
  const [searchParams] = useSearchParams();
  const initialAppId = searchParams.get('app') || '';

  const [filterText, setFilterText] = useState('');
  const [selectedModelAppId, setSelectedModelAppId] = useState<string>(initialAppId || '6756558351');

  const allAds = useMemo(() => {
    const list = apps.flatMap((a) => a.ads.map((ad) => ({ ...ad, app: a })));
    if (!filterText.trim()) return list.sort((a, b) => b.runningDays - a.runningDays);
    const q = filterText.toLowerCase();
    return list
      .filter(
        (item) =>
          item.appName.toLowerCase().includes(q) ||
          item.hookText.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .sort((a, b) => b.runningDays - a.runningDays);
  }, [apps, filterText]);

  const modelApp = apps.find((a) => a.id === selectedModelAppId) || apps[0];

  return (
    <div className="space-y-6 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
            AD MODELS · META AD ARCHIVE
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
            Competitor Meta ads sorted by longevity
          </h1>
          <p className="text-[14px] text-bone mt-1">
            Filter active video &amp; dynamic creatives by hook, category, or running duration.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter hooks, apps, categories..."
            className="w-full rounded-[5px] bg-graphite border border-hair pl-10 pr-4 py-2 text-[13.5px] text-snow placeholder:text-ash"
          />
        </div>
      </div>

      {/* Extracted Ad Model Blueprint Card */}
      {modelApp && (
        <div className="rounded-[6px] bg-graphite border border-hair p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src={modelApp.icon} alt={modelApp.name} className="w-11 h-11 rounded-[5px]" />
              <div>
                <div className="text-[11px] uppercase tracking-wider text-gain font-semibold">
                  ACTIVE AD MODEL BLUEPRINT
                </div>
                <h2 className="font-head text-lg font-semibold text-snow">{modelApp.name}</h2>
              </div>
            </div>

            <select
              value={modelApp.id}
              onChange={(e) => setSelectedModelAppId(e.target.value)}
              aria-label="Select app for Ad Model"
              className="rounded-[5px] bg-card-sub border border-hair px-4 py-1.5 text-[13px] text-snow"
            >
              {apps.slice(0, 16).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.adsCount} ads)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
            <div className="rounded-[5px] bg-card-sub border border-hair p-4">
              <div className="text-ash text-[11.5px] uppercase font-semibold mb-1">
                Winning Hook Pattern (0–3s)
              </div>
              <p className="text-snow font-medium">
                “{modelApp.ads[0]?.hookText}”
              </p>
              <p className="text-ash text-[12px] mt-1.5">
                Identity-shift / habit-replacement framing held {modelApp.longestAdDays} days continuously.
              </p>
            </div>
            <div className="rounded-[5px] bg-card-sub border border-hair p-4">
              <div className="text-ash text-[11.5px] uppercase font-semibold mb-1">
                Creative Mix &amp; Aspect Ratio
              </div>
              <p className="text-snow font-mono-num font-semibold">
                68% 9:16 UGC Video · 22% 4:5 Dynamic
              </p>
              <p className="text-ash text-[12px] mt-1.5">
                Direct-to-quiz onboarding landing flow converts cold Reels traffic into 7-day trials.
              </p>
            </div>
            <div className="rounded-[5px] bg-card-sub border border-hair p-4">
              <div className="text-ash text-[11.5px] uppercase font-semibold mb-1">
                Unit Economics Signal
              </div>
              <p className="text-gain font-mono-num font-semibold">
                {modelApp.revenueRangeLabel}
              </p>
              <p className="text-ash text-[12px] mt-1.5">
                Top tier: {modelApp.iapTiers[1] || modelApp.iapTiers[0]} anchors Day-7 trial LTV.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Ad Creative Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {allAds.slice(0, 24).map((ad) => (
          <div
            key={ad.id}
            className="rounded-[6px] bg-graphite border border-hair overflow-hidden flex flex-col justify-between"
          >
            <div
              style={{ borderTop: `3px solid ${ad.accentFrom}` }}
              className="p-4 h-[195px] bg-card-sub flex flex-col justify-between border-b border-hair"
            >
              <div className="flex items-center justify-between font-mono-num text-[10.5px]">
                <span className="px-2 py-0.5 rounded-[3px] bg-gain/15 text-gain font-semibold">
                  LIVE {ad.runningDays}D
                </span>
                <span className="px-2 py-0.5 rounded-[3px] bg-graphite border border-hair text-bone">
                  {ad.format}
                </span>
              </div>
              <p className="font-editorial text-[20px] text-snow leading-snug">
                “{ad.hookText}”
              </p>
              <div className="flex items-center justify-between font-mono-num text-[11px] text-ash">
                <span>{ad.impressionsBand}</span>
                {ad.format === 'Video' && <Play className="w-3.5 h-3.5 fill-current text-vermilion" />}
              </div>
            </div>

            <div className="p-4 space-y-3">
              <Link
                to={`/apps/${ad.app.platform}/${ad.appId}`}
                className="flex items-center gap-2.5 group"
              >
                <img src={ad.appIcon} alt={ad.appName} className="w-7 h-7 rounded-lg" />
                <span className="text-[13px] font-semibold text-snow group-hover:underline truncate">
                  {ad.appName}
                </span>
              </Link>
              <p className="text-[12px] text-bone line-clamp-2">{ad.bodyCopy}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedModelAppId(ad.appId);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full py-1.5 rounded-lg bg-card-sub border border-hair text-[12px] font-medium text-snow hover:bg-card-hover cursor-pointer"
              >
                Inspect Ad Model
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 4. /movers — Full Weekly Movers Page
export const MoversPage: React.FC = () => {
  const { apps } = useAppMonkey();
  const sorted = useMemo(
    () => [...apps].sort((a, b) => b.delta7dPct - a.delta7dPct),
    [apps]
  );

  return (
    <div className="space-y-6 pt-3">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
          MOVERS · 7-DAY LEADERBOARD
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
          Modeled weekly gainers across all niches
        </h1>
      </div>

      <div className="rounded-[6px] bg-graphite border border-hair divide-y divide-hair">
        {sorted.map((app, i) => (
          <Link
            key={app.id}
            to={`/apps/${app.platform}/${app.id}`}
            className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-white/[0.03] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="font-mono-num text-ash text-sm w-6">{i + 1}</span>
              <img src={app.icon} alt={app.name} className="w-11 h-11 rounded-[5px] shrink-0" />
              <div className="min-w-0">
                <div className="font-head font-semibold text-snow truncate">{app.name}</div>
                <div className="text-[12px] text-ash truncate">
                  {app.developer} · {app.category} · {app.rating.toFixed(1)}
                  <Star className="w-3 h-3 inline ml-0.5 fill-amber text-amber" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-right">
                <div className="font-mono-num text-[13.5px] font-semibold text-snow">
                  {app.revenueRangeLabel}
                </div>
                <div className="text-[11.5px] text-ash">{app.adsCount} active Meta ads</div>
              </div>
              <span className="px-3 py-1 rounded-[5px] bg-emerald-500/15 font-mono-num text-[12.5px] font-semibold text-gain">
                +{formatUsd(app.delta7dUsd)} (+{app.delta7dPct.toFixed(1)}%)
              </span>
              <ArrowRight className="w-4 h-4 text-ash hidden sm:block" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
