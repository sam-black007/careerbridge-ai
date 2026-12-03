import { Link } from 'react-router-dom';

const ACCENT_CLASSES = {
  neutral: 'text-[#9FA3B8]',
  primary: 'text-[#A89FFF]',
  success: 'text-emerald-400',
  warning: 'text-[#FF792F]',
};

/**
 * Unified horizontal telemetry strip for executive dashboards.
 * Replaces repetitive floating KPI card grids with hairline-divided cells.
 */
export default function TelemetryRail({ items = [], ariaLabel = 'Key metrics' }) {
  return (
    <section
      aria-label={ariaLabel}
      className="grid grid-cols-1 divide-y divide-[#262636] overflow-hidden rounded-xl border border-[#262636] bg-[#14141D] sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-y-0"
    >
      {items.map((item) => {
        const accentClass = ACCENT_CLASSES[item.tone] || ACCENT_CLASSES.neutral;
        const inner = (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#9FA3B8]">
                {item.label}
              </span>
              {item.icon && (
                <span className={`shrink-0 ${accentClass}`} aria-hidden="true">
                  {item.icon}
                </span>
              )}
            </div>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F7F7FA]">
              {item.value}
            </p>
            {item.hint && (
              <p className="mt-1 text-xs text-[#9FA3B8]">{item.hint}</p>
            )}
          </>
        );

        if (item.to) {
          return (
            <Link
              key={item.label}
              to={item.to}
              className="flex flex-col justify-center p-5 transition-colors duration-150 hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8275FF]"
            >
              {inner}
            </Link>
          );
        }

        return (
          <div key={item.label} className="flex flex-col justify-center p-5">
            {inner}
          </div>
        );
      })}
    </section>
  );
}
