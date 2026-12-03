import { Link } from 'react-router-dom';

const TONE_CLASSES = {
  neutral: 'border-[#262636]',
  primary: 'border-[#8275FF]/40',
  success: 'border-emerald-800/70',
  warning: 'border-[#FF792F]/40',
};

const ICON_TONE_CLASSES = {
  neutral: 'text-[#9FA3B8]',
  primary: 'text-[#A89FFF]',
  success: 'text-emerald-400',
  warning: 'text-[#FF792F]',
};

export default function KpiCard({
  label,
  value,
  hint,
  icon,
  to,
  tone = 'neutral',
  className = '',
}) {
  const borderClass = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
  const iconClass = ICON_TONE_CLASSES[tone] || ICON_TONE_CLASSES.neutral;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#9FA3B8]">
          {label}
        </span>
        {icon && (
          <span className={`shrink-0 ${iconClass}`} aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F7F7FA]">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-[#D4D6E0]">{hint}</p>}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={`block rounded-lg border ${borderClass} bg-[#14141D] p-5 transition-colors duration-150 hover:border-[#36364C] hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10] ${className}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={`rounded-lg border ${borderClass} bg-[#14141D] p-5 transition-colors duration-150 hover:border-[#36364C] ${className}`}
    >
      {content}
    </div>
  );
}
