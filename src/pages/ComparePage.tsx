import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GitCompare, Loader2, Plus, Search, Sparkles, Star, X } from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { AppRecord, ReviewSynthesis } from '../types/appmonkey';
import { formatNum, formatUsd } from '../utils/format';
import { trackFunnelEvent, useDocumentSeo } from '../utils/seoAndAnalytics';
import { MultiSeriesComparisonChart } from '../components/InteractiveChart';

interface ComparedEntry {
  app: AppRecord;
  reviewSynthesis: ReviewSynthesis;
}

export const ComparePage: React.FC = () => {
  const { searchApps } = useAppMonkey();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawIds = searchParams.get('ids') || '6756558351,1528595748,6478942469';

  useDocumentSeo({
    title: 'Compare App Store Revenue Estimates, Downloads & Review Friction | AppLedger',
    description:
      'Benchmark up to 4 iOS apps side-by-side across modeled monthly revenue estimates, download velocity, live Apple RSS review friction, and Meta ad longevity.',
    canonicalPath: '/compare',
  });

  const [entries, setEntries] = useState<ComparedEntry[]>([]);
  const [verdict, setVerdict] = useState('');
  const [loading, setLoading] = useState(true);

  const [addQuery, setAddQuery] = useState('');
  const [addResults, setAddResults] = useState<AppRecord[]>([]);
  const [searchingAdd, setSearchingAdd] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    trackFunnelEvent('comparison_start', {
      comparedIds: rawIds,
      dedupeKey: `compare:${rawIds}`,
    });
    fetch(`/api/v1/apps/compare?ids=${encodeURIComponent(rawIds)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setEntries(data.compared || []);
        setVerdict(data.verdict || '');
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rawIds]);

  useEffect(() => {
    const q = addQuery.trim();
    if (!q) {
      setAddResults([]);
      return;
    }
    setSearchingAdd(true);
    const t = setTimeout(async () => {
      const res = await searchApps(q);
      setAddResults(res.results.slice(0, 6));
      setSearchingAdd(false);
    }, 260);
    return () => clearTimeout(t);
  }, [addQuery]);

  const currentIds = entries.map((e) => e.app.id);

  const addAppId = (newId: string) => {
    const list = rawIds
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!list.includes(newId)) {
      const updated = [...list.slice(-3), newId];
      setSearchParams({ ids: updated.join(',') });
    }
    setAddQuery('');
    setAddResults([]);
  };

  const removeAppId = (targetId: string) => {
    const list = currentIds.filter((id) => id !== targetId);
    if (list.length >= 1) {
      setSearchParams({ ids: list.join(',') });
    }
  };

  return (
    <div className="space-y-6 pt-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash mb-1">
            COMPARE · HEAD-TO-HEAD BENCHMARKING
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-snow">
            Compare revenue bands, ad survival &amp; user friction side by side
          </h1>
        </div>

        {/* Live Search to Add Any App Store App to Matrix */}
        {entries.length < 4 && (
          <div className="relative w-full sm:w-80">
            <div className="flex items-center gap-2 rounded-[5px] bg-graphite border border-hair px-3.5 py-2">
              <Search className="w-4 h-4 text-ash shrink-0" />
              <input
                type="text"
                value={addQuery}
                onChange={(e) => setAddQuery(e.target.value)}
                placeholder="Add any iOS or Android app (max 4)..."
                className="flex-1 bg-transparent text-[13px] text-snow placeholder:text-ash focus:outline-none"
              />
              {searchingAdd && <Loader2 className="w-3.5 h-3.5 animate-spin text-gain" />}
            </div>

            {addResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 rounded-[6px] bg-graphite border border-hair-strong shadow-2xl overflow-hidden z-30 divide-y divide-hair">
                {addResults.map((r) => (
                  <button
                    key={`${r.platform}-${r.id}`}
                    type="button"
                    onClick={() => addAppId(r.id)}
                    className="w-full text-left flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-white/[0.05] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={r.icon} alt={r.name} className="w-8 h-8 rounded-lg shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1 py-0.2 rounded-[3px] bg-card-sub border border-hair font-mono-num text-[9px] uppercase text-bone shrink-0">
                            {r.platform === 'android' ? 'ANDROID' : 'iOS'}
                          </span>
                          <span className="text-[12.5px] font-semibold text-snow truncate">
                            {r.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-ash truncate">{r.developer}</div>
                      </div>
                    </div>
                    <Plus className="w-4 h-4 text-gain shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-bone">
          <Loader2 className="w-7 h-7 animate-spin text-gain" />
          <p className="text-[13.5px]">Hydrating live App Store telemetry &amp; RSS reviews...</p>
        </div>
      ) : (
        <>
          {/* Automated Verdict Banner */}
          {verdict && (
            <div className="rounded-[6px] bg-emerald-500/[0.07] border border-emerald-500/25 p-4 sm:p-5 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-gain shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-[11.5px] uppercase tracking-wider font-semibold text-gain">
                  Head-to-Head Analyst Verdict
                </div>
                <p className="text-[13.5px] text-snow leading-relaxed">{verdict}</p>
              </div>
            </div>
          )}

          {/* Overlaid Multi-Series Chart */}
          {entries.length > 0 && (
            <MultiSeriesComparisonChart apps={entries.map((e) => e.app)} />
          )}

          {/* Side-by-Side Comparison Matrix */}
          <div className="rounded-[6px] bg-graphite border border-hair overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-hair">
                  <th className="py-4 px-5 w-48 text-[11.5px] uppercase tracking-wider text-ash">
                    App Signal
                  </th>
                  {entries.map(({ app }) => (
                    <th key={app.id} className="py-4 px-5 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/apps/${app.platform}/${app.id}`}
                          className="flex items-center gap-3 group min-w-0"
                        >
                          <img
                            src={app.icon}
                            alt={app.name}
                            className="w-11 h-11 rounded-[5px] border border-hair shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-head font-semibold text-[14.5px] text-snow group-hover:underline truncate max-w-[165px]">
                              {app.name}
                            </div>
                            <div className="text-[11.5px] text-ash font-normal truncate max-w-[165px]">
                              {app.developer}
                            </div>
                          </div>
                        </Link>
                        {entries.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAppId(app.id)}
                            title="Remove app"
                            className="p-1 rounded-lg text-ash hover:text-loss cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-hair text-[13px]">
                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">
                    <div>Modeled Revenue / mo</div>
                    <div className="text-[10.5px] font-normal">Estimate · Not actual earnings</div>
                  </td>
                  {entries.map(({ app }) => (
                    <td key={app.id} className="py-3.5 px-5">
                      <div className="font-mono-num text-base font-semibold text-snow">
                        Est. {formatUsd(app.revenueMid)}/mo
                      </div>
                      <div className="font-mono-num text-[11.5px] text-ash">
                        {app.revenueRangeLabel}
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">Monthly Downloads</td>
                  {entries.map(({ app }) => (
                    <td key={app.id} className="py-3.5 px-5 font-mono-num text-bone">
                      <div className="text-snow font-semibold">{formatNum(app.downloadsMid)}/mo</div>
                      <div className="text-[11.5px] text-ash">{app.downloadsRangeLabel}</div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">Est. Revenue / Download</td>
                  {entries.map(({ app }) => (
                    <td key={app.id} className="py-3.5 px-5 font-mono-num font-semibold text-gain">
                      ${(app.revenueMid / Math.max(1, app.downloadsMid)).toFixed(2)} RPD
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">7-Day Velocity</td>
                  {entries.map(({ app }) => (
                    <td key={app.id} className="py-3.5 px-5 font-mono-num">
                      <span
                        className={`px-2.5 py-0.5 rounded-[5px] text-[12px] font-semibold ${
                          app.delta7dPct >= 0
                            ? 'bg-emerald-500/15 text-gain'
                            : 'bg-red-500/15 text-loss'
                        }`}
                      >
                        {app.delta7dPct >= 0 ? '+' : ''}
                        {app.delta7dPct.toFixed(1)}% ({formatUsd(app.delta7dUsd)})
                      </span>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">Store Rating &amp; Volume</td>
                  {entries.map(({ app }) => (
                    <td key={app.id} className="py-3.5 px-5 font-mono-num text-bone">
                      <span className="inline-flex items-center gap-1 text-snow font-semibold">
                        {app.rating.toFixed(2)}
                        <Star className="w-3.5 h-3.5 text-amber fill-amber" />
                      </span>{' '}
                      ({app.ratingCount.toLocaleString()})
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">Live Review Friction Rate</td>
                  {entries.map(({ app, reviewSynthesis }) => (
                    <td key={app.id} className="py-3.5 px-5">
                      <span
                        className={`font-mono-num font-semibold ${
                          reviewSynthesis.painPointRatePct >= 25 ? 'text-loss' : 'text-bone'
                        }`}
                      >
                        {reviewSynthesis.painPointRatePct}% (1–3★)
                      </span>
                      <div className="text-[11px] text-ash">
                        from {reviewSynthesis.totalSampled} recent reviews
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">Meta Ad Footprint</td>
                  {entries.map(({ app }) => (
                    <td key={app.id} className="py-3.5 px-5 font-mono-num text-snow">
                      <strong>{app.adsCount}</strong> active ·{' '}
                      <span className="text-gain">longest {app.longestAdDays}d</span>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">IAP Pricing Tiers</td>
                  {entries.map(({ app }) => (
                    <td key={app.id} className="py-3.5 px-5 space-y-1 font-mono-num text-[11.5px] text-bone">
                      {app.iapTiers.slice(0, 3).map((t) => (
                        <div key={t} className="truncate max-w-[200px]">
                          • {t}
                        </div>
                      ))}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3.5 px-5 text-ash font-medium">Primary Builder Wedge</td>
                  {entries.map(({ app, reviewSynthesis }) => (
                    <td key={app.id} className="py-3.5 px-5 text-[12px] text-bone leading-relaxed">
                      {reviewSynthesis.builderWedges[0]}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
