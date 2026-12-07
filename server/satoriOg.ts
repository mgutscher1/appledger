import type { AppRecord } from '../src/types/appmonkey.ts';

function formatMoneyCompact(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}K`;
  return `${sign}$${Math.round(abs)}`;
}

function formatCountCompact(val: number): string {
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}K`;
  return `${Math.round(val)}`;
}

function escXml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/**
 * Shared Satori React-element VNode builder (used by both Node `satori` and Browser `satori`).
 * Every element uses flexbox (`display: 'flex'`) per Vercel Satori layout requirements.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildSatoriAppVNode(app: AppRecord): any {
  const storeBadge =
    app.platform === 'android'
      ? `GOOGLE PLAY · ${app.id}`
      : `IOS APP STORE · ID ${app.id}`;
  const revRange =
    app.revenueLow && app.revenueHigh
      ? `Est. ${formatMoneyCompact(app.revenueLow)} – ${formatMoneyCompact(app.revenueHigh)}/mo`
      : app.revenueRangeLabel;
  const dlRange =
    app.downloadsLow && app.downloadsHigh
      ? `Est. ${formatCountCompact(app.downloadsLow)} – ${formatCountCompact(app.downloadsHigh)}/mo`
      : `${app.downloadsRangeLabel}/mo`;
  const thirdLabel =
    app.platform === 'android' && app.exactInstalls
      ? 'VERIFIED LIFETIME INSTALLS'
      : 'PRICING & MONETIZATION';
  const thirdValue =
    app.platform === 'android' && app.exactInstalls
      ? app.exactInstalls.toLocaleString()
      : truncate(app.priceLabel || 'Free + IAP', 20);

  return {
    type: 'div',
    props: {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '52px 60px',
        backgroundColor: '#0A0D12',
        backgroundImage:
          'radial-gradient(circle at 88% 14%, rgba(16, 185, 129, 0.18), transparent 46%), radial-gradient(circle at 12% 90%, rgba(245, 158, 11, 0.12), transparent 44%)',
        color: '#F4F6F9',
        fontFamily: 'Plus Jakarta Sans, Inter, sans-serif',
      },
      children: [
        // Top Header Row
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: { display: 'flex', alignItems: 'center', gap: '12px' },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          width: '34px',
                          height: '34px',
                          borderRadius: '8px',
                          backgroundColor: '#10B981',
                          color: '#080A0E',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '18px',
                        },
                        children: 'A',
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '22px',
                          fontWeight: 700,
                          letterSpacing: '-0.02em',
                        },
                        children: 'AppLedger Intelligence',
                      },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    padding: '8px 16px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    border: '1px solid rgba(16, 185, 129, 0.35)',
                    color: '#34D399',
                    fontSize: '15px',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  },
                  children: truncate(storeBadge, 46),
                },
              },
            ],
          },
        },

        // Middle App Hero
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '28px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    width: '112px',
                    height: '112px',
                    borderRadius: '26px',
                    backgroundColor: '#141B26',
                    border: '2px solid rgba(255,255,255,0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '42px',
                    fontWeight: 700,
                    color: '#F4F6F9',
                  },
                  children: truncate((app.name || 'A').slice(0, 2).toUpperCase(), 2),
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    maxWidth: '910px',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '46px',
                          fontWeight: 700,
                          lineHeight: 1.12,
                          letterSpacing: '-0.025em',
                          color: '#FFFFFF',
                        },
                        children: truncate(app.name, 46),
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px',
                          fontSize: '21px',
                          color: '#9BA3B0',
                        },
                        children: `${truncate(app.developer, 34)}  ·  ${app.category}  ·  ★ ${app.rating.toFixed(
                          2
                        )} (${app.ratingCount.toLocaleString()} ratings)`,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },

        // 3 KPI Cards
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              gap: '20px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '22px 24px',
                    borderRadius: '14px',
                    backgroundColor: '#11161F',
                    border: '1px solid rgba(255,255,255,0.09)',
                    gap: '8px',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '13px',
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          color: '#9BA3B0',
                        },
                        children: 'MODELED MONTHLY REVENUE',
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '29px',
                          fontWeight: 700,
                          color: '#34D399',
                        },
                        children: revRange,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: '13px', color: '#F59E0B' },
                        children: 'Estimate · Not actual earnings',
                      },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '22px 24px',
                    borderRadius: '14px',
                    backgroundColor: '#11161F',
                    border: '1px solid rgba(255,255,255,0.09)',
                    gap: '8px',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '13px',
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          color: '#9BA3B0',
                        },
                        children: 'MODELED MONTHLY DOWNLOADS',
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '29px',
                          fontWeight: 700,
                          color: '#F4F6F9',
                        },
                        children: dlRange,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: '13px', color: '#9BA3B0' },
                        children: 'Confidence-band store telemetry',
                      },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '22px 24px',
                    borderRadius: '14px',
                    backgroundColor: '#11161F',
                    border: '1px solid rgba(255,255,255,0.09)',
                    gap: '8px',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '13px',
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          color: '#9BA3B0',
                        },
                        children: thirdLabel,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '29px',
                          fontWeight: 700,
                          color: '#FBBF24',
                        },
                        children: thirdValue,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: { fontSize: '13px', color: '#9BA3B0' },
                        children: `Live ${app.platform === 'android' ? 'Google Play' : 'App Store'} dossier`,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },

        // Footer
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '15px',
              color: '#7E8796',
            },
            children: [
              {
                type: 'div',
                props: {
                  children:
                    'Modeled estimates derived from public store signals — not actual publisher earnings.',
                },
              },
              {
                type: 'div',
                props: {
                  style: { color: '#F4F6F9', fontWeight: 700 },
                  children: `appledger.us/apps/${app.platform}/${app.id}`,
                },
              },
            ],
          },
        },
      ],
    },
  };
}

/**
 * Edge-safe 1200x630 SVG OpenGraph card serializer matching the Satori layout 1:1
 * for sub-10ms Cloudflare Worker responses before/without dynamic WASM compilation.
 */
export function renderEdgeOgSvg(app: AppRecord): string {
  const storeBadge =
    app.platform === 'android'
      ? `GOOGLE PLAY · ${app.id}`
      : `IOS APP STORE · ID ${app.id}`;
  const revRange =
    app.revenueLow && app.revenueHigh
      ? `Est. ${formatMoneyCompact(app.revenueLow)} – ${formatMoneyCompact(app.revenueHigh)}/mo`
      : app.revenueRangeLabel;
  const dlRange =
    app.downloadsLow && app.downloadsHigh
      ? `Est. ${formatCountCompact(app.downloadsLow)} – ${formatCountCompact(app.downloadsHigh)}/mo`
      : `${app.downloadsRangeLabel}/mo`;
  const thirdLabel =
    app.platform === 'android' && app.exactInstalls
      ? 'VERIFIED LIFETIME INSTALLS'
      : 'PRICING & MONETIZATION';
  const thirdValue =
    app.platform === 'android' && app.exactInstalls
      ? app.exactInstalls.toLocaleString()
      : truncate(app.priceLabel || 'Free + IAP', 20);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="g1" cx="88%" cy="14%" r="48%">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0A0D12" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="12%" cy="90%" r="44%">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#0A0D12" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#0A0D12"/>
  <rect width="1200" height="630" fill="url(#g1)"/>
  <rect width="1200" height="630" fill="url(#g2)"/>

  <!-- Header -->
  <rect x="60" y="52" width="36" height="36" rx="8" fill="#10B981"/>
  <text x="78" y="77" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="19" font-weight="700" fill="#080A0E">A</text>
  <text x="110" y="77" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="22" font-weight="700" fill="#F4F6F9">AppLedger Intelligence</text>

  <rect x="800" y="48" width="340" height="40" rx="20" fill="#10B981" fill-opacity="0.12" stroke="#10B981" stroke-opacity="0.38"/>
  <text x="970" y="73" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13.5" font-weight="700" fill="#34D399">${escXml(
    truncate(storeBadge, 36)
  )}</text>

  <!-- App Hero -->
  <rect x="60" y="155" width="112" height="112" rx="26" fill="#141B26" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="2"/>
  <text x="116" y="226" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="42" font-weight="700" fill="#FFFFFF">${escXml(
    (app.name || 'A').slice(0, 2).toUpperCase()
  )}</text>

  <text x="200" y="205" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="44" font-weight="700" fill="#FFFFFF">${escXml(
    truncate(app.name, 42)
  )}</text>
  <text x="200" y="246" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="20" fill="#9BA3B0">${escXml(
    truncate(app.developer, 32)
  )}  ·  ${escXml(app.category)}  ·  ★ ${app.rating.toFixed(2)} (${app.ratingCount.toLocaleString()} ratings)</text>

  <!-- 3 KPI Boxes -->
  <g transform="translate(60, 336)">
    <rect width="346" height="168" rx="14" fill="#11161F" stroke="#FFFFFF" stroke-opacity="0.1"/>
    <text x="24" y="42" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#9BA3B0" letter-spacing="1">MODELED MONTHLY REVENUE</text>
    <text x="24" y="96" font-family="JetBrains Mono, monospace" font-size="27" font-weight="700" fill="#34D399">${escXml(
      revRange
    )}</text>
    <text x="24" y="138" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="14" fill="#F59E0B">Estimate · Not actual earnings</text>
  </g>

  <g transform="translate(427, 336)">
    <rect width="346" height="168" rx="14" fill="#11161F" stroke="#FFFFFF" stroke-opacity="0.1"/>
    <text x="24" y="42" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#9BA3B0" letter-spacing="1">MODELED MONTHLY DOWNLOADS</text>
    <text x="24" y="96" font-family="JetBrains Mono, monospace" font-size="27" font-weight="700" fill="#F4F6F9">${escXml(
      dlRange
    )}</text>
    <text x="24" y="138" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="14" fill="#9BA3B0">Confidence-band store telemetry</text>
  </g>

  <g transform="translate(794, 336)">
    <rect width="346" height="168" rx="14" fill="#11161F" stroke="#FFFFFF" stroke-opacity="0.1"/>
    <text x="24" y="42" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#9BA3B0" letter-spacing="1">${escXml(
      thirdLabel
    )}</text>
    <text x="24" y="96" font-family="JetBrains Mono, monospace" font-size="27" font-weight="700" fill="#FBBF24">${escXml(
      thirdValue
    )}</text>
    <text x="24" y="138" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="14" fill="#9BA3B0">Live ${
      app.platform === 'android' ? 'Google Play' : 'App Store'
    } dossier</text>
  </g>

  <!-- Footer -->
  <text x="60" y="576" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="15" fill="#7E8796">Modeled estimates derived from public store signals — not actual publisher earnings.</text>
  <text x="1140" y="576" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="15" font-weight="700" fill="#F4F6F9">appledger.us/apps/${escXml(
    app.platform
  )}/${escXml(app.id)}</text>
</svg>`;
}

export function renderTeardownOgSvg(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0A0D12"/>
  <rect x="60" y="54" width="260" height="36" rx="18" fill="#10B981" fill-opacity="0.14" stroke="#10B981" stroke-opacity="0.4"/>
  <text x="190" y="77" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="#34D399">VERIFIED REVIEW TEARDOWN</text>
  <text x="60" y="175" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="44" font-weight="700" fill="#FFFFFF">What Scroll The Bible’s App Store</text>
  <text x="60" y="230" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="44" font-weight="700" fill="#FFFFFF">reviews teach you about building</text>
  <text x="60" y="285" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="44" font-weight="700" fill="#34D399">a Bible app (Official iOS ID 6756558351)</text>
  <text x="60" y="365" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="21" fill="#9BA3B0">3 verified findings from 23,098+ iOS ratings (4.83★) · Paywall friction, doomscroll replacement &amp; widgets</text>
  <text x="60" y="566" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700" fill="#F4F6F9">appledger.us/teardowns/scroll-the-bible-reviews</text>
</svg>`;
}
