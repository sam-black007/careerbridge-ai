import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { isTopOverlay, popOverlay, pushOverlay } from './Modal';

const CONFIRM_VARIANT_CLASSES = {
  danger: 'bg-rose-700 text-white hover:bg-rose-600',
  warning: 'bg-[#FF792F] text-[#0B0B10] hover:bg-[#FF8E4F]',
  primary: 'bg-[#8275FF] text-[#0B0B10] hover:bg-[#9388FF]',
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  isLoading = false,
  error,
  onConfirm,
  onCancel,
  formSlot,
  children,
}) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef(null);
  const cancelRef = useRef(null);
  const previousActiveRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    previousActiveRef.current = document.activeElement;
    pushOverlay(titleId);

    const focusTimer = setTimeout(() => {
      cancelRef.current?.focus();
    }, 0);

    return () => {
      clearTimeout(focusTimer);
      popOverlay(titleId);
      if (
        previousActiveRef.current &&
        typeof previousActiveRef.current.focus === 'function'
      ) {
        previousActiveRef.current.focus();
      }
    };
  }, [open, titleId]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        if (!isTopOverlay(titleId)) return;
        if (!isLoading) {
          e.preventDefault();
          e.stopImmediatePropagation?.();
          onCancel?.();
        }
        return;
      }

      if (e.key === 'Tab' && panelRef.current && isTopOverlay(titleId)) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, isLoading, onCancel, titleId]);

  if (!open) return null;

  const confirmClasses =
    CONFIRM_VARIANT_CLASSES[variant] || CONFIRM_VARIANT_CLASSES.danger;

  const content = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B10]/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) {
          onCancel?.();
        }
      }}
    >
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className="w-full max-w-md rounded-lg border border-[#292938] bg-[#181821] p-6 shadow-2xl shadow-black/60"
      >
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
              variant === 'warning'
                ? 'border-[#FF792F]/40 bg-[#FF792F]/15 text-[#FF792F]'
                : variant === 'primary'
                  ? 'border-[#8275FF]/40 bg-[#8275FF]/15 text-[#8275FF]'
                  : 'border-rose-800/70 bg-rose-950/60 text-rose-400'
            }`}
            aria-hidden="true"
          >
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="text-base font-semibold text-[#F4F4F8]"
            >
              {title}
            </h2>
            {description &&
              (typeof description === 'string' || typeof description === 'number' ? (
                <p
                  id={descId}
                  className="mt-1.5 text-sm leading-relaxed text-[#C5C7D0]"
                >
                  {description}
                </p>
              ) : (
                <div
                  id={descId}
                  className="mt-1.5 text-sm leading-relaxed text-[#C5C7D0]"
                >
                  {description}
                </div>
              ))}
          </div>
        </div>

        {(formSlot || children) && (
          <div className="mt-4 text-sm text-[#C5C7D0]">
            {formSlot}
            {children}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-md border border-rose-800/70 bg-rose-950/60 px-3 py-2 text-xs font-medium text-rose-300"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="inline-flex h-10 items-center justify-center rounded-md border border-[#292938] bg-[#292938] px-4 text-sm font-medium text-[#C5C7D0] transition-colors duration-150 hover:bg-[#343446] hover:text-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isLoading}
            aria-busy={isLoading}
            onClick={onConfirm}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10] ${confirmClasses}`}
          >
            {isLoading && (
              <Loader2
                className="h-4 w-4 motion-safe:animate-spin"
                aria-hidden="true"
              />
            )}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(content, document.body);
  }
  return content;
}
