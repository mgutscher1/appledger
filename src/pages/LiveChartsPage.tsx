import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Flame, GitCompare, Loader2, Star } from 'lucide-react';
import type { LiveChartAppItem, Platform } from '../types/appmonkey';
import { useDocumentSeo } from '../utils/seoAndAnalytics';

export const LiveChartsPage: React.FC = () => {
  useDocumentSeo({
    title: 'Live US iOS App Store & Android Google Play Top Charts | AppLedger',
    description:
      'Real-time US iOS App Store and Android Google Play Top Free, Top Grossing, and Top Paid leaders with instant X-Ray revenue & review teardowns.',
    canonicalPath: '/charts',
  });

  const [market, setMarket] = useState<Platform>('ios');
  const [feed, setFeed] = useState<'top-free' | 'top-grossing' | 'top-paid'>('top-free');
  const [items, setItems] = useState<LiveChartAppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompare, setSelectedCompare] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/v1/charts/live?platform=${market}&feed=${feed}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setItems(data.items || []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [market, feed]);

  const toggleSelectCompare = (id: string) => {
    setSelectedCompare((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 4
        ? [...prev, id]
        : prev
    );
  };

  const marketLabel = market === 'android' ? 'Google Play (US)' : 'iOS App Store (US)';

  return (
    <div className="space-y-6 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-gain mb-1">
            <Flame className="w-3.5 h-3.5" />
            <span>
              LIVE {market === 'android' ? 'GOOGLE PLAY' : 'APP-STORE-SCRAPER'} · US TOP CHARTS
            </span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
            Real-time {marketLabel} Top 24 Leaders
          </h1>
          <p className="text-[14px] text-bone mt-1 max-w-2xl">
            Pulled live from {market === 'android' ? 'Google Play Store' : 'Apple Storefront'} feeds — click any iOS or Android chart leader to generate a full modeled X-Ray dossier &amp; live review synthesis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {selectedCompare.length >= 2 && (
            <Link
              to={`/compare?ids=${selectedCompare.join(',')}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[5px] bg-emerald-400 text-obsidian text-[13px] font-semibold"
            >
              <GitCompare className="w-4 h-4" />
              <span>Compare Selected ({selectedCompare.length})</span>
            </Link>
          )}

          {/* Market Switcher: iOS vs Android */}
          <div className="inline-flex p-1 rounded-[5px] bg-graphite border border-hair">
            {(
              [
                ['ios', 'iOS App Store'],
                ['android', 'Google Play'],
              ] as const
            ).map(([pKey, pLabel]) => (
              <button
                key={pKey}
                type="button"
                onClick={() => setMarket(pKey)}
                className={`px-3.5 py-1.5 rounded-[4px] text-[12.5px] font-semibold cursor-pointer ${
                  market === pKey ? 'bg-snow text-obsidian' : 'text-bone hover:text-snow'
                }`}
              >
                {pLabel}
              </button>
            ))}
          </div>

          {/* Chart Feed Switcher: Top Free / Top Grossing / Top Paid */}
          <div className="inline-flex p-1 rounded-[5px] bg-graphite border border-hair">
            {(
              [
                ['top-free', 'Top Free'],
                ['top-grossing', 'Top Grossing'],
                ['top-paid', 'Top Paid'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFeed(k)}
                className={`px-3.5 py-1.5 rounded-[4px] text-[12.5px] font-medium cursor-pointer ${
                  feed === k ? 'bg-snow text-obsidian font-semibold' : 'text-bone hover:text-snow'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-bone">
          <Loader2 className="w-7 h-7 animate-spin text-gain" />
          <p className="text-[13.5px]">Fetching real-time {marketLabel} Top Charts...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const plat = item.platform || market;
            const isPicked = selectedCompare.includes(item.id);
            return (
              <div
                key={`${plat}-${item.id}`}
                className="rounded-[6px] bg-graphite border border-hair p-4 flex flex-col justify-between gap-4 hover:border-hair-strong transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono-num text-lg font-semibold text-ash w-6 shrink-0">
                      #{item.rank}
                    </span>
                    <img
                      src={item.icon}
                      alt={item.name}
                      className="w-13 h-13 rounded-[8px] border border-hair object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span
                          className={`px-1.5 py-0.2 rounded-[3px] font-mono-num text-[9px] font-bold uppercase ${
                            plat === 'android'
                              ? 'bg-emerald-500/15 text-gain border border-emerald-500/30'
                              : 'bg-card-sub text-snow border border-hair'
                          }`}
                        >
                          {plat === 'android' ? 'ANDROID' : 'iOS'}
                        </span>
                        {typeof item.score === 'number' && item.score > 0 && (
                          <span className="font-mono-num text-[11px] text-amber inline-flex items-center gap-0.5">
                            {item.score.toFixed(1)}
                            <Star className="w-2.5 h-2.5 fill-current" />
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/apps/${plat}/${item.id}`}
                        className="font-head font-semibold text-[15px] text-snow hover:underline block truncate"
                      >
                        {item.name}
                      </Link>
                      <div className="text-[12px] text-ash truncate">{item.developer}</div>
                      <span className="inline-block mt-1 px-2 py-0.2 rounded-[4px] bg-card-sub border border-hair text-[10.5px] text-bone">
                        {item.genre}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-hair flex items-center justify-between gap-2 text-[12px]">
                  <button
                    type="button"
                    onClick={() => toggleSelectCompare(item.id)}
                    className={`px-2.5 py-1 rounded-[5px] border font-medium cursor-pointer ${
                      isPicked
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-gain'
                        : 'bg-card-sub border-hair text-bone hover:text-snow'
                    }`}
                  >
                    {isPicked ? '✓ In Compare' : '+ Compare'}
                  </button>

                  <div className="flex items-center gap-3">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-ash hover:text-bone inline-flex items-center gap-1"
                    >
                      <span>{plat === 'android' ? 'Play Store' : 'App Store'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <Link
                      to={`/apps/${plat}/${item.id}`}
                      className="text-snow font-semibold inline-flex items-center gap-1 hover:underline"
                    >
                      <span>X-Ray Dossier</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
