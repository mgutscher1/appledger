import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Play, Plus } from 'lucide-react';
import { useAppMonkey } from '../context/AppMonkeyContext';
import type { AppRecord } from '../types/appmonkey';

const AdLedgerSheet: React.FC<{ app: AppRecord }> = ({ app }) => {
  const { isFollowed, toggleFollow } = useAppMonkey();
  const scrollRef = useRef<HTMLDivElement>(null);
  const followed = isFollowed(app.id);

  const scrollByAmount = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 270, behavior: 'smooth' });
  };

  return (
    <div className="rounded-[6px] bg-graphite border border-hair p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Advertiser Unit Economics */}
      <div className="lg:col-span-4 flex flex-col justify-between gap-5 lg:border-r lg:border-hair lg:pr-6">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="px-2 py-0.5 rounded-[3px] bg-card-sub border border-hair font-mono-num text-[10.5px] uppercase text-bone">
              {app.ads[0]?.category || app.category} · {app.platform.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={() => toggleFollow(app.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-[11.5px] font-semibold border cursor-pointer ${
                followed
                  ? 'bg-gain/12 border-gain/35 text-gain'
                  : 'bg-card-sub border-hair text-snow hover:border-hair-strong'
              }`}
            >
              {followed ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              <span>{followed ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          <Link
            to={`/apps/${app.platform}/${app.id}`}
            className="flex items-center gap-3.5 group mb-4"
          >
            <img
              src={app.icon}
              alt={app.name}
              className="w-12 h-12 rounded-[9px] object-cover border border-hair shrink-0"
            />
            <div className="min-w-0">
              <h3 className="font-head text-[17px] font-semibold text-snow group-hover:underline truncate">
                {app.name}
              </h3>
              <p className="text-[12px] text-ash truncate">{app.developer}</p>
            </div>
          </Link>

          <dl className="divide-y divide-hair text-[12.5px] border-y border-hair">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-ash">Modeled Revenue (Est.)</dt>
              <dd className="font-mono-num font-semibold text-snow">
                {app.revenueRangeLabel.replace(' /mo', '')}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-ash">Monthly Installs</dt>
              <dd className="font-mono-num text-bone">{app.downloadsRangeLabel}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-ash">Active Meta Creatives</dt>
              <dd className="font-mono-num font-semibold text-snow">
                {app.adsCount} · <span className="text-vermilion">max {app.longestAdDays}d</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Link
            to={`/ads?app=${app.id}`}
            className="flex-1 text-center px-3.5 py-2 rounded-[5px] bg-snow text-obsidian text-[12.5px] font-semibold hover:opacity-90 transition-opacity"
          >
            Inspect Ad Blueprint
          </Link>
          <Link
            to={`/apps/${app.platform}/${app.id}`}
            className="px-3 py-2 rounded-[5px] bg-card-sub border border-hair text-[12.5px] font-medium text-snow hover:border-hair-strong"
          >
            Dossier →
          </Link>
        </div>
      </div>

      {/* Right Column: Paid Social Creative Tear-Sheets */}
      <div className="lg:col-span-8 flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="font-mono-num text-[11.5px] text-ash">
            Showing {app.ads.length} tear-sheets · <strong className="text-snow">{app.adsCount} active creatives indexed</strong>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous creatives"
              onClick={() => scrollByAmount(-1)}
              className="w-7 h-7 rounded-[4px] bg-card-sub border border-hair flex items-center justify-center text-bone hover:text-snow cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next creatives"
              onClick={() => scrollByAmount(1)}
              className="w-7 h-7 rounded-[4px] bg-card-sub border border-hair flex items-center justify-center text-bone hover:text-snow cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {app.ads.map((ad) => (
            <div
              key={ad.id}
              className="shrink-0 w-[230px] rounded-[5px] bg-card-sub/55 border border-hair overflow-hidden flex flex-col justify-between hover:border-hair-strong transition-colors"
            >
              <div
                style={{ borderTop: `3px solid ${ad.accentFrom}` }}
                className="p-3.5 min-h-[185px] bg-card-sub flex flex-col justify-between border-b border-hair"
              >
                <div className="flex items-center justify-between gap-1.5 font-mono-num text-[10px]">
                  <span className="px-1.5 py-0.5 rounded-[3px] bg-gain/15 text-gain font-semibold">
                    LIVE {ad.runningDays}D
                  </span>
                  <span className="px-1.5 py-0.5 rounded-[3px] bg-graphite border border-hair text-ash">
                    {ad.format}
                  </span>
                </div>

                <p className="font-editorial text-[20px] leading-snug text-snow my-3">
                  “{ad.hookText}”
                </p>

                <div className="flex items-center justify-between font-mono-num text-[10.5px] text-ash">
                  <span>{ad.impressionsBand} views</span>
                  {ad.format === 'Video' && (
                    <span className="inline-flex items-center gap-1 text-vermilion font-semibold">
                      <Play className="w-3 h-3 fill-current" />
                      9:16
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 bg-graphite space-y-2">
                <p className="text-[12px] text-bone line-clamp-2 leading-relaxed">{ad.bodyCopy}</p>
                <div className="flex items-center justify-between pt-1 font-mono-num text-[10.5px]">
                  <span className="text-ash">CTA</span>
                  <Link
                    to={`/ads?app=${app.id}`}
                    className="font-semibold text-vermilion hover:underline"
                  >
                    {ad.ctaLabel} →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AdShowcaseSection: React.FC = () => {
  const { apps } = useAppMonkey();
  const featured = ['6756558351', '6478942469']
    .map((id) => apps.find((a) => a.id === id))
    .filter((a): a is AppRecord => Boolean(a));

  if (!featured.length) return null;

  return (
    <section>
      <div className="ledger-rule-double py-3 mb-6 flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono-num text-[11.5px] font-semibold text-vermilion">§ 05</span>
          <h2 className="font-editorial text-3xl text-snow">
            Paid Social Longevity Archive (60+ Day Survivors)
          </h2>
        </div>
        <Link
          to="/ads"
          className="inline-flex items-center gap-1 font-mono-num text-[12px] font-semibold text-snow hover:text-vermilion"
        >
          <span>Full Paid Social Archive</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="space-y-5">
        {featured.map((app) => (
          <AdLedgerSheet key={app.id} app={app} />
        ))}
      </div>
    </section>
  );
};
