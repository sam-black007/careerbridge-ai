import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const OVERLAY_STACK = [];

export function pushOverlay(token) {
  OVERLAY_STACK.push(token);
  const rootEl = document.getElementById('root');
  if (rootEl) rootEl.setAttribute('inert', '');
}

export function popOverlay(token) {
  const idx = OVERLAY_STACK.lastIndexOf(token);
  if (idx !== -1) OVERLAY_STACK.splice(idx, 1);
  if (OVERLAY_STACK.length === 0) {
    const rootEl = document.getElementById('root');
    if (rootEl) rootEl.removeAttribute('inert');
  }
}

export function isTopOverlay(token) {
  return OVERLAY_STACK.length > 0 && OVERLAY_STACK[OVERLAY_STACK.length - 1] === token;
}

export default function Modal({
  open,
  title,
  subtitle,
  size = 'md',
  footer,
  onClose,
  preventClose = false,
  children,
}) {
  const titleId = useId();
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousActiveRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    previousActiveRef.current = document.activeElement;
    pushOverlay(titleId);

    const focusTimer = setTimeout(() => {
      closeButtonRef.current?.focus();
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
        if (!preventClose) {
          e.preventDefault();
          e.stopImmediatePropagation?.();
          onClose?.();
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
  }, [open, preventClose, onClose, titleId]);

  if (!open) return null;

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  const content = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B10]/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !preventClose) {
          onClose?.();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${sizeClass} rounded-lg border border-[#292938] bg-[#181821] shadow-2xl shadow-black/60`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#292938] px-6 py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-semibold text-[#F4F4F8]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#8E92A4]">{subtitle}</p>
            )}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            disabled={preventClose}
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#8E92A4] transition-colors duration-150 hover:bg-[#292938] hover:text-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[calc(100vh-12rem)] overflow-y-auto p-6 text-sm text-[#C5C7D0]">
          {children}
        </div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#292938] px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(content, document.body);
  }
  return content;
}
