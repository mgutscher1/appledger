import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Filter, Pin, Star } from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { MarketMetric, Platform, Timeframe } from '../types/appmonkey';
import { formatNum, formatSignedPct, formatUsd } from '../utils/format';
import { Sparkline } from './Sparkline';

function getLedgerTileStyle(deltaPct: number, isSelected: boolean): React.CSSProperties {
  const abs = Math.abs(deltaPct);
  const alpha = Math.min(0.28, 0.06 + (abs / 20) * 0.22);
  const bg =
    deltaPct >= 0
      ? `rgba(21, 109, 69, ${alpha.toFixed(3)})`
      : `rgba(200, 62, 29, ${alpha.toFixed(3)})`;

  return {
    backgroundColor: bg,
    borderColor: isSelected ? 'var(--signal-vermilion)' : 'var(--border-rule)',
    borderWidth: isSelected ? '2px' : '1px',
  };
}

export const MarketMapSection: React.FC = () => {
  const { categories, apps } = useAppMonkey();
  const [metric, setMetric] = useState<MarketMetric>('revenue');
  const [timeframe, setTimeframe] = useState<Timeframe>('30d');
  const [platform, setPlatform] = useState<Platform>('ios');
  const [indieOnly, setIndieOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('magazines-newspapers');
  const [pinned, setPinned] = useState(true);

  const visibleCategories = useMemo(() => {
    const filtered = indieOnly ? categories.filter((c) => c.indie) : categories;
    return [...filtered].sort((a, b) => {
      const valA = metric === 'revenue' ? a[platform].revenueMonthly : a[platform].downloadsMonthly;
      const valB = metric === 'revenue' ? b[platform].revenueMonthly : b[platform].downloadsMonthly;
      return valB - valA;
    });
  }, [categories, indieOnly, metric, platform]);

  const activeCategory = useMemo(
    () => visibleCategories.find((c) => c.id === selectedId) || visibleCategories[0],
    [visibleCategories, selectedId]
  );

  const totalVolume = useMemo(
    () =>
      visibleCategories.reduce(
        (acc, c) =>
          acc + (metric === 'revenue' ? c[platform].revenueMonthly : c[platform].downloadsMonthly),
        0
      ),
    [visibleCategories, metric, platform]
  );

  if (!categories.length) return null;

  const activeDelta = activeCategory
    ? metric === 'revenue'
      ? activeCategory[platform].revenueDeltaPct[timeframe]
      : activeCategory[platform].downloadsDeltaPct[timeframe]
    : 0;

  const activeTotal = activeCategory
    ? metric === 'revenue'
      ? activeCategory[platform].revenueMonthly
      : activeCategory[platform].downloadsMonthly
    : 0;

  const activeAbsDelta = activeTotal - activeTotal / (1 + activeDelta / 100);

  const midSizedApps = activeCategory
    ? activeCategory.midSizedAppIds
        .map((id) => apps.find((a) => a.id === id))
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
    : [];

  return (
    <section id="market-map">
      <div className="ledger-rule-double py-3 mb-5 flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono-num text-[11.5px] font-semibold text-vermilion">§ 03</span>
          <h2 className="font-editorial text-3xl text-snow">
            Capital Rotation Across Store Categories
          </h2>
        </div>

        {/* Architectural Segmented Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 rounded-[5px] bg-graphite border border-hair">
            {(['revenue', 'downloads'] as MarketMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`px-3 py-1 rounded-[3px] text-[12px] font-medium capitalize cursor-pointer ${
                  metric === m ? 'bg-snow text-obsidian font-semibold' : 'text-bone hover:text-snow'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="inline-flex p-0.5 rounded-[5px] bg-graphite border border-hair">
            {(['7d', '14d', '30d'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-[3px] font-mono-num text-[12px] cursor-pointer ${
                  timeframe === tf ? 'bg-snow text-obsidian font-semibold' : 'text-bone hover:text-snow'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="inline-flex p-0.5 rounded-[5px] bg-graphite border border-hair">
            {(['ios', 'android'] as Platform[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                className={`px-3 py-1 rounded-[3px] text-[12px] font-medium cursor-pointer ${
                  platform === p ? 'bg-snow text-obsidian font-semibold' : 'text-bone hover:text-snow'
                }`}
              >
                {p === 'ios' ? 'iOS' : 'Android'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIndieOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] border text-[12px] font-medium cursor-pointer ${
              indieOnly
                ? 'bg-vermilion text-white border-vermilion font-semibold'
                : 'bg-graphite border-hair text-bone hover:text-snow'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Indie-Accessible</span>
          </button>
        </div>
      </div>

      {/* Ruled Ledger Treemap Sheet */}
      <div className="rounded-[6px] bg-graphite border border-hair p-4">
        <div className="grid grid-cols-2 sm:grid-cols-6 lg:grid-cols-12 auto-rows-[86px] gap-1.5">
          {visibleCategories.map((cat, idx) => {
            const val =
              metric === 'revenue' ? cat[platform].revenueMonthly : cat[platform].downloadsMonthly;
            const share = totalVolume > 0 ? val / totalVolume : 0.05;
            const delta =
              metric === 'revenue'
                ? cat[platform].revenueDeltaPct[timeframe]
                : cat[platform].downloadsDeltaPct[timeframe];
            const isSelected = activeCategory?.id === cat.id;

            let spanClass = 'col-span-1 sm:col-span-2 lg:col-span-2 row-span-1';
            if (idx === 0 || share > 0.22) {
              spanClass = 'col-span-2 sm:col-span-3 lg:col-span-4 row-span-2';
            } else if (idx <= 3 || share > 0.08) {
              spanClass = 'col-span-2 sm:col-span-3 lg:col-span-4 row-span-1';
            } else if (idx <= 8 || share > 0.04) {
              spanClass = 'col-span-1 sm:col-span-2 lg:col-span-3 row-span-1';
            }

            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedId(cat.id);
                  setPinned(true);
                }}
                style={getLedgerTileStyle(delta, isSelected)}
                className={`${spanClass} flex flex-col justify-between rounded-[4px] p-2.5 text-left transition-colors cursor-pointer overflow-hidden`}
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <span className="font-head font-semibold text-[13px] sm:text-[14px] text-snow leading-snug truncate">
                    {cat.name}
                  </span>
                  <span
                    className={`font-mono-num text-[11.5px] font-semibold shrink-0 ${
                      delta >= 0 ? 'text-gain' : 'text-loss'
                    }`}
                  >
                    {delta >= 0 ? '+' : ''}
                    {delta.toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 font-mono-num">
                  <span className="text-[11.5px] font-medium text-bone">
                    {metric === 'revenue' ? `${formatUsd(val)}/mo` : `${formatNum(val)}/mo`}
                  </span>
                  <span className="text-[10.5px] text-ash hidden sm:inline">
                    {cat.appsModeled.toLocaleString()} apps
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Category Inspection Sheet */}
        {activeCategory && pinned && (
          <div className="mt-4 pt-4 border-t border-hair rounded-[5px] bg-card-sub/65 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <h3 className="font-editorial text-2xl text-snow">{activeCategory.name}</h3>
                <button
                  type="button"
                  onClick={() => setPinned(false)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-graphite border border-hair font-mono-num text-[11px] text-bone hover:text-snow cursor-pointer"
                >
                  <Pin className="w-3 h-3 text-vermilion" />
                  <span>Pinned · Hide</span>
                </button>
              </div>

              <div className="flex items-center gap-4 font-mono-num text-[12px]">
                <Link
                  to={`/exploding?category=${activeCategory.id}`}
                  className="inline-flex items-center gap-1 text-vermilion font-semibold hover:underline"
                >
                  <span>Sector ledger</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 space-y-2">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono-num text-xl font-semibold text-snow">
                    {metric === 'revenue'
                      ? `${formatUsd(activeTotal)}/mo`
                      : `${formatNum(activeTotal)}/mo`}
                  </span>
                  <span
                    className={`font-mono-num text-[12.5px] font-semibold ${
                      activeDelta >= 0 ? 'text-gain' : 'text-loss'
                    }`}
                  >
                    {metric === 'revenue'
                      ? `${activeAbsDelta >= 0 ? '+' : ''}${formatUsd(activeAbsDelta)}`
                      : `${activeAbsDelta >= 0 ? '+' : ''}${formatNum(activeAbsDelta)}`}{' '}
                    ({formatSignedPct(activeDelta)} in {timeframe})
                  </span>
                </div>
                <p className="text-[13px] text-bone leading-relaxed">{activeCategory.summary}</p>
              </div>

              <div className="lg:col-span-3 rounded-[5px] bg-graphite border border-hair p-3">
                <div className="flex items-center justify-between font-mono-num text-[10.5px] text-ash mb-1.5">
                  <span>79-day index</span>
                  <span>today = 100</span>
                </div>
                <Sparkline data={activeCategory.trend79d} positive={activeDelta >= 0} height={54} />
              </div>

              <div className="lg:col-span-4 min-w-0">
                <div className="font-mono-num text-[10.5px] uppercase tracking-wider text-ash mb-2">
                  Notable Mid-Caps
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {midSizedApps.slice(0, 4).map((app) => (
                    <Link
                      key={app.id}
                      to={`/apps/${app.platform}/${app.id}`}
                      className="min-w-0 flex items-center gap-2.5 px-2.5 py-2 rounded-[5px] bg-graphite border border-hair hover:border-hair-strong transition-colors"
                    >
                      <img
                        src={app.icon}
                        alt={app.name}
                        className="w-8 h-8 rounded-[6px] object-cover border border-hair shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-snow truncate">
                          {app.name}
                        </div>
                        <div className="font-mono-num text-[10px] text-ash truncate">
                          {formatUsd(app.revenueMid)} · {app.rating.toFixed(1)}★
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
