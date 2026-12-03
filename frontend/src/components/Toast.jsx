import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const VARIANT_CONFIG = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-emerald-400',
    role: 'status',
    ariaLive: 'polite',
    autoDismissMs: 4500,
  },
  error: {
    icon: AlertCircle,
    iconClass: 'text-rose-400',
    role: 'alert',
    ariaLive: 'assertive',
    autoDismissMs: 0,
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'text-[#FF792F]',
    role: 'status',
    ariaLive: 'polite',
    autoDismissMs: 5000,
  },
  info: {
    icon: Info,
    iconClass: 'text-[#8275FF]',
    role: 'status',
    ariaLive: 'polite',
    autoDismissMs: 4500,
  },
};

export default function Toast({
  id,
  variant = 'info',
  title,
  description,
  onDismiss,
}) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;
  const Icon = config.icon;
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!config.autoDismissMs || paused) return undefined;
    const timer = setTimeout(() => {
      onDismiss?.(id);
    }, config.autoDismissMs);
    return () => clearTimeout(timer);
  }, [config.autoDismissMs, paused, id, onDismiss]);

  return (
    <div
      role={config.role}
      aria-live={config.ariaLive}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="flex items-start gap-3 rounded-lg border border-[#292938] bg-[#181821] p-4 shadow-lg shadow-black/40"
    >
      <Icon
        className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconClass}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#F4F4F8]">{title}</p>
        {description && (
          <p className="mt-1 text-xs text-[#C5C7D0]">{description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss?.(id)}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-md p-1 text-[#8E92A4] transition-colors duration-150 hover:bg-[#292938] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counterRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(({ variant = 'info', title, description }) => {
    counterRef.current += 1;
    const id = `toast-${Date.now()}-${counterRef.current}`;
    setToasts((prev) => [...prev, { id, variant, title, description }]);
    return id;
  }, []);

  const value = useMemo(
    () => ({
      toast,
      dismiss,
      success: (title, description) =>
        toast({ variant: 'success', title, description }),
      error: (title, description) =>
        toast({ variant: 'error', title, description }),
      warning: (title, description) =>
        toast({ variant: 'warning', title, description }),
      info: (title, description) =>
        toast({ variant: 'info', title, description }),
    }),
    [toast, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 max-sm:inset-x-4 max-sm:right-auto max-sm:w-auto">
          {toasts.map((t) => (
            <Toast
              key={t.id}
              id={t.id}
              variant={t.variant}
              title={t.title}
              description={t.description}
              onDismiss={dismiss}
            />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
