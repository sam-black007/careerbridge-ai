import { useId } from 'react';
import { Search, X } from 'lucide-react';

export default function FilterToolbar({
  search,
  filters = [],
  toggles = [],
  onClear,
  hasActiveFilters = false,
  actions,
  className = '',
}) {
  const searchId = useId();

  return (
    <div
      className={`flex flex-col gap-3 rounded-lg border border-[#292938] bg-[#181821] p-4 md:flex-row md:items-center md:justify-between ${className}`}
    >
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        {search && (
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <label htmlFor={searchId} className="sr-only">
              {search.label || search.placeholder || 'Search'}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E92A4]"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
              placeholder={search.placeholder || 'Search…'}
              className="h-10 w-full rounded-md border border-[#292938] bg-[#0B0B10] pl-9 pr-3 text-sm text-[#C5C7D0] placeholder:text-[#8E92A4] transition-colors duration-150 focus-visible:border-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] disabled:cursor-not-allowed disabled:bg-[#181821] disabled:opacity-50"
            />
          </div>
        )}

        {filters.map((filter) => (
          <div key={filter.key} className="flex items-center gap-2">
            <label
              htmlFor={`filter-${filter.key}`}
              className="sr-only"
            >
              {filter.label}
            </label>
            <select
              id={`filter-${filter.key}`}
              aria-label={filter.label}
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
              className="h-10 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-sm text-[#C5C7D0] transition-colors duration-150 focus-visible:border-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {filter.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}

        {toggles.map((toggle) => (
          <label
            key={toggle.key}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-sm text-[#C5C7D0] transition-colors duration-150 hover:border-[#3A3A4E]"
          >
            <input
              type="checkbox"
              checked={Boolean(toggle.checked)}
              onChange={(e) => toggle.onChange(e.target.checked)}
              className="h-4 w-4 rounded border-[#3A3A4E] bg-[#0B0B10] text-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            />
            <span>{toggle.label}</span>
          </label>
        ))}

        {hasActiveFilters && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] transition-colors duration-150 hover:bg-[#292938] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
