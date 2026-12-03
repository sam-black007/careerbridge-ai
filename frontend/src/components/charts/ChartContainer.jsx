import { useId, useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';

/**
 * Carbon Noir container for data visualizations.
 * Handles loading, empty, and unavailable states, and provides a keyboard-accessible
 * Data Table toggle so every chart has a tabular alternative.
 */
export default function ChartContainer({
  title,
  subtitle,
  loading = false,
  empty = false,
  emptyMessage = 'No data available for this visualization.',
  unavailable = false,
  unavailableMessage = 'Analytics service is currently unavailable.',
  tableData = null,
  renderTable = null,
  defaultView = 'chart',
  actions = null,
  className = '',
  children,
}) {
  const [view, setView] = useState(defaultView === 'table' ? 'table' : 'chart');
  const headingId = useId();
  const hasTableAlternative = Boolean(
    renderTable || (tableData && Array.isArray(tableData.columns) && Array.isArray(tableData.rows))
  );
  const canToggleTable = hasTableAlternative && !loading && !unavailable && !empty;
  const isTableView = canToggleTable && view === 'table';

  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={`rounded-xl border border-[#262636] bg-[#14141D] p-5 text-[#D4D6E0] ${className}`}
    >
      {(title || subtitle || canToggleTable || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#262636] pb-3">
          <div className="min-w-0">
            {title && (
              <h3
                id={headingId}
                className="font-display text-sm font-semibold tracking-tight text-[#F7F7FA]"
              >
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#9FA3B8]">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {actions}
            {canToggleTable && (
              <button
                type="button"
                aria-pressed={isTableView}
                onClick={() => setView((prev) => (prev === 'table' ? 'chart' : 'table'))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#262636] bg-[#0B0B10] px-2.5 py-1.5 text-xs font-medium text-[#D4D6E0] transition-colors hover:border-[#8275FF] hover:text-[#F7F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14141D]"
              >
                {isTableView ? (
                  <>
                    <BarChart3 className="h-3.5 w-3.5 text-[#A89FFF]" aria-hidden="true" />
                    <span>Chart View</span>
                  </>
                ) : (
                  <>
                    <Table2 className="h-3.5 w-3.5 text-[#A89FFF]" aria-hidden="true" />
                    <span>Data Table</span>
                  </>
                )}
              </button>
            )}
          </div>
        </header>
      )}

      {loading ? (
        <div
          aria-busy="true"
          aria-label={title ? `Loading ${title}` : 'Loading chart'}
          className="space-y-3 py-4"
        >
          <div className="h-3 w-1/3 rounded bg-[#292938] motion-safe:animate-pulse" />
          <div className="h-40 w-full rounded-lg bg-[#0B0B10] p-4 border border-[#292938]">
            <div className="flex h-full items-end gap-3">
              <div className="h-2/5 flex-1 rounded-t bg-[#292938] motion-safe:animate-pulse" />
              <div className="h-4/5 flex-1 rounded-t bg-[#292938] motion-safe:animate-pulse" />
              <div className="h-3/5 flex-1 rounded-t bg-[#292938] motion-safe:animate-pulse" />
              <div className="h-full flex-1 rounded-t bg-[#292938] motion-safe:animate-pulse" />
            </div>
          </div>
        </div>
      ) : unavailable ? (
        <div
          role="status"
          className="flex min-h-[160px] flex-col items-center justify-center rounded-lg border border-[#FF792F]/30 bg-[#0B0B10] px-4 py-8 text-center"
        >
          <p className="text-sm font-medium text-[#FF792F]">Unavailable</p>
          <p className="mt-1 max-w-sm text-xs text-[#C5C7D0]/80">{unavailableMessage}</p>
        </div>
      ) : empty ? (
        <div
          role="status"
          className="flex min-h-[160px] flex-col items-center justify-center rounded-lg border border-dashed border-[#262636] bg-[#0B0B10] px-4 py-8 text-center"
        >
          <p className="text-sm font-medium text-[#D4D6E0]">No Data</p>
          <p className="mt-1 max-w-sm text-xs text-[#9FA3B8]">{emptyMessage}</p>
        </div>
      ) : isTableView ? (
        renderTable ? (
          renderTable()
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#262636] bg-[#0B0B10]">
            <table className="min-w-full divide-y divide-[#262636] text-left text-xs">
              <thead className="bg-[#1A1A25]">
                <tr>
                  {tableData.columns.map((col) => {
                    const isRight = col.align === 'right' || col.numeric;
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        className={`px-3 py-2.5 font-semibold text-[#9FA3B8] ${
                          isRight ? 'text-right' : 'text-left'
                        }`}
                      >
                        {col.label}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262636]/70">
                {tableData.rows.map((row, rIdx) => (
                  <tr key={row.id ?? rIdx} className="hover:bg-[#14141D]">
                    {tableData.columns.map((col) => {
                      const isRight = col.align === 'right' || col.numeric;
                      return (
                        <td
                          key={col.key}
                          className={`px-3 py-2 text-[#D4D6E0] ${
                            isRight ? 'text-right font-mono tabular-nums' : 'text-left'
                          }`}
                        >
                          {row[col.key] ?? '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        children
      )}
    </section>
  );
}
