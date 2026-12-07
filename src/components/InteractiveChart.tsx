import React, { useMemo, useRef, useState } from 'react';
import type { AppRecord } from '../types/appmonkey';
import { formatNum, formatUsd } from '../utils/format';

type SeriesMode = 'revenue' | 'downloads' | 'ads';
type SpanWindow = '30d' | '79d' | '180d';

interface InteractiveChartProps {
  app: AppRecord;
}

export const InteractiveChart: React.FC<InteractiveChartProps> = ({ app }) => {
  const [mode, setMode] = useState<SeriesMode>('revenue');
  const [windowSpan, setWindowSpan] = useState<SpanWindow>('79d');
  const [showBand, setShowBand] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const series = useMemo(() => {
    const baseTrend = app.trend79d?.length ? app.trend79d : [92, 95, 97, 100];
    let indexedPoints: number[] = baseTrend;

    if (windowSpan === '30d') {
      indexedPoints = baseTrend.slice(-30);
    } else if (windowSpan === '180d') {
      const firstVal = baseTrend[0] || 90;
      const earlier: number[] = [];
      for (let i = 0; i < 101; i++) {
        const t = i / 100;
        const startVal = firstVal * 0.82;
        const wave = Math.sin(i * 0.19) * 2.1;
        earlier.push(Number((startVal + (firstVal - startVal) * t + wave).toFixed(1)));
      }
      indexedPoints = [...earlier, ...baseTrend];
    }

    const totalDays = indexedPoints.length;
    const now = Date.now();

    return indexedPoints.map((idxVal, i) => {
      const ratio = idxVal / 100;
      const dateObj = new Date(now - (totalDays - 1 - i) * 86400 * 1000);
      const dateLabel = dateObj.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });

      if (mode === 'revenue') {
        const mid = Math.round(app.revenueMid * ratio);
        const low = Math.round(app.revenueLow * ratio);
        const high = Math.round(app.revenueHigh * ratio);
        return { dateLabel, mid, low, high, index: idxVal };
      }
      if (mode === 'downloads') {
        const mid = Math.round(app.downloadsMid * ratio);
        const low = Math.round(app.downloadsLow * ratio);
        const high = Math.round(app.downloadsHigh * ratio);
        return { dateLabel, mid, low, high, index: idxVal };
      }
      const mid = Math.max(1, Math.round(app.adsCount * Math.pow(ratio, 1.3)));
      const low = Math.max(1, Math.round(mid * 0.75));
      const high = Math.round(mid * 1.3);
      return { dateLabel, mid, low, high, index: idxVal };
    });
  }, [app, mode, windowSpan]);

  const width = 760;
  const height = 250;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const { minVal, maxVal } = useMemo(() => {
    const lows = series.map((p) => (showBand ? p.low : p.mid));
    const highs = series.map((p) => (showBand ? p.high : p.mid));
    const lo = Math.min(...lows) * 0.9;
    const hi = Math.max(...highs) * 1.06;
    return { minVal: lo, maxVal: Math.max(lo + 1, hi) };
  }, [series, showBand]);

  const toX = (i: number) =>
    padLeft + (i / Math.max(1, series.length - 1)) * innerW;
  const toY = (v: number) =>
    padTop + innerH - ((v - minVal) / (maxVal - minVal)) * innerH;

  const midLinePoints = series
    .map((p, i) => `${toX(i).toFixed(1)},${toY(p.mid).toFixed(1)}`)
    .join(' ');

  const areaPoints = `${toX(0).toFixed(1)},${(padTop + innerH).toFixed(1)} ${midLinePoints} ${toX(
    series.length - 1
  ).toFixed(1)},${(padTop + innerH).toFixed(1)}`;

  const bandPolygonPoints = useMemo(() => {
    const upper = series.map((p, i) => `${toX(i).toFixed(1)},${toY(p.high).toFixed(1)}`);
    const lower = [...series]
      .reverse()
      .map((p, revIdx) => {
        const origIdx = series.length - 1 - revIdx;
        return `${toX(origIdx).toFixed(1)},${toY(p.low).toFixed(1)}`;
      });
    return [...upper, ...lower].join(' ');
  }, [series, minVal, maxVal]);

  const formatVal = (v: number) =>
    mode === 'revenue' ? formatUsd(v) : mode === 'downloads' ? formatNum(v) : `${Math.round(v)} ads`;

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(padLeft, Math.min(width - padRight, relX));
    const t = (clamped - padLeft) / innerW;
    const idx = Math.round(t * (series.length - 1));
    setHoverIdx(Math.max(0, Math.min(series.length - 1, idx)));
  };

  const activeIdx = hoverIdx !== null ? hoverIdx : series.length - 1;
  const activePoint = series[activeIdx] || series[0];
  const strokeColor = app.delta7dPct >= 0 ? 'var(--signal-gain)' : 'var(--signal-loss)';
  const gradId = React.useId();

  const yTicks = [0, 0.33, 0.66, 1].map((t) => minVal + (maxVal - minVal) * t);

  return (
    <div className="rounded-[6px] bg-card-sub/60 border border-hair p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="font-mono-num text-[10.5px] uppercase tracking-[0.1em] text-ash font-semibold">
            {activePoint?.dateLabel} ·{' '}
            {mode === 'revenue'
              ? 'Modeled Monthly Run Rate'
              : mode === 'downloads'
              ? 'Modeled Monthly Installs'
              : 'Active Meta Ad Velocity'}
          </div>
          <div className="flex flex-wrap items-baseline gap-3 mt-1">
            <span className="font-mono-num text-2xl font-semibold text-snow">
              {activePoint ? formatVal(activePoint.mid) : ''}
              {mode !== 'ads' ? '/mo' : ''}
            </span>
            {showBand && activePoint && (
              <span className="font-mono-num text-[11.5px] text-bone bg-graphite border border-hair px-2 py-0.5 rounded-[4px]">
                Band: {formatVal(activePoint.low)} – {formatVal(activePoint.high)}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex p-0.5 rounded-[5px] bg-graphite border border-hair">
            {(
              [
                ['revenue', 'Revenue'],
                ['downloads', 'Downloads'],
                ['ads', 'Meta Ads'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className={`px-2.5 py-1 rounded-[3px] text-[12px] font-medium cursor-pointer ${
                  mode === k ? 'bg-snow text-obsidian font-semibold' : 'text-bone hover:text-snow'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex p-0.5 rounded-[5px] bg-graphite border border-hair">
            {(['30d', '79d', '180d'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWindowSpan(w)}
                className={`px-2.5 py-1 rounded-[3px] font-mono-num text-[11.5px] cursor-pointer ${
                  windowSpan === w ? 'bg-snow text-obsidian font-semibold' : 'text-bone hover:text-snow'
                }`}
              >
                {w}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowBand((v) => !v)}
            className={`px-2.5 py-1 rounded-[5px] border font-mono-num text-[11.5px] font-semibold cursor-pointer ${
              showBand
                ? 'bg-vermilion/12 border-vermilion/40 text-vermilion'
                : 'bg-graphite border-hair text-ash hover:text-snow'
            }`}
          >
            ± Band
          </button>
        </div>
      </div>

      <div className="relative select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoverIdx(null)}
          className="w-full h-[220px] sm:h-[250px] cursor-crosshair overflow-visible"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {yTicks.map((tv, idx) => {
            const y = toY(tv);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--chart-grid)"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--ink-muted)"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatVal(tv)}
                </text>
              </g>
            );
          })}

          {showBand && (
            <polygon
              points={bandPolygonPoints}
              fill="var(--chart-band-fill)"
              stroke="var(--chart-band-stroke)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          <polygon points={areaPoints} fill={`url(#${gradId})`} />

          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={midLinePoints}
          />

          {[0, Math.floor(series.length / 2), series.length - 1].map((idx) => {
            const pt = series[idx];
            if (!pt) return null;
            return (
              <text
                key={idx}
                x={toX(idx)}
                y={height - 6}
                textAnchor={idx === 0 ? 'start' : idx === series.length - 1 ? 'end' : 'middle'}
                fill="var(--ink-muted)"
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {pt.dateLabel}
              </text>
            );
          })}

          {activePoint && (
            <g>
              <line
                x1={toX(activeIdx)}
                y1={padTop}
                x2={toX(activeIdx)}
                y2={padTop + innerH}
                stroke="var(--border-rule-strong)"
                strokeDasharray="3 3"
                strokeWidth="1.2"
              />
              {showBand && (
                <>
                  <circle cx={toX(activeIdx)} cy={toY(activePoint.high)} r="3" fill="var(--signal-vermilion)" />
                  <circle cx={toX(activeIdx)} cy={toY(activePoint.low)} r="3" fill="var(--signal-vermilion)" />
                </>
              )}
              <circle
                cx={toX(activeIdx)}
                cy={toY(activePoint.mid)}
                r="5"
                fill={strokeColor}
                stroke="var(--bg-sheet)"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

// ============================================================================
// Multi-App Overlaid Comparison Chart (Paper & Night Harmonized)
// ============================================================================
const SERIES_COLORS = ['#D94E28', '#156D45', '#1D4ED8', '#9A5B13'];

export const MultiSeriesComparisonChart: React.FC<{ apps: AppRecord[] }> = ({ apps }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const width = 780;
  const height = 240;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const length = 79;
  const allRevs = apps.flatMap((a) =>
    (a.trend79d || []).map((idxVal) => (a.revenueMid * idxVal) / 100)
  );
  const minVal = Math.min(...allRevs, 0) * 0.85;
  const maxVal = Math.max(...allRevs, 1000) * 1.08;

  const toX = (i: number) => padLeft + (i / (length - 1)) * innerW;
  const toY = (v: number) =>
    padTop + innerH - ((v - minVal) / Math.max(1, maxVal - minVal)) * innerH;

  const activeIdx = hoverIdx !== null ? hoverIdx : length - 1;
  const activeDate = new Date(Date.now() - (length - 1 - activeIdx) * 86400 * 1000).toLocaleDateString(
    'en-US',
    { month: 'short', day: 'numeric' }
  );

  return (
    <div className="rounded-[6px] bg-graphite border border-hair p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-num text-[10.5px] uppercase tracking-[0.12em] text-ash font-semibold">
            79-Day Overlaid Revenue Run Rate · {activeDate}
          </div>
          <div className="flex flex-wrap items-center gap-5 mt-1.5">
            {apps.map((a, idx) => {
              const color = SERIES_COLORS[idx % SERIES_COLORS.length];
              const ptIndex = a.trend79d?.[activeIdx] || 100;
              const val = Math.round((a.revenueMid * ptIndex) / 100);
              return (
                <div key={a.id} className="inline-flex items-center gap-2 text-[13px]">
                  <span
                    style={{ backgroundColor: color }}
                    className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                  />
                  <span className="text-bone font-medium truncate max-w-[150px]">
                    {a.name.split(':')[0].split('–')[0]}
                  </span>
                  <span className="font-mono-num font-semibold text-snow">{formatUsd(val)}/mo</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        onMouseMove={(e) => {
          if (!svgRef.current) return;
          const rect = svgRef.current.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * width;
          const t = Math.max(0, Math.min(1, (relX - padLeft) / innerW));
          setHoverIdx(Math.round(t * (length - 1)));
        }}
        onMouseLeave={() => setHoverIdx(null)}
        className="w-full h-[220px] cursor-crosshair"
      >
        {[0, 0.5, 1].map((t, i) => {
          const v = minVal + (maxVal - minVal) * t;
          const y = toY(v);
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--chart-grid)"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--ink-muted)"
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {formatUsd(v)}
              </text>
            </g>
          );
        })}

        {apps.map((a, idx) => {
          const color = SERIES_COLORS[idx % SERIES_COLORS.length];
          const pts = (a.trend79d || [])
            .map((iv, i) => `${toX(i).toFixed(1)},${toY((a.revenueMid * iv) / 100).toFixed(1)}`)
            .join(' ');
          const activeVal = (a.revenueMid * (a.trend79d?.[activeIdx] || 100)) / 100;
          return (
            <g key={a.id}>
              <polyline
                fill="none"
                stroke={color}
                strokeWidth="2.3"
                strokeLinecap="round"
                points={pts}
              />
              <circle
                cx={toX(activeIdx)}
                cy={toY(activeVal)}
                r="4.5"
                fill={color}
                stroke="var(--bg-sheet)"
                strokeWidth="2"
              />
            </g>
          );
        })}

        <line
          x1={toX(activeIdx)}
          y1={padTop}
          x2={toX(activeIdx)}
          y2={padTop + innerH}
          stroke="var(--border-rule-strong)"
          strokeDasharray="3 3"
        />
      </svg>
    </div>
  );
};
