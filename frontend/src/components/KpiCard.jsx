import { Link } from 'react-router-dom';

const TONE_CLASSES = {
  neutral: 'border-[#292938]',
  primary: 'border-[#8275FF]/40',
  success: 'border-emerald-800/70',
  warning: 'border-[#FF792F]/40',
};

const ICON_TONE_CLASSES = {
  neutral: 'text-[#8E92A4]',
  primary: 'text-[#8275FF]',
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
        <span className="text-xs font-medium uppercase tracking-wider text-[#8E92A4]">
          {label}
        </span>
        {icon && (
          <span className={`shrink-0 ${iconClass}`} aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F4F4F8]">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-[#C5C7D0]">{hint}</p>}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={`block rounded-lg border ${borderClass} bg-[#181821] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3A3A4E] hover:bg-[#1E1E2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10] ${className}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={`rounded-lg border ${borderClass} bg-[#181821] p-5 transition-all duration-200 hover:border-[#3A3A4E] ${className}`}
    >
      {content}
    </div>
  );
}
