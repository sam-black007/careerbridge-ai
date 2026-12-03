import { cloneElement, isValidElement } from 'react';

export const FORM_INPUT_BASE_CLASSES =
  'h-10 w-full rounded-md border bg-[#0B0B10] px-3 text-sm text-[#C5C7D0] placeholder:text-[#8E92A4] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[#181821]';

export const FORM_INPUT_VALID_CLASSES =
  'border-[#292938] focus-visible:ring-[#8275FF] focus-visible:border-[#8275FF]';

export const FORM_INPUT_ERROR_CLASSES =
  'border-rose-500 focus-visible:ring-rose-500 focus-visible:border-rose-500';

export function getFormInputClassName(hasError, extraClassName = '') {
  return `${FORM_INPUT_BASE_CLASSES} ${
    hasError ? FORM_INPUT_ERROR_CLASSES : FORM_INPUT_VALID_CLASSES
  } ${extraClassName}`.trim();
}

export default function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className = '',
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const a11yProps = {
    id,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': describedBy,
    'aria-required': required ? 'true' : undefined,
  };

  let renderedControl;
  if (typeof children === 'function') {
    renderedControl = children(a11yProps);
  } else if (isValidElement(children)) {
    renderedControl = cloneElement(children, a11yProps);
  } else {
    renderedControl = children;
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#C5C7D0]"
      >
        {label}
        {required && (
          <span className="text-rose-400" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>

      {renderedControl}

      {hint && (
        <p id={hintId} className="text-xs text-[#8E92A4]">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-rose-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}
