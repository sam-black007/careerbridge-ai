import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import EmptyState from './EmptyState';
import LoadingSkeleton from './LoadingSkeleton';

export default function DataTable({
  columns = [],
  data = [],
  keyExtractor,
  isLoading = false,
  emptyState,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching your current view.',
  sortBy,
  sortOrder = 'asc',
  onSort,
  pagination,
  onRowClick,
}) {
  if (isLoading) {
    return (
      <div className="rounded-lg border border-cb-border bg-cb-surface">
        <LoadingSkeleton variant="table" rows={5} />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      emptyState || (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      )
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[#262636] bg-[#14141D]">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#262636] text-left">
          <thead className="border-b border-[#262636] bg-[#1A1A25]">
            <tr>
              {columns.map((col) => {
                const isSorted = sortBy === col.key;
                const ariaSort = col.sortable
                  ? isSorted
                    ? sortOrder === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                  : undefined;

                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={`px-4 py-3 text-xs font-semibold text-[#9FA3B8] ${
                      col.headerClassName || ''
                    }`}
                  >
                    {col.sortable && onSort ? (
                      <button
                        type="button"
                        onClick={() => onSort(col.key)}
                        className="inline-flex items-center gap-1 rounded transition-colors duration-150 hover:text-[#F7F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
                      >
                        <span>{col.header}</span>
                        {isSorted &&
                          (sortOrder === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5 text-[#A89FFF]" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-[#A89FFF]" aria-hidden="true" />
                          ))}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262636] bg-[#14141D]">
            {data.map((row, idx) => {
              const rowKey = keyExtractor ? keyExtractor(row, idx) : row._id || row.id || idx;
              return (
                <tr
                  key={rowKey}
                  tabIndex={onRowClick ? 0 : undefined}
                  role={onRowClick ? 'button' : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  className={
                    onRowClick
                      ? 'cursor-pointer transition-colors duration-150 hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8275FF]'
                      : 'transition-colors duration-150 hover:bg-[#1B1B26]/60'
                  }
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 align-middle text-sm text-[#D4D6E0] ${
                        col.cellClassName || ''
                      }`}
                    >
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col gap-2 border-t border-cb-border bg-cb-surface px-4 py-3 text-xs text-cb-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="tabular-nums">
            Page{' '}
            <span className="font-mono font-medium text-cb-heading">
              {pagination.page}
            </span>{' '}
            of{' '}
            <span className="font-mono font-medium text-cb-heading">
              {pagination.totalPages}
            </span>
            {typeof pagination.total === 'number' && (
              <span className="ml-2 font-mono text-[#8E92A4]">
                ({pagination.total} total)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              aria-label="Previous page"
              className="inline-flex h-9 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] transition-colors duration-150 hover:bg-[#292938] hover:text-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              aria-label="Next page"
              className="inline-flex h-9 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] transition-colors duration-150 hover:bg-[#292938] hover:text-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
