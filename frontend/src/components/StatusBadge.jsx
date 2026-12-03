import { getStatusMeta } from '../utils/formatters';

const VARIANT_CLASSES = {
  success: 'bg-emerald-950/60 text-emerald-400 border-emerald-800/70',
  warning: 'bg-[#FF792F]/15 text-[#FF792F] border-[#FF792F]/40',
  danger: 'bg-rose-950/60 text-rose-400 border-rose-800/70',
  info: 'bg-sky-950/60 text-sky-400 border-sky-800/70',
  neutral: 'bg-[#292938] text-[#C5C7D0] border-[#3A3A4E]',
};

const DOT_CLASSES = {
  success: 'bg-emerald-400',
  warning: 'bg-[#FF792F]',
  danger: 'bg-rose-400',
  info: 'bg-sky-400',
  neutral: 'bg-[#8E92A4]',
};

export default function StatusBadge({
  status,
  label,
  variant,
  icon,
  size = 'sm',
  className = '',
}) {
  const meta = status
    ? getStatusMeta(status)
    : { label: label || 'Unknown', variant: variant || 'neutral' };
  const resolvedLabel = label || meta.label;
  const resolvedVariant = variant || meta.variant || 'neutral';
  const sizeClass = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${sizeClass} ${
        VARIANT_CLASSES[resolvedVariant] || VARIANT_CLASSES.neutral
      } ${className}`}
    >
      {icon ? (
        <span className="shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : (
        <span
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${
            DOT_CLASSES[resolvedVariant] || DOT_CLASSES.neutral
          }`}
          aria-hidden="true"
        />
      )}
      <span>{resolvedLabel}</span>
    </span>
  );
}
