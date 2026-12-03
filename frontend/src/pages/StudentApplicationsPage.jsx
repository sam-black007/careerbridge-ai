import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  XCircle,
} from 'lucide-react';
import { applicationApi } from '../api/application';
import { APPLICATION_STATUSES, APPLICATION_TRANSITIONS } from '../utils/constants';
import {
  formatDate,
  formatScore,
  getApplicationCompany,
  getApplicationJobTitle,
  getApplicationScore,
} from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import FilterToolbar from '../components/FilterToolbar';
import DataTable from '../components/DataTable';
import SlideOverDrawer from '../components/SlideOverDrawer';
import ConfirmationDialog from '../components/ConfirmationDialog';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSkeleton from '../components/LoadingSkeleton';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/Toast';
import { ActivityTimeline } from '../components/charts';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: APPLICATION_STATUSES.APPLIED, label: 'Applied' },
  { value: APPLICATION_STATUSES.SHORTLISTED, label: 'Shortlisted' },
  { value: APPLICATION_STATUSES.INTERVIEW, label: 'Interview' },
  { value: APPLICATION_STATUSES.OFFERED, label: 'Offered' },
  { value: APPLICATION_STATUSES.REJECTED, label: 'Rejected' },
  { value: APPLICATION_STATUSES.WITHDRAWN, label: 'Withdrawn' },
];

export default function StudentApplicationsPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [error, setError] = useState(null);

  const [progressDrawer, setProgressDrawer] = useState({
    open: false,
    application: null,
    loading: false,
    details: null,
    progress: null,
    error: null,
  });

  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState(null);

  const loadApplications = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await applicationApi.listApplications({
          page,
          limit: 20,
          status: statusFilter || undefined,
        });
        setApplications(res.data || []);
        setPagination(
          res.pagination || {
            page,
            limit: 20,
            total: (res.data || []).length,
            totalPages: 1,
          }
        );
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    loadApplications(1);
  }, [loadApplications]);

  const visibleApplications = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter((row) => {
      const title = getApplicationJobTitle(row).toLowerCase();
      const company = getApplicationCompany(row).toLowerCase();
      return title.includes(q) || company.includes(q);
    });
  }, [applications, searchFilter]);

  async function openProgressDrawer(app) {
    const id = app._id || app.id;
    setProgressDrawer({
      open: true,
      application: app,
      loading: true,
      details: app,
      progress: null,
      error: null,
    });

    const [detailRes, progressRes] = await Promise.allSettled([
      applicationApi.getApplication(id),
      applicationApi.getProgress(id),
    ]);

    setProgressDrawer((prev) => ({
      ...prev,
      loading: false,
      details: detailRes.status === 'fulfilled' ? detailRes.value : app,
      progress: progressRes.status === 'fulfilled' ? progressRes.value : null,
      error:
        detailRes.status === 'rejected' && progressRes.status === 'rejected'
          ? 'Unable to load detailed application timeline.'
          : null,
    }));
  }

  async function handleConfirmWithdraw() {
    if (!withdrawTarget) return;
    const id = withdrawTarget._id || withdrawTarget.id;
    setWithdrawing(true);
    setWithdrawError(null);
    try {
      await applicationApi.withdraw(id, { note: 'Withdrawn by student' });
      toast.info('Application withdrawn', getApplicationJobTitle(withdrawTarget));
      setWithdrawTarget(null);
      setProgressDrawer((prev) => ({ ...prev, open: false }));
      await loadApplications(pagination.page);
    } catch (err) {
      setWithdrawError(err.message || 'Unable to withdraw application.');
    } finally {
      setWithdrawing(false);
    }
  }

  const columns = [
    {
      key: 'jobTitle',
      header: 'Role',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#F4F4F8]">
            {getApplicationJobTitle(row)}
          </p>
          <p className="text-xs text-[#9FA3B8]">
            {getApplicationCompany(row)}
          </p>
        </div>
      ),
    },
    {
      key: 'eligibility',
      header: 'Eligibility',
      render: (row) => {
        const isEligible = row.eligibilitySnapshot?.isEligible ?? row.isEligible;
        return typeof isEligible === 'boolean' ? (
          <StatusBadge
            status={isEligible ? 'eligible' : 'ineligible'}
            icon={
              isEligible ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <XCircle className="h-3 w-3" />
              )
            }
          />
        ) : (
          <span className="text-xs text-[#9FA3B8]">—</span>
        );
      },
    },
    {
      key: 'matchScore',
      header: 'AI Match',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-[#C5C7D0]">
          {formatScore(
            getApplicationScore(row) ??
              row.matchScoreSnapshot ??
              row.rankingSnapshot?.overallScore
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      header: 'Applied On',
      render: (row) => (
        <span className="font-mono text-xs text-[#9FA3B8]">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => {
        const canWithdraw = (APPLICATION_TRANSITIONS[row.status] || []).includes('withdrawn');
        return (
          <div
            className="flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => openProgressDrawer(row)}
              className="inline-flex h-8 items-center rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 text-xs font-medium text-[#C5C7D0] hover:border-[#8275FF] hover:text-[#F4F4F8]"
            >
              Progress
            </button>
            {canWithdraw && (
              <button
                type="button"
                onClick={() => {
                  setWithdrawError(null);
                  setWithdrawTarget(row);
                }}
                className="inline-flex h-8 items-center rounded-md border border-rose-800/70 bg-rose-950/40 px-2.5 text-xs font-medium text-rose-300 hover:bg-rose-950/80"
              >
                Withdraw
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const activeDetails = progressDrawer.details || progressDrawer.application;
  const timelineEvents =
    progressDrawer.progress?.statusHistory ||
    activeDetails?.statusHistory ||
    [];
  const canWithdrawActive = activeDetails
    ? (APPLICATION_TRANSITIONS[activeDetails.status] || []).includes('withdrawn')
    : false;

  const hasActiveFilters = Boolean(statusFilter || searchFilter);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="My Applications"
        subtitle="Track application progress, eligibility snapshots, and withdraw when needed."
        badge={
          <span className="rounded-full border border-[#292938] bg-[#181821] px-3 py-0.5 font-mono text-xs text-[#C5C7D0]">
            {pagination.total} total
          </span>
        }
      />

      <div className="space-y-2">
        <FilterToolbar
          search={{
            value: searchFilter,
            onChange: setSearchFilter,
            placeholder: 'Filter current page by role or company…',
            label: 'Filter current page applications',
          }}
          filters={[
            {
              key: 'status',
              label: 'Filter by application status',
              value: statusFilter,
              onChange: setStatusFilter,
              options: STATUS_FILTER_OPTIONS,
            },
          ]}
          hasActiveFilters={hasActiveFilters}
          onClear={() => {
            setStatusFilter('');
            setSearchFilter('');
          }}
        />
        {searchFilter && (
          <p className="flex items-center gap-1.5 px-1 text-xs text-[#9FA3B8]">
            <Info className="h-3.5 w-3.5 text-[#8275FF]" aria-hidden="true" />
            <span>
              Text search is a <strong className="text-[#C5C7D0]">current page filter</strong> applied client-side.
            </span>
          </p>
        )}
      </div>

      {error && (
        <ErrorBanner
          message={error.message}
          onRetry={() => loadApplications(pagination.page)}
        />
      )}

      {/* Desktop DataTable */}
      <div className="hidden md:block">
        <DataTable
          columns={columns}
          data={visibleApplications}
          isLoading={loading}
          onRowClick={openProgressDrawer}
          emptyState={
            <EmptyState
              title="You haven't applied to any jobs yet"
              description="Browse open jobs to submit your first application."
              action={{ label: 'Explore Jobs', to: '/student/jobs' }}
            />
          }
          pagination={{
            ...pagination,
            onPageChange: (p) => loadApplications(p),
          }}
        />
      </div>

      {/* Mobile Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <LoadingSkeleton variant="card" />
        ) : visibleApplications.length === 0 ? (
          <EmptyState
            title="You haven't applied to any jobs yet"
            description="Browse open jobs to submit your first application."
            action={{ label: 'Explore Jobs', to: '/student/jobs' }}
          />
        ) : (
          <>
            {visibleApplications.map((row) => {
              const id = row._id || row.id;
              const isEligible = row.eligibilitySnapshot?.isEligible ?? row.isEligible;
              const canWithdraw = (APPLICATION_TRANSITIONS[row.status] || []).includes('withdrawn');

              return (
                <article
                  key={id}
                  className="rounded-xl border border-[#292938] bg-[#181821] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#F4F4F8]">
                        {getApplicationJobTitle(row)}
                      </h3>
                      <p className="text-xs text-[#9FA3B8]">
                        {getApplicationCompany(row)} · {formatDate(row.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {typeof isEligible === 'boolean' && (
                      <StatusBadge status={isEligible ? 'eligible' : 'ineligible'} />
                    )}
                    <span className="rounded border border-[#292938] bg-[#0B0B10] px-2 py-0.5 font-mono text-[#C5C7D0]">
                      Match:{' '}
                      {formatScore(
                        getApplicationScore(row) ??
                          row.matchScoreSnapshot ??
                          row.rankingSnapshot?.overallScore
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-[#292938] pt-3">
                    <button
                      type="button"
                      onClick={() => openProgressDrawer(row)}
                      className="inline-flex h-9 items-center rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0]"
                    >
                      View Progress
                    </button>
                    {canWithdraw && (
                      <button
                        type="button"
                        onClick={() => {
                          setWithdrawError(null);
                          setWithdrawTarget(row);
                        }}
                        className="inline-flex h-9 items-center rounded-md border border-rose-800/70 bg-rose-950/40 px-3 text-xs font-medium text-rose-300"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </article>
              );
            })}

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-xl border border-[#292938] bg-[#181821] px-4 py-3 text-xs text-[#9FA3B8]">
                <span className="font-mono">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => loadApplications(pagination.page - 1)}
                    className="inline-flex h-9 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs text-[#C5C7D0] disabled:opacity-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => loadApplications(pagination.page + 1)}
                    className="inline-flex h-9 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs text-[#C5C7D0] disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Application Progress SlideOverDrawer */}
      <SlideOverDrawer
        open={progressDrawer.open}
        title={activeDetails ? getApplicationJobTitle(activeDetails) : 'Application Progress'}
        subtitle={
          activeDetails
            ? `${getApplicationCompany(activeDetails)} · Applied ${formatDate(
                activeDetails.createdAt
              )}`
            : undefined
        }
        onClose={() => setProgressDrawer((prev) => ({ ...prev, open: false }))}
        footer={
          canWithdrawActive && (
            <button
              type="button"
              onClick={() => {
                setWithdrawError(null);
                setWithdrawTarget(activeDetails);
              }}
              className="inline-flex h-10 items-center rounded-md border border-rose-800/70 bg-rose-950/60 px-4 text-sm font-medium text-rose-300 hover:bg-rose-950"
            >
              Withdraw Application
            </button>
          )
        }
      >
        {progressDrawer.loading ? (
          <LoadingSkeleton variant="line" rows={6} />
        ) : (
          <div className="space-y-5">
            {progressDrawer.error && (
              <ErrorBanner variant="warning" message={progressDrawer.error} />
            )}

            {/* Snapshot Summary */}
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#292938] bg-[#0B0B10] p-4 text-xs">
              <div>
                <p className="text-[#9FA3B8]">Current Stage</p>
                <div className="mt-1">
                  <StatusBadge status={activeDetails?.status} />
                </div>
              </div>
              <div>
                <p className="text-[#9FA3B8]">AI Match Snapshot</p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#F4F4F8]">
                  {formatScore(
                    activeDetails
                      ? getApplicationScore(activeDetails) ??
                          activeDetails.matchScoreSnapshot ??
                          activeDetails.rankingSnapshot?.overallScore
                      : null
                  )}
                </p>
              </div>
            </div>

            {activeDetails?.coverNote && (
              <div>
                <h3 className="text-xs font-semibold text-[#9FA3B8]">
                  Submitted Cover Note
                </h3>
                <p className="mt-1.5 rounded-lg border border-[#292938] bg-[#0B0B10] p-3 text-xs text-[#C5C7D0]">
                  {activeDetails.coverNote}
                </p>
              </div>
            )}

            {/* ActivityTimeline */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#8275FF]" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-[#9FA3B8]">
                  Status History
                </h3>
              </div>
              <ActivityTimeline
                events={timelineEvents}
                emptyMessage="No status transitions recorded yet."
              />
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Withdraw Confirmation Dialog (role="alertdialog") */}
      <ConfirmationDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw Application?"
        description={`Are you sure you want to withdraw your application for ${
          withdrawTarget ? getApplicationJobTitle(withdrawTarget) : 'this role'
        }? This action cannot be undone.`}
        confirmLabel="Withdraw Application"
        cancelLabel="Keep Application"
        variant="danger"
        isLoading={withdrawing}
        error={withdrawError}
        onConfirm={handleConfirmWithdraw}
        onCancel={() => {
          if (!withdrawing) {
            setWithdrawTarget(null);
            setWithdrawError(null);
          }
        }}
      />
    </div>
  );
}
