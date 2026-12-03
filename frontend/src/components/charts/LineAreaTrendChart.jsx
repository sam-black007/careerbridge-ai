import { useId, useState } from 'react';
import {
  buildAreaPath,
  buildLinePath,
  buildLinePoints,
  formatCompactCount,
} from './chartUtils';

/**
 * Responsive SVG viewBox Line / Area Trend Chart in Carbon Noir palette.
 */
export default function LineAreaTrendChart({
  data = [],
  width = 560,
  height = 220,
  strokeColor = '#8275FF',
  showArea = true,
  showGrid = true,
  valueFormatter = formatCompactCount,
  ariaLabel = 'Trend chart',
  emptyMessage = 'No trend data available.',
  className = '',
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const gradientId = useId();

  const padding = { top: 18, right: 20, bottom: 32, left: 44 };
  const { points, scale, plotHeight, baselineY } = buildLinePoints(data, {
    width,
    height,
    padding,
  });

  if (points.length === 0) {
    return (
      <div
        role="status"
        className={`flex min-h-[160px] items-center justify-center rounded-lg border border-dashed border-[#292938] bg-[#0B0B10] px-4 py-6 text-xs text-[#C5C7D0]/70 ${className}`}
      >
        {emptyMessage}
      </div>
    );
  }

  const linePath = buildLinePath(points);
  const areaPath = showArea ? buildAreaPath(points, baselineY) : '';
  const span = Math.max(1e-6, scale.domainMax - scale.domainMin);
  const activePoint = activeIndex !== null ? points[activeIndex] ?? null : null;

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        aria-live="polite"
        className="flex min-h-[28px] items-center justify-between rounded-md border border-[#292938] bg-[#0B0B10] px-3 py-1 text-xs"
      >
        {activePoint ? (
          <>
            <span className="font-medium text-white">{activePoint.label}</span>
            <span className="font-mono text-[#8275FF] tabular-nums">
              {valueFormatter(activePoint.value)}
            </span>
          </>
        ) : (
          <>
            <span className="text-[#C5C7D0]/70">Hover or focus a point for details</span>
            <span className="font-mono text-[#C5C7D0]/80 tabular-nums">
              Latest: {valueFormatter(points[points.length - 1].value)}
            </span>
          </>
        )}
      </div>

      <div className="rounded-lg border border-[#292938] bg-[#0B0B10] p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={ariaLabel}
          className="h-auto w-full overflow-visible"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines and Y-axis ticks */}
          {scale.ticks.map((tick) => {
            const ratio = (tick - scale.domainMin) / span;
            const y = padding.top + plotHeight - ratio * plotHeight;
            return (
              <g key={tick}>
                {showGrid && (
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={width - padding.right}
                    y2={y}
                    stroke="#292938"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                )}
                <text
                  x={padding.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill="#C5C7D0"
                  opacity="0.75"
                  fontSize="10"
                >
                  {valueFormatter(tick)}
                </text>
              </g>
            );
          })}

          {/* Baseline X-axis */}
          <line
            x1={padding.left}
            y1={baselineY}
            x2={width - padding.right}
            y2={baselineY}
            stroke="#292938"
            strokeWidth="1"
          />

          {/* Area fill */}
          {showArea && areaPath && (
            <path d={areaPath} fill={`url(#${gradientId})`} />
          )}

          {/* Trend line */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data points & X-axis labels */}
          {points.map((pt, idx) => {
            const isActive = activeIndex === idx;
            const showXLabel =
              points.length <= 7 ||
              idx === 0 ||
              idx === points.length - 1 ||
              idx % Math.ceil(points.length / 6) === 0;

            return (
              <g key={`${pt.label}-${idx}`}>
                {showXLabel && (
                  <text
                    x={pt.x}
                    y={baselineY + 16}
                    textAnchor="middle"
                    fill="#C5C7D0"
                    opacity="0.75"
                    fontSize="10"
                  >
                    {pt.label}
                  </text>
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5.5 : 3.5}
                  fill={isActive ? '#FF792F' : '#181821'}
                  stroke={isActive ? '#FF792F' : strokeColor}
                  strokeWidth="2"
                  tabIndex={0}
                  role="graphics-symbol"
                  aria-label={`${pt.label}: ${valueFormatter(pt.value)}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(idx)}
                  onBlur={() => setActiveIndex(null)}
                  className="cursor-pointer outline-none"
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
