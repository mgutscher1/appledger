import React from 'react';

interface SparklineProps {
  data: number[];
  positive?: boolean;
  height?: number;
  className?: string;
}

export const Sparkline: React.FC<SparklineProps> = ({
  data,
  positive = true,
  height = 68,
  className = '',
}) => {
  if (!data || data.length < 2) return null;

  const width = 320;
  const min = Math.min(...data) - 1.5;
  const max = Math.max(...data) + 1.5;
  const span = Math.max(1, max - min);

  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * width;
    const y = height - ((val - min) / span) * (height - 10) - 5;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const strokeColor = positive ? 'var(--signal-gain)' : 'var(--signal-loss)';
  const gradId = React.useId();
  const baselineY = height - ((100 - min) / span) * (height - 10) - 5;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full overflow-visible ${className}`}
      preserveAspectRatio="none"
      aria-label="79-day trend sparkline"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.2" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      {baselineY > 4 && baselineY < height - 4 && (
        <line
          x1="0"
          y1={baselineY}
          x2={width}
          y2={baselineY}
          stroke="var(--border-rule-strong)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
      )}
      <polygon
        points={`0,${height} ${points.join(' ')} ${width},${height}`}
        fill={`url(#${gradId})`}
      />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points.join(' ')}
      />
    </svg>
  );
};
