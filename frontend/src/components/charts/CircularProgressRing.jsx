import { useEffect, useState } from 'react';
import { calcPercent, clamp } from './chartUtils';

/**
 * Accessible SVG Circular Progress Ring in Carbon Noir palette.
 */
export default function CircularProgressRing({
  value = 0,
  max = 100,
  size = 112,
  strokeWidth = 10,
  label = 'Progress',
  sublabel = null,
  accentColor = '#8275FF',
  trackColor = '#292938',
  showPercent = true,
  className = '',
}) {
  const safeMax = Number.isFinite(Number(max)) && Number(max) > 0 ? Number(max) : 100;
  const clampedValue = clamp(value, 0, safeMax);
  const percent = calcPercent(clampedValue, safeMax, 0);

  const safeSize = Math.max(48, Number(size) || 112);
  const safeStroke = Math.min(Math.max(4, Number(strokeWidth) || 10), safeSize / 3);
  const radius = (safeSize - safeStroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (percent / 100) * circumference;
  const [dashOffset, setDashOffset] = useState(circumference);
  const center = safeSize / 2;

  useEffect(() => {
    const id = requestAnimationFrame(() => setDashOffset(targetOffset));
    return () => cancelAnimationFrame(id);
  }, [targetOffset]);

  return (
    <div
      className={`inline-flex flex-col items-center justify-center ${className}`}
    >
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clampedValue}
        className="relative inline-flex items-center justify-center"
        style={{ width: safeSize, height: safeSize }}
      >
        <svg
          width={safeSize}
          height={safeSize}
          viewBox={`0 0 ${safeSize} ${safeSize}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={safeStroke}
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={accentColor}
            strokeWidth={safeStroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-300 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-semibold leading-none text-white tabular-nums">
            {showPercent ? `${percent}%` : clampedValue}
          </span>
          {sublabel && (
            <span className="mt-1 max-w-[75%] truncate text-[10px] font-medium text-[#C5C7D0]/80">
              {sublabel}
            </span>
          )}
        </div>
      </div>

      {label && (
        <span className="mt-2 text-xs font-medium text-[#C5C7D0]">{label}</span>
      )}
    </div>
  );
}
