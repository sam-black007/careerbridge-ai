import { calcFunnelConversions, formatCompactCount } from './chartUtils';

/**
 * Recruitment Pipeline Funnel (Applied -> Shortlisted -> Interview -> Offered)
 * with stage counts and divide-by-zero-safe conversion percentages.
 */
export default function PipelineFunnel({
  stages = null,
  ariaLabel = 'Recruitment pipeline funnel',
  emptyMessage = 'No pipeline activity recorded yet.',
  className = '',
}) {
  const computed = calcFunnelConversions(stages);
  const totalApplied = computed[0]?.count ?? 0;
  const hasAnyCount = computed.some((s) => s.count > 0);

  if (!hasAnyCount && Array.isArray(stages) && stages.length === 0) {
    return (
      <div
        role="status"
        className={`flex min-h-[140px] items-center justify-center rounded-lg border border-dashed border-[#292938] bg-[#0B0B10] px-4 py-6 text-xs text-[#C5C7D0]/70 ${className}`}
      >
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={`space-y-3 rounded-lg border border-[#262636] bg-[#0B0B10] p-4 ${className}`}
    >
      <ol className="space-y-3">
        {computed.map((stage, idx) => {
          const isFinal = idx === computed.length - 1;
          const barColor = isFinal ? '#FF792F' : '#8275FF';

          return (
            <li key={stage.key} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#262636] bg-[#14141D] font-mono text-[11px] font-semibold text-[#D4D6E0] tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="font-medium text-[#F7F7FA]">{stage.label}</span>
                </div>

                <div className="flex items-center gap-3 font-mono tabular-nums">
                  <span className="text-sm font-semibold text-[#F7F7FA]">
                    {formatCompactCount(stage.count)}
                  </span>
                  {idx > 0 && (
                    <span className="rounded border border-[#262636] bg-[#14141D] px-2 py-0.5 text-[11px] text-[#D4D6E0]">
                      {stage.conversionFromPrev}% step
                    </span>
                  )}
                  <span className="text-[11px] text-[#9FA3B8]">
                    {totalApplied > 0 ? `${stage.conversionFromTop}% total` : '0% total'}
                  </span>
                </div>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-[#262636]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: stage.count > 0 ? `${Math.max(3, stage.barWidthPercent)}%` : '0%',
                    backgroundColor: barColor,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
