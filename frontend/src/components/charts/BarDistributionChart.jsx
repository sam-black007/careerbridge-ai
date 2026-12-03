import { useState } from 'react';
import { calcPercent, clamp, formatCompactCount, safeNumber } from './chartUtils';

/**
 * Horizontal or vertical bar distribution chart in Carbon Noir palette.
 * Supports zero-value handling, hover/focus tooltip details, and tabular-nums.
 */
export default function BarDistributionChart({
  data = [],
  orientation = 'horizontal',
  valueFormatter = formatCompactCount,
  showPercentage = true,
  height = 220,
  ariaLabel = 'Bar distribution chart',
  emptyMessage = 'No distribution data available.',
  className = '',
}) {
  const [activeIndex, setActiveIndex] = useState(null);

  const items = Array.isArray(data)
    ? data.map((item, idx) => ({
        key: item?.key ?? item?.label ?? `bar-${idx}`,
        label: String(item?.label ?? `Category ${idx + 1}`),
        value: Math.max(0, safeNumber(item?.value, 0)),
        color: item?.color || '#8275FF',
        meta: item?.meta ?? null,
      }))
    : [];

  if (items.length === 0) {
    return (
      <div
        role="status"
        className={`flex min-h-[140px] items-center justify-center rounded-lg border border-dashed border-[#292938] bg-[#0B0B10] px-4 py-6 text-xs text-[#C5C7D0]/70 ${className}`}
      >
        {emptyMessage}
      </div>
    );
  }

  const total = items.reduce((sum, item) => sum + item.value, 0);
  const maxVal = Math.max(...items.map((item) => item.value), 0);
  const activeItem = activeIndex !== null ? items[activeIndex] ?? null : null;

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={`space-y-3 ${className}`}
    >
      {/* Live / hover detail bar */}
      <div
        aria-live="polite"
        className="flex min-h-[28px] items-center justify-between rounded-md border border-[#292938] bg-[#0B0B10] px-3 py-1 text-xs"
      >
        {activeItem ? (
          <>
            <span className="font-medium text-white">{activeItem.label}</span>
            <span className="font-mono text-[#C5C7D0] tabular-nums">
              {valueFormatter(activeItem.value)}
              {showPercentage ? ` (${calcPercent(activeItem.value, total, 1)}%)` : ''}
            </span>
          </>
        ) : (
          <>
            <span className="text-[#C5C7D0]/70">Hover or focus a bar for details</span>
            <span className="font-mono text-[#C5C7D0]/80 tabular-nums">
              Total: {valueFormatter(total)}
            </span>
          </>
        )}
      </div>

      {orientation === 'vertical' ? (
        <div
          className="flex items-end gap-3 rounded-lg border border-[#292938] bg-[#0B0B10] px-4 pb-3 pt-5"
          style={{ minHeight: Math.max(160, Number(height) || 220) }}
        >
          {items.map((item, idx) => {
            const barHeightPct = maxVal > 0 ? clamp((item.value / maxVal) * 100, 0, 100) : 0;
            const sharePct = calcPercent(item.value, total, 0);
            const isActive = activeIndex === idx;

            return (
              <div
                key={item.key}
                tabIndex={0}
                role="img"
                aria-label={`${item.label}: ${valueFormatter(item.value)}${showPercentage ? `, ${sharePct}%` : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(idx)}
                onBlur={() => setActiveIndex(null)}
                className="group flex flex-1 flex-col items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
              >
                <span className="text-[11px] font-medium text-[#C5C7D0] tabular-nums">
                  {valueFormatter(item.value)}
                </span>
                <div className="flex h-36 w-full items-end justify-center rounded bg-[#181821] p-1">
                  <div
                    className="w-full max-w-[40px] rounded-t transition-all duration-200"
                    style={{
                      height: item.value > 0 ? `${Math.max(4, barHeightPct)}%` : '2px',
                      backgroundColor: isActive ? '#FF792F' : item.color,
                      opacity: item.value > 0 ? 1 : 0.35,
                    }}
                  />
                </div>
                <span className="max-w-full truncate text-[11px] text-[#C5C7D0]/85">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <ul className="space-y-2.5 rounded-lg border border-[#292938] bg-[#0B0B10] p-3.5">
          {items.map((item, idx) => {
            const barWidthPct = maxVal > 0 ? clamp((item.value / maxVal) * 100, 0, 100) : 0;
            const sharePct = calcPercent(item.value, total, 0);
            const isActive = activeIndex === idx;

            return (
              <li
                key={item.key}
                tabIndex={0}
                aria-label={`${item.label}: ${valueFormatter(item.value)}${showPercentage ? ` (${sharePct}%)` : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(idx)}
                onBlur={() => setActiveIndex(null)}
                className="rounded-md p-1 transition-colors hover:bg-[#181821] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[#C5C7D0]">{item.label}</span>
                  <span className="shrink-0 font-mono text-white tabular-nums">
                    {valueFormatter(item.value)}
                    {showPercentage && (
                      <span className="ml-1.5 text-[#C5C7D0]/70">({sharePct}%)</span>
                    )}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#292938]">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: item.value > 0 ? `${Math.max(2, barWidthPct)}%` : '0%',
                      backgroundColor: isActive ? '#FF792F' : item.color,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
