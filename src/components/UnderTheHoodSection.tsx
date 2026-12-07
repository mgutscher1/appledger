import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe, Layers, ShieldCheck, Star, Tag } from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import { formatNum, formatUsd } from '../utils/format';
import { InteractiveChart } from './InteractiveChart';

const DOSSIER_TABS = [
  'Overview',
  'Revenue trend',
  'Competitors',
  'Advertising',
  'Reviews',
  'Store listing',
  'Versions',
] as const;

type DossierTab = (typeof DOSSIER_TABS)[number];

export const UnderTheHoodSection: React.FC = () => {
  const { apps } = useAppMonkey();
  const [activeTab, setActiveTab] = useState<DossierTab>('Overview');

  const finch = apps.find((a) => a.id === '1528595748') || apps[0];
  if (!finch) return null;

  const competitors = apps
    .filter((a) => a.id !== finch.id && a.nicheSlug === finch.nicheSlug)
    .slice(0, 4);

  return (
    <section>
      <div className="ledger-rule-double py-3 mb-6 flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono-num text-[11.5px] font-semibold text-vermilion">§ 06</span>
          <h2 className="font-editorial text-3xl text-snow">
            Anatomy of an AppLedger Dossier
          </h2>
        </div>
        <Link
          to={`/apps/${finch.platform}/${finch.id}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[5px] bg-snow text-obsidian text-[12.5px] font-semibold hover:opacity-90"
        >
          <span>Open Full {finch.name.split(':')[0]} Dossier</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="rounded-[6px] bg-graphite border border-hair p-5 sm:p-6">
        {/* Dossier Masthead */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-hair">
          <div className="flex items-center gap-4">
            <img
              src={finch.icon}
              alt={finch.name}
              className="w-15 h-15 rounded-[12px] border border-hair object-cover"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-editorial text-3xl text-snow">{finch.name}</h3>
                <span className="px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair font-mono-num text-[10.5px] text-bone">
                  iOS · {finch.category}
                </span>
              </div>
              <p className="text-[12.5px] text-ash mt-0.5">
                {finch.developer} · <span className="font-mono-num">{finch.bundleId}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2 font-mono-num text-[11px] text-bone">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair">
                  <Star className="w-3 h-3 text-amber fill-amber" />
                  <strong className="text-snow">{finch.rating.toFixed(2)}</strong> (
                  {finch.ratingCount.toLocaleString()})
                </span>
                <span className="px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair">
                  Released {finch.releaseDate}
                </span>
                <span className="px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair">
                  {finch.iapTiers.length} IAP tiers
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-[5px] bg-card-sub border border-hair px-4 py-2.5 min-w-[170px]">
              <div className="font-mono-num text-[10.5px] uppercase text-ash">Gross Run Rate</div>
              <div className="font-mono-num text-xl font-semibold text-snow mt-0.5">
                {formatUsd(finch.revenueMid)}/mo
              </div>
              <div className="font-mono-num text-[11px] text-bone">{finch.revenueRangeLabel}</div>
            </div>
            <div className="rounded-[5px] bg-card-sub border border-hair px-4 py-2.5 min-w-[170px]">
              <div className="font-mono-num text-[10.5px] uppercase text-ash">Monthly Installs</div>
              <div className="font-mono-num text-xl font-semibold text-snow mt-0.5">
                {formatNum(finch.downloadsMid)}/mo
              </div>
              <div className="font-mono-num text-[11px] text-bone">{finch.downloadsRangeLabel}</div>
            </div>
          </div>
        </div>

        {/* Squared Ledger Section Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-3.5 border-b border-hair">
          {DOSSIER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 px-3 py-1.5 rounded-[4px] text-[12px] font-semibold transition-colors cursor-pointer ${
                activeTab === tab
                  ? 'bg-snow text-obsidian'
                  : 'bg-card-sub text-bone hover:text-snow border border-hair'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="pt-5">
          {activeTab === 'Overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-[5px] bg-card-sub/65 border border-hair p-4">
                  <div className="flex items-center gap-2 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-ash mb-2">
                    <ShieldCheck className="w-4 h-4 text-gain" />
                    <span>Telemetry Inputs</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {finch.signals.map((sig) => (
                      <span
                        key={sig}
                        className="px-2 py-0.5 rounded-[3px] bg-graphite border border-hair font-mono-num text-[11px] text-bone"
                      >
                        {sig}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-[5px] bg-card-sub/65 border border-hair p-4">
                  <div className="flex items-center gap-2 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-ash mb-2">
                    <Tag className="w-4 h-4 text-vermilion" />
                    <span>Detected IAP Price Ladder</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 text-[11.5px] font-mono-num text-snow">
                    {finch.iapTiers.slice(0, 5).map((tier) => (
                      <div
                        key={tier}
                        className="px-2.5 py-1.5 rounded-[4px] bg-graphite border border-hair truncate"
                      >
                        {tier}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="flex items-center justify-between mb-2.5 font-mono-num text-[11.5px]">
                  <span className="text-ash uppercase">Conversion Funnel Architecture</span>
                  <Link to="/screens/ux" className="text-vermilion font-semibold hover:underline">
                    All funnel teardowns →
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {finch.uxScreens.map((scr, idx) => (
                    <div
                      key={scr.id}
                      style={{ borderTop: `3px solid ${scr.accent}` }}
                      className="rounded-[5px] bg-card-sub/55 border border-hair p-3 flex flex-col justify-between h-[200px]"
                    >
                      <div className="flex items-center justify-between font-mono-num text-[10px]">
                        <span className="text-ash">STEP 0{idx + 1}</span>
                        <span className="px-1.5 py-0.2 rounded-[3px] bg-graphite border border-hair text-snow">
                          {scr.stepType}
                        </span>
                      </div>
                      <div className="my-auto">
                        <div className="font-head font-semibold text-[13px] text-snow leading-snug mb-1">
                          {scr.title}
                        </div>
                        <p className="text-[11.5px] text-bone leading-relaxed">{scr.caption}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'Revenue trend' && <InteractiveChart app={finch} />}

          {activeTab === 'Competitors' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {competitors.map((comp) => (
                <Link
                  key={comp.id}
                  to={`/apps/${comp.platform}/${comp.id}`}
                  className="rounded-[5px] bg-card-sub/60 border border-hair p-4 hover:border-hair-strong transition-colors"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <img src={comp.icon} alt={comp.name} className="w-10 h-10 rounded-[7px]" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[13.5px] text-snow truncate">
                        {comp.name}
                      </div>
                      <div className="text-[11.5px] text-ash truncate">{comp.developer}</div>
                    </div>
                  </div>
                  <div className="font-mono-num text-[12.5px] text-snow font-semibold">
                    {comp.revenueRangeLabel}
                  </div>
                </Link>
              ))}
            </div>
          )}

          {activeTab === 'Advertising' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {finch.ads.map((ad) => (
                <div key={ad.id} className="rounded-[5px] bg-card-sub/60 border border-hair p-4">
                  <div className="flex items-center justify-between font-mono-num text-[11px] mb-2">
                    <span className="text-gain font-semibold">LIVE {ad.runningDays}D</span>
                    <span className="text-ash">{ad.format}</span>
                  </div>
                  <div className="font-editorial text-xl text-snow mb-1.5">“{ad.hookText}”</div>
                  <p className="text-[12.5px] text-bone">{ad.bodyCopy}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'Reviews' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {finch.reviews.map((rev) => (
                <div key={rev.id} className="rounded-[5px] bg-card-sub/60 border border-hair p-4">
                  <div className="flex items-center justify-between text-[12px] mb-1.5">
                    <span className="text-amber font-mono-num">{'★'.repeat(rev.rating)}</span>
                    <span className="text-ash font-mono-num">{rev.date}</span>
                  </div>
                  <div className="font-semibold text-snow text-[13.5px] mb-1">{rev.title}</div>
                  <p className="text-[12.5px] text-bone">{rev.body}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'Store listing' && (
            <div className="rounded-[5px] bg-card-sub/60 border border-hair p-4 space-y-2">
              <div className="flex items-center gap-2 font-mono-num text-[11.5px] text-ash">
                <Globe className="w-3.5 h-3.5" />
                <span>Storefront `en-US` · {finch.localesHeld} locales active</span>
              </div>
              <p className="text-[13.5px] text-bone leading-relaxed">{finch.description}</p>
            </div>
          )}

          {activeTab === 'Versions' && (
            <div className="space-y-2">
              {finch.versions.map((v) => (
                <div
                  key={v.version}
                  className="rounded-[5px] bg-card-sub/60 border border-hair px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3">
                    <Layers className="w-4 h-4 text-ash" />
                    <span className="font-mono-num font-semibold text-snow">v{v.version}</span>
                    <span className="text-[13px] text-bone">{v.notes}</span>
                  </div>
                  <span className="font-mono-num text-[11.5px] text-ash shrink-0">{v.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
