/**
 * Chronological Activity Timeline for statusHistory[] and timestamped events.
 */
function formatEventTimestamp(ts) {
  if (!ts) return 'Unknown time';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return String(ts);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ActivityTimeline({
  events = [],
  emptyMessage = 'No activity recorded yet.',
  maxItems = null,
  ariaLabel = 'Activity timeline',
  className = '',
}) {
  const normalized = Array.isArray(events)
    ? events.map((ev, idx) => ({
        id: ev?.id ?? ev?._id ?? `event-${idx}`,
        title: ev?.title || ev?.label || ev?.status || 'Status update',
        description: ev?.description || ev?.note || null,
        actor: ev?.actor || ev?.updatedBy || null,
        timestamp: ev?.timestamp || ev?.changedAt || ev?.createdAt || ev?.at || null,
        highlight: Boolean(ev?.highlight || ev?.status === 'offered'),
      }))
    : [];

  const visibleEvents =
    Number.isFinite(Number(maxItems)) && Number(maxItems) > 0
      ? normalized.slice(0, Number(maxItems))
      : normalized;

  if (visibleEvents.length === 0) {
    return (
      <div
        role="status"
        className={`flex min-h-[120px] items-center justify-center rounded-lg border border-dashed border-[#292938] bg-[#0B0B10] px-4 py-6 text-xs text-[#C5C7D0]/70 ${className}`}
      >
        {emptyMessage}
      </div>
    );
  }

  return (
    <ol
      aria-label={ariaLabel}
      className={`relative space-y-4 rounded-lg border border-[#292938] bg-[#0B0B10] p-4 ${className}`}
    >
      {visibleEvents.map((ev, idx) => {
        const isLast = idx === visibleEvents.length - 1;
        const dotColor = ev.highlight ? '#FF792F' : '#8275FF';

        return (
          <li key={ev.id} className="relative pl-6">
            {!isLast && (
              <span
                aria-hidden="true"
                className="absolute left-[7px] top-4 h-[calc(100%+4px)] w-px bg-[#292938]"
              />
            )}
            <span
              aria-hidden="true"
              className="absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#0B0B10]"
              style={{ backgroundColor: dotColor }}
            />

            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-semibold capitalize text-white">
                {ev.title}
              </span>
              <time
                dateTime={ev.timestamp ? String(ev.timestamp) : undefined}
                className="font-mono text-[11px] text-[#C5C7D0]/70 tabular-nums"
              >
                {formatEventTimestamp(ev.timestamp)}
              </time>
            </div>

            {ev.description && (
              <p className="mt-1 text-xs text-[#C5C7D0]/85">{ev.description}</p>
            )}
            {ev.actor && (
              <p className="mt-0.5 text-[11px] text-[#C5C7D0]/60">By {ev.actor}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
