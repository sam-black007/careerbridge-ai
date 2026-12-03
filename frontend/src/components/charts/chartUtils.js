/**
 * Pure calculation and formatting helpers for Carbon Noir SVG chart primitives.
 * All helpers are null-safe and divide-by-zero guarded.
 */

/**
 * Clamp a numeric value to [min, max]. Returns min if value is not finite.
 */
export function clamp(value, min = 0, max = 100) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  if (num < min) return min;
  if (num > max) return max;
  return num;
}

/**
 * Coerce a value to a finite number, or return fallback.
 */
export function safeNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * Compute a safe percentage (0..100) with divide-by-zero protection.
 */
export function calcPercent(part, total, decimals = 0) {
  const safeTotal = safeNumber(total, 0);
  const safePart = safeNumber(part, 0);
  if (safeTotal <= 0 || safePart <= 0) return 0;
  const factor = 10 ** Math.max(0, decimals);
  const raw = (safePart / safeTotal) * 100;
  return Math.round(raw * factor) / factor;
}

/**
 * Format a percentage value safely. Returns '—' when value is null/undefined/NaN.
 */
export function formatPercent(value, decimals = 0) {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return `${num.toFixed(Math.max(0, decimals))}%`;
}

/**
 * Format a count cleanly with locale separators.
 */
export function formatCompactCount(value) {
  const num = safeNumber(value, 0);
  if (Math.abs(num) >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (Math.abs(num) >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(Math.round(num));
}

export const DEFAULT_FUNNEL_STAGES = [
  { key: 'applied', label: 'Applied', count: 0 },
  { key: 'shortlisted', label: 'Shortlisted', count: 0 },
  { key: 'interview', label: 'Interview', count: 0 },
  { key: 'offered', label: 'Offered', count: 0 },
];

/**
 * Compute stage counts and divide-by-zero-safe conversion percentages
 * for a recruitment pipeline funnel.
 */
export function calcFunnelConversions(stages) {
  const list = Array.isArray(stages) && stages.length > 0 ? stages : DEFAULT_FUNNEL_STAGES;
  const normalized = list.map((stage, idx) => ({
    key: stage?.key ?? `stage-${idx}`,
    label: stage?.label ?? `Stage ${idx + 1}`,
    count: Math.max(0, safeNumber(stage?.count, 0)),
  }));

  const topCount = normalized[0]?.count ?? 0;

  return normalized.map((stage, index) => {
    const prevCount = index === 0 ? stage.count : normalized[index - 1].count;
    const conversionFromPrev =
      index === 0
        ? stage.count > 0
          ? 100
          : 0
        : calcPercent(stage.count, prevCount, 1);

    const conversionFromTop =
      index === 0
        ? stage.count > 0
          ? 100
          : 0
        : calcPercent(stage.count, topCount, 1);

    const barWidthPercent = topCount > 0 ? clamp((stage.count / topCount) * 100, 0, 100) : 0;

    return {
      ...stage,
      conversionFromPrev,
      conversionFromTop,
      barWidthPercent,
    };
  });
}

/**
 * Compute clean axis bounds and tick values for numeric series.
 * Handles empty arrays and all-zero datasets gracefully.
 */
export function computeAxisScale(values, { min = 0, targetTicks = 4 } = {}) {
  const clean = (Array.isArray(values) ? values : [])
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v));

  const tickCount = Math.max(2, targetTicks);

  if (clean.length === 0) {
    return {
      domainMin: min,
      domainMax: min + 100,
      ticks: Array.from({ length: tickCount }, (_, i) =>
        Math.round(min + (100 * i) / (tickCount - 1))
      ),
    };
  }

  const rawMin = Math.min(min, ...clean);
  const rawMax = Math.max(...clean);

  if (rawMax <= rawMin) {
    const span = rawMax === 0 ? 10 : Math.max(1, Math.abs(rawMax) * 0.2);
    const domainMax = rawMin + span;
    const step = (domainMax - rawMin) / (tickCount - 1);
    return {
      domainMin: rawMin,
      domainMax,
      ticks: Array.from({ length: tickCount }, (_, i) =>
        Math.round((rawMin + step * i) * 100) / 100
      ),
    };
  }

  const range = rawMax - rawMin;
  const roughStep = range / (tickCount - 1);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const residual = roughStep / magnitude;
  let niceFactor = 1;
  if (residual > 5) niceFactor = 10;
  else if (residual > 2) niceFactor = 5;
  else if (residual > 1) niceFactor = 2;

  const step = niceFactor * magnitude;
  const domainMin = Math.floor(rawMin / step) * step;
  const domainMax = Math.ceil(rawMax / step) * step;
  const ticks = [];
  for (let v = domainMin; v <= domainMax + step * 0.001; v += step) {
    ticks.push(Math.round(v * 1000) / 1000);
  }

  return { domainMin, domainMax, ticks };
}

/**
 * Map a series of data points into SVG coordinates.
 */
export function buildLinePoints(
  data,
  { width = 560, height = 240, padding = { top: 18, right: 20, bottom: 32, left: 44 }, xKey = 'label', yKey = 'value' } = {}
) {
  if (!Array.isArray(data) || data.length === 0) {
    return { points: [], scale: computeAxisScale([]), plotWidth: 0, plotHeight: 0, baselineY: height - padding.bottom };
  }

  const plotWidth = Math.max(1, width - padding.left - padding.right);
  const plotHeight = Math.max(1, height - padding.top - padding.bottom);
  const baselineY = padding.top + plotHeight;

  const values = data.map((d) => safeNumber(d?.[yKey], 0));
  const scale = computeAxisScale(values, { min: 0, targetTicks: 4 });
  const span = Math.max(1e-6, scale.domainMax - scale.domainMin);

  const points = data.map((item, idx) => {
    const value = safeNumber(item?.[yKey], 0);
    const x =
      data.length === 1
        ? padding.left + plotWidth / 2
        : padding.left + (idx / (data.length - 1)) * plotWidth;
    const ratio = clamp((value - scale.domainMin) / span, 0, 1);
    const y = padding.top + plotHeight - ratio * plotHeight;
    return {
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      value,
      label: String(item?.[xKey] ?? `Item ${idx + 1}`),
      meta: item?.meta ?? null,
    };
  });

  return { points, scale, plotWidth, plotHeight, baselineY };
}

export function buildLinePath(points) {
  if (!Array.isArray(points) || points.length === 0) return '';
  return points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
}

export function buildAreaPath(points, baselineY) {
  if (!Array.isArray(points) || points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x} ${baselineY} L ${p.x} ${p.y} L ${p.x} ${baselineY} Z`;
  }
  const line = buildLinePath(points);
  const first = points[0];
  const last = points[points.length - 1];
  return `${line} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
}

/**
 * Compute radar chart vertices and SVG polygon point strings.
 */
export function buildRadarGeometry(axes, { cx = 140, cy = 140, radius = 92, max = 100 } = {}) {
  if (!Array.isArray(axes) || axes.length === 0) {
    return { vertices: [], candidatePoints: '', requiredPoints: '', gridPolygons: [] };
  }

  const count = axes.length;
  const safeMax = max > 0 ? max : 100;

  const vertices = axes.map((axis, idx) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const candidateVal = clamp(axis?.candidate, 0, safeMax);
    const requiredVal = clamp(axis?.required, 0, safeMax);

    const candR = (candidateVal / safeMax) * radius;
    const reqR = (requiredVal / safeMax) * radius;

    return {
      skill: String(axis?.skill ?? `Skill ${idx + 1}`),
      candidate: candidateVal,
      required: requiredVal,
      outerX: Math.round((cx + radius * cos) * 100) / 100,
      outerY: Math.round((cy + radius * sin) * 100) / 100,
      labelX: Math.round((cx + (radius + 20) * cos) * 100) / 100,
      labelY: Math.round((cy + (radius + 20) * sin) * 100) / 100,
      candidateX: Math.round((cx + candR * cos) * 100) / 100,
      candidateY: Math.round((cy + candR * sin) * 100) / 100,
      requiredX: Math.round((cx + reqR * cos) * 100) / 100,
      requiredY: Math.round((cy + reqR * sin) * 100) / 100,
      cos,
      sin,
    };
  });

  const candidatePoints = vertices.map((v) => `${v.candidateX},${v.candidateY}`).join(' ');
  const requiredPoints = vertices.map((v) => `${v.requiredX},${v.requiredY}`).join(' ');

  const gridLevels = [0.25, 0.5, 0.75, 1];
  const gridPolygons = gridLevels.map((level) =>
    vertices
      .map((v) => {
        const gx = Math.round((cx + radius * level * v.cos) * 100) / 100;
        const gy = Math.round((cy + radius * level * v.sin) * 100) / 100;
        return `${gx},${gy}`;
      })
      .join(' ')
  );

  return { vertices, candidatePoints, requiredPoints, gridPolygons };
}
