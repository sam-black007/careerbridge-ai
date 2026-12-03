import { AlertCircle, AlertTriangle, RefreshCw, X } from 'lucide-react';

export default function ErrorBanner({
  title,
  message,
  details,
  variant = 'error',
  onRetry,
  onDismiss,
  className = '',
}) {
  if (!message) return null;

  const isWarning = variant === 'warning';
  const containerClasses = isWarning
    ? 'border-[#FF792F]/40 bg-[#FF792F]/15 text-[#FF792F]'
    : 'border-rose-800/70 bg-rose-950/60 text-rose-300';
  const iconColor = isWarning ? 'text-[#FF792F]' : 'text-rose-400';

  return (
    <div
      role="alert"
      className={`rounded-lg border p-4 ${containerClasses} ${className}`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true">
          {isWarning ? (
            <AlertTriangle className="h-5 w-5" />
          ) : (
            <AlertCircle className="h-5 w-5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          {title && (
            <h3 className="text-sm font-semibold text-[#F4F4F8]">{title}</h3>
          )}
          <p className={`text-sm ${title ? 'mt-1' : ''}`}>{message}</p>
          {Array.isArray(details) && details.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs">
              {details.map((item, idx) => (
                <li key={idx}>
                  {typeof item === 'string'
                    ? item
                    : item?.message || JSON.stringify(item)}
                </li>
              ))}
            </ul>
          )}
          {onRetry && (
            <div className="mt-3">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-current/25 bg-[#0B0B10]/70 px-3 text-xs font-medium text-[#F4F4F8] transition-colors duration-150 hover:bg-[#0B0B10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          )}
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notice"
            className="shrink-0 rounded-md p-1.5 transition-colors duration-150 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
