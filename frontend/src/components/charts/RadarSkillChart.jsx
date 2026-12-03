import { buildRadarGeometry } from './chartUtils';

/**
 * SVG Polygon Radar Chart comparing candidate skill proficiency vs job requirements.
 */
export default function RadarSkillChart({
  data = [],
  size = 280,
  max = 100,
  candidateLabel = 'Candidate',
  requiredLabel = 'Job Requirement',
  candidateColor = '#8275FF',
  requiredColor = '#FF792F',
  ariaLabel = 'Skill proficiency radar chart',
  emptyMessage = 'No skill dimensions available.',
  className = '',
}) {
  const items = Array.isArray(data) ? data : [];

  if (items.length < 3) {
    return (
      <div
        role="status"
        className={`flex min-h-[180px] items-center justify-center rounded-lg border border-dashed border-[#292938] bg-[#0B0B10] px-4 py-6 text-xs text-[#C5C7D0]/70 ${className}`}
      >
        {items.length === 0
          ? emptyMessage
          : 'At least 3 skill dimensions are required for radar comparison.'}
      </div>
    );
  }

  const safeSize = Math.max(220, Number(size) || 280);
  const cx = safeSize / 2;
  const cy = safeSize / 2;
  const radius = safeSize * 0.31;

  const { vertices, candidatePoints, requiredPoints, gridPolygons } = buildRadarGeometry(
    items,
    { cx, cy, radius, max }
  );

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#292938] bg-[#0B0B10] px-3 py-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#C5C7D0]">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: candidateColor }}
              aria-hidden="true"
            />
            {candidateLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#C5C7D0]">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: requiredColor }}
              aria-hidden="true"
            />
            {requiredLabel}
          </span>
        </div>
        <span className="text-[11px] text-[#C5C7D0]/70 tabular-nums">
          {vertices.length} dimensions
        </span>
      </div>

      <div className="flex justify-center rounded-lg border border-[#292938] bg-[#0B0B10] p-3">
        <svg
          width={safeSize}
          height={safeSize}
          viewBox={`0 0 ${safeSize} ${safeSize}`}
          role="img"
          aria-label={ariaLabel}
          className="max-w-full h-auto overflow-visible"
        >
          {/* Concentric grid polygons */}
          {gridPolygons.map((points, idx) => (
            <polygon
              key={idx}
              points={points}
              fill="none"
              stroke="#292938"
              strokeWidth="1"
            />
          ))}

          {/* Radial axis spokes & labels */}
          {vertices.map((v) => (
            <g key={v.skill}>
              <line
                x1={cx}
                y1={cy}
                x2={v.outerX}
                y2={v.outerY}
                stroke="#292938"
                strokeWidth="1"
              />
              <text
                x={v.labelX}
                y={v.labelY}
                textAnchor={
                  Math.abs(v.cos) < 0.2 ? 'middle' : v.cos > 0 ? 'start' : 'end'
                }
                dominantBaseline="middle"
                fill="#C5C7D0"
                fontSize="10"
                fontWeight="500"
              >
                {v.skill}
              </text>
            </g>
          ))}

          {/* Job Requirement polygon */}
          <polygon
            points={requiredPoints}
            fill={requiredColor}
            fillOpacity="0.14"
            stroke={requiredColor}
            strokeWidth="2"
            strokeDasharray="4 3"
          />

          {/* Candidate polygon */}
          <polygon
            points={candidatePoints}
            fill={candidateColor}
            fillOpacity="0.28"
            stroke={candidateColor}
            strokeWidth="2.2"
          />

          {/* Candidate vertices */}
          {vertices.map((v) => (
            <circle
              key={`cand-${v.skill}`}
              cx={v.candidateX}
              cy={v.candidateY}
              r="3"
              fill={candidateColor}
              stroke="#0B0B10"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      </div>

      {/* Accessible summary for screen readers & quick glance */}
      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs">
        {vertices.map((v) => (
          <li
            key={`summary-${v.skill}`}
            className="flex items-center justify-between rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 py-1.5"
          >
            <span className="truncate text-[#C5C7D0]">{v.skill}</span>
            <span className="shrink-0 font-mono tabular-nums text-white">
              <span style={{ color: candidateColor }}>{v.candidate}</span>
              <span className="mx-1 text-[#C5C7D0]/50">/</span>
              <span style={{ color: requiredColor }}>{v.required}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
