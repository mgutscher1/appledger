import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import type { AppRecord } from '../types/appmonkey';

export const PhoneShowcase: React.FC<{ app: AppRecord }> = ({ app }) => {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const screenshots = app.screenshots || [];

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight' && screenshots.length > 0) {
        setLightboxIdx((prev) => ((prev ?? 0) + 1) % screenshots.length);
      }
      if (e.key === 'ArrowLeft' && screenshots.length > 0) {
        setLightboxIdx((prev) => ((prev ?? 0) - 1 + screenshots.length) % screenshots.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, screenshots.length]);

  const stepTags = ['Value Prop', 'Onboarding Flow', 'Core Habit Loop', 'Paywall / Trial', 'Widgets & Sync', 'Social Proof'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-editorial text-2xl text-snow">
            Storefront &amp; Onboarding UX Frames (`en-US`)
          </h3>
          <p className="text-[12.5px] text-ash">
            {screenshots.length > 0
              ? `${screenshots.length} live high-res App Store frames · Click any iPhone bezel to inspect full screen`
              : 'Modeled onboarding & paywall conversion funnel'}
          </p>
        </div>
      </div>

      {screenshots.length > 0 ? (
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-3">
          {screenshots.map((url, idx) => (
            <button
              key={url}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group shrink-0 text-left focus:outline-none cursor-pointer"
            >
              {/* Brushed Graphite Device Frame */}
              <div className="relative w-[192px] rounded-[26px] p-[6px] bg-[#1e1e1c] border border-hair-strong shadow-md group-hover:border-vermilion transition-colors">
                {/* Dynamic Island */}
                <div className="absolute top-3 left-1/2 -translate-x-1/2 w-14 h-3.5 rounded-full bg-black z-10 border border-white/5" />

                <div className="relative rounded-[23px] overflow-hidden bg-obsidian aspect-[9/19.5]">
                  <img
                    src={url}
                    alt={`${app.name} screen ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-end justify-end p-2.5">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full bg-black/75 text-snow border border-white/15">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-2 px-1 flex items-center justify-between text-[11.5px]">
                <span className="font-mono-num text-ash">0{idx + 1}</span>
                <span className="text-bone font-medium">{stepTags[idx] || 'Feature'}</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {app.uxScreens.map((scr, idx) => (
            <div
              key={scr.id}
              style={{ borderTop: `3px solid ${scr.accent}` }}
              className="rounded-[6px] bg-card-sub/60 border border-hair p-4 flex flex-col justify-between min-h-[180px]"
            >
              <div className="flex items-center justify-between font-mono-num text-[10.5px]">
                <span className="text-ash">STEP 0{idx + 1}</span>
                <span className="px-2 py-0.5 rounded-[3px] bg-graphite border border-hair text-snow font-medium">
                  {scr.stepType}
                </span>
              </div>
              <div className="my-3">
                <div className="font-head font-semibold text-snow text-[14.5px] mb-1">
                  {scr.title}
                </div>
                <p className="text-[12.5px] text-bone leading-relaxed">{scr.caption}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxIdx !== null && screenshots[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full rounded-[6px] bg-graphite border border-hair-strong p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
          >
            <button
              type="button"
              aria-label="Close lightbox"
              onClick={() => setLightboxIdx(null)}
              className="absolute top-3.5 right-3.5 p-2 rounded-full bg-card-sub border border-hair text-bone hover:text-snow cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="md:col-span-7 flex items-center justify-center">
              <div className="w-[260px] sm:w-[290px] rounded-[34px] p-[8px] bg-zinc-800 border border-white/20 shadow-2xl">
                <img
                  src={screenshots[lightboxIdx]}
                  alt={`${app.name} zoom ${lightboxIdx + 1}`}
                  className="w-full rounded-[26px] object-cover"
                />
              </div>
            </div>

            <div className="md:col-span-5 space-y-4">
              <div className="font-mono-num text-[11.5px] text-gain uppercase">
                Frame 0{lightboxIdx + 1} of 0{screenshots.length} · {stepTags[lightboxIdx] || 'Storefront'}
              </div>
              <h4 className="font-head text-xl font-semibold text-snow">{app.name}</h4>
              <p className="text-[13.5px] text-bone leading-relaxed">
                {app.uxScreens[lightboxIdx % app.uxScreens.length]?.caption ||
                  'High-contrast headline typography paired with single-action UI preview to maximize App Store impression-to-install conversion.'}
              </p>

              <div className="rounded-xl bg-card-sub border border-hair p-3.5 text-[12px] space-y-1">
                <div className="text-ash">Detected IAP Anchor</div>
                <div className="font-mono-num font-semibold text-snow">
                  {app.iapTiers[1] || app.iapTiers[0] || 'Free · In-App Purchases'}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + screenshots.length) % screenshots.length)
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full bg-card-sub border border-hair text-[12.5px] text-snow hover:bg-card-hover cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % screenshots.length)}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full bg-snow text-obsidian text-[12.5px] font-semibold cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
