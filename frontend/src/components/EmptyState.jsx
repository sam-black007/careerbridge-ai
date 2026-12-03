import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border border-dashed border-[#36364C] bg-[#14141D] px-6 py-12 text-center ${className}`}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#262636] text-[#9FA3B8]">
        {icon || <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="font-display text-base font-semibold text-[#F7F7FA]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[#9FA3B8]">{description}</p>
      )}
      {action && (
        <div className="mt-4">
          {action.to ? (
            <Link
              to={action.to}
              className="inline-flex h-10 items-center rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              {action.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="inline-flex h-10 items-center rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
