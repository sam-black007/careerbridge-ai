import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { adminApi } from '../api/admin';
import { JOB_STATUSES, MODERATION_STATUSES } from '../utils/constants';
import { formatDate } from '../utils/formatters';
import ConfirmationDialog from '../components/ConfirmationDialog';
import DataTable from '../components/DataTable';
import ErrorBanner from '../components/ErrorBanner';
import FilterToolbar from '../components/FilterToolbar';
import PageHeader from '../components/PageHeader';
import SlideOverDrawer from '../components/SlideOverDrawer';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../components/Toast';

const VALID_MOD_STATUSES = new Set(Object.values(MODERATION_STATUSES));
const VALID_JOB_STATUSES = new Set(Object.values(JOB_STATUSES));

const ACTION_META = {
  [MODERATION_STATUSES.APPROVED]: {
    title: 'Approve Job Posting',
    confirmLabel: 'Confirm Approve',
    variant: 'primary',
    verb: 'approved',
  },
  [MODERATION_STATUSES.FLAGGED]: {
    title: 'Flag Job Posting',
    confirmLabel: 'Confirm Flag',
    variant: 'warning',
    verb: 'flagged',
  },
  [MODERATION_STATUSES.REMOVED]: {
    title: 'Remove Job Posting',
    confirmLabel: 'Confirm Remove',
    variant: 'danger',
    verb: 'removed',
  },
};

export default function AdminJobsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlMod = VALID_MOD_STATUSES.has(searchParams.get('moderationStatus') || '')
    ? searchParams.get('moderationStatus')
    : '';
  const urlStatus = VALID_JOB_STATUSES.has(searchParams.get('status') || '')
    ? searchParams.get('status')
    : '';

  const [modFilter, setModFilter] = useState(urlMod);
  const [statusFilter, setStatusFilter] = useState(urlStatus);

  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [error, setError] = useState(null);

  const [inspectJob, setInspectJob] = useState(null);

  const [modDialog, setModDialog] = useState(null); // { job, targetStatus }
  const [reason, setReason] = useState('');
  const [moderating, setModerating] = useState(false);
  const [dialogError, setDialogError] = useState(null);

  useEffect(() => {
    setModFilter(urlMod);
    setStatusFilter(urlStatus);
  }, [urlMod, urlStatus]);

  const syncQueryParams = useCallback(
    (nextMod, nextStatus) => {
      const next = new URLSearchParams();
      if (nextMod) next.set('moderationStatus', nextMod);
      if (nextStatus) next.set('status', nextStatus);
      setSearchParams(next, { replace: true });
    },
    [setSearchParams]
  );

  const loadJobs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminApi.listJobs({
          page,
          limit: 20,
          moderationStatus: modFilter || undefined,
          status: statusFilter || undefined,
        });
        const nextJobs = res.data || [];
        setJobs(nextJobs);
        setPagination(
          res.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
        );
        setInspectJob((prev) => {
          if (!prev) return null;
          const prevId = prev._id || prev.id;
          return nextJobs.find((j) => (j._id || j.id) === prevId) || prev;
        });
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [modFilter, statusFilter]
  );

  useEffect(() => {
    loadJobs(1);
  }, [loadJobs]);

  function handleModChange(value) {
    setModFilter(value);
    syncQueryParams(value, statusFilter);
  }

  function handleStatusChange(value) {
    setStatusFilter(value);
    syncQueryParams(modFilter, value);
  }

  function handleClearFilters() {
    setModFilter('');
    setStatusFilter('');
    setSearchParams({}, { replace: true });
  }

  function openModerationDialog(job, targetStatus) {
    setModDialog({ job, targetStatus });
    setReason('');
    setDialogError(null);
  }

  async function handleConfirmModerate() {
    if (!modDialog) return;
    const { job, targetStatus } = modDialog;
    const jobId = job._id || job.id;
    const meta = ACTION_META[targetStatus];

    setModerating(true);
    setDialogError(null);
    try {
      await adminApi.moderateJob(jobId, {
        moderationStatus: targetStatus,
        reason: reason.trim() || undefined,
      });
      toast.success(
        `Job ${meta?.verb || 'updated'}`,
        `"${job.title}" is now ${meta?.verb || targetStatus}.`
      );
      setModDialog(null);
      setReason('');
      await loadJobs(pagination.page);
    } catch (err) {
      setDialogError(err?.message || 'Failed to moderate job.');
    } finally {
      setModerating(false);
    }
  }

  const hasActiveFilters = Boolean(modFilter || statusFilter);

  const columns = [
    {
      key: 'title',
      header: 'Job',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-[#F4F4F8]">{row.title}</p>
          <p className="truncate text-xs text-[#8E92A4]">
            {row.companyName || 'Recruiter'} · {row.location || 'Location N/A'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Job Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'moderationStatus',
      header: 'Moderation',
      render: (row) => (
        <StatusBadge
          status={row.moderationStatus || MODERATION_STATUSES.PENDING_REVIEW}
        />
      ),
    },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-[#8E92A4]">
          {formatDate(row.deadline)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Moderation Actions',
      render: (row) => (
        <div
          className="flex flex-wrap items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setInspectJob(row)}
            className="inline-flex h-9 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 text-xs font-medium text-[#C5C7D0] transition-colors hover:bg-[#292938] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Inspect</span>
          </button>
          <button
            type="button"
            disabled={row.moderationStatus === MODERATION_STATUSES.APPROVED}
            onClick={() =>
              openModerationDialog(row, MODERATION_STATUSES.APPROVED)
            }
            className="inline-flex h-9 items-center rounded-md bg-[#8275FF] px-2.5 text-xs font-semibold text-[#0B0B10] transition-colors hover:bg-[#9388FF] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
          >
            Approve
          </button>
          <button
            type="button"
            disabled={row.moderationStatus === MODERATION_STATUSES.FLAGGED}
            onClick={() =>
              openModerationDialog(row, MODERATION_STATUSES.FLAGGED)
            }
            className="inline-flex h-9 items-center rounded-md border border-[#FF792F]/40 bg-[#FF792F]/15 px-2.5 text-xs font-medium text-[#FF792F] transition-colors hover:bg-[#FF792F] hover:text-[#0B0B10] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
          >
            Flag
          </button>
          <button
            type="button"
            disabled={row.moderationStatus === MODERATION_STATUSES.REMOVED}
            onClick={() =>
              openModerationDialog(row, MODERATION_STATUSES.REMOVED)
            }
            className="inline-flex h-9 items-center rounded-md border border-rose-800/70 bg-rose-950/50 px-2.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
          >
            Remove
          </button>
        </div>
      ),
    },
  ];

  const activeDialogMeta = modDialog ? ACTION_META[modDialog.targetStatus] : null;
  const eligibility = inspectJob?.eligibility || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Oversight"
        subtitle="Inspect and moderate recruiter job postings across the university portal."
        badge={
          <span className="rounded-full border border-[#292938] bg-[#181821] px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-[#C5C7D0]">
            {pagination.total ?? 0} total
          </span>
        }
      />

      <FilterToolbar
        filters={[
          {
            key: 'moderationStatus',
            label: 'Filter by moderation status',
            value: modFilter,
            onChange: handleModChange,
            options: [
              { value: '', label: 'All Moderation Statuses' },
              { value: 'pending_review', label: 'Pending Review' },
              { value: 'approved', label: 'Approved' },
              { value: 'flagged', label: 'Flagged' },
              { value: 'removed', label: 'Removed' },
            ],
          },
          {
            key: 'status',
            label: 'Filter by job status',
            value: statusFilter,
            onChange: handleStatusChange,
            options: [
              { value: '', label: 'All Job Statuses' },
              { value: 'open', label: 'Open' },
              { value: 'closed', label: 'Closed' },
              { value: 'draft', label: 'Draft' },
              { value: 'paused', label: 'Paused' },
              { value: 'filled', label: 'Filled' },
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onClear={handleClearFilters}
      />

      {error && (
        <ErrorBanner
          message={error.message}
          onRetry={() => loadJobs(pagination.page)}
        />
      )}

      <DataTable
        columns={columns}
        data={jobs}
        isLoading={loading}
        onRowClick={(row) => setInspectJob(row)}
        emptyTitle="No jobs found"
        emptyDescription={
          hasActiveFilters
            ? 'No job postings match your selected moderation or job status filters.'
            : 'No job postings have been submitted yet.'
        }
        pagination={{
          ...pagination,
          onPageChange: (p) => loadJobs(p),
        }}
      />

      <SlideOverDrawer
        open={Boolean(inspectJob)}
        title={inspectJob?.title || 'Job Details'}
        subtitle={
          inspectJob
            ? `${inspectJob.companyName || 'Recruiter'} · ${
                inspectJob.location || 'Location N/A'
              }`
            : ''
        }
        onClose={() => setInspectJob(null)}
        footer={
          inspectJob && (
            <>
              <button
                type="button"
                disabled={
                  inspectJob.moderationStatus === MODERATION_STATUSES.APPROVED
                }
                onClick={() =>
                  openModerationDialog(inspectJob, MODERATION_STATUSES.APPROVED)
                }
                className="inline-flex h-10 items-center rounded-md bg-[#8275FF] px-4 text-xs font-semibold text-[#0B0B10] transition-colors hover:bg-[#9388FF] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
              >
                Approve
              </button>
              <button
                type="button"
                disabled={
                  inspectJob.moderationStatus === MODERATION_STATUSES.FLAGGED
                }
                onClick={() =>
                  openModerationDialog(inspectJob, MODERATION_STATUSES.FLAGGED)
                }
                className="inline-flex h-10 items-center rounded-md border border-[#FF792F]/40 bg-[#FF792F]/15 px-4 text-xs font-medium text-[#FF792F] transition-colors hover:bg-[#FF792F] hover:text-[#0B0B10] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
              >
                Flag
              </button>
              <button
                type="button"
                disabled={
                  inspectJob.moderationStatus === MODERATION_STATUSES.REMOVED
                }
                onClick={() =>
                  openModerationDialog(inspectJob, MODERATION_STATUSES.REMOVED)
                }
                className="inline-flex h-10 items-center rounded-md border border-rose-800/70 bg-rose-950/60 px-4 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
              >
                Remove
              </button>
            </>
          )
        }
      >
        {inspectJob && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={inspectJob.status} />
              <StatusBadge
                status={
                  inspectJob.moderationStatus ||
                  MODERATION_STATUSES.PENDING_REVIEW
                }
              />
              {inspectJob.jobType && (
                <span className="rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 py-0.5 text-xs text-[#C5C7D0]">
                  {String(inspectJob.jobType).replace(/_/g, ' ')}
                </span>
              )}
              {inspectJob.workMode && (
                <span className="rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 py-0.5 text-xs text-[#C5C7D0]">
                  {inspectJob.workMode}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-[#292938] bg-[#0B0B10] p-4 text-xs">
              <div>
                <dt className="text-[#8E92A4]">Deadline</dt>
                <dd className="mt-1 font-mono tabular-nums text-[#F4F4F8]">
                  {formatDate(inspectJob.deadline)}
                </dd>
              </div>
              <div>
                <dt className="text-[#8E92A4]">Openings</dt>
                <dd className="mt-1 font-mono tabular-nums text-[#F4F4F8]">
                  {inspectJob.openingsCount ?? 1}
                </dd>
              </div>
              <div>
                <dt className="text-[#8E92A4]">Package (LPA)</dt>
                <dd className="mt-1 font-mono tabular-nums text-[#F4F4F8]">
                  {inspectJob.packageLpa != null
                    ? `${inspectJob.packageLpa} LPA`
                    : 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-[#8E92A4]">Applications</dt>
                <dd className="mt-1 font-mono tabular-nums text-[#F4F4F8]">
                  {inspectJob.applicationCount ?? 0}
                </dd>
              </div>
            </dl>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8E92A4]">
                Description
              </h3>
              <p className="whitespace-pre-line rounded-lg border border-[#292938] bg-[#0B0B10] p-4 text-sm leading-relaxed text-[#C5C7D0]">
                {inspectJob.description || 'No description provided.'}
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8E92A4]">
                Eligibility Criteria
              </h3>
              <dl className="space-y-2.5 rounded-lg border border-[#292938] bg-[#0B0B10] p-4 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#8E92A4]">Minimum CGPA</dt>
                  <dd className="font-mono tabular-nums text-[#F4F4F8]">
                    {eligibility.minCgpa ?? 0}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#8E92A4]">Max Backlogs</dt>
                  <dd className="font-mono tabular-nums text-[#F4F4F8]">
                    {eligibility.maxBacklogs ?? 'No limit'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8E92A4]">Allowed Branches</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {Array.isArray(eligibility.allowedBranches) &&
                    eligibility.allowedBranches.length > 0 ? (
                      eligibility.allowedBranches.map((branch) => (
                        <span
                          key={branch}
                          className="rounded border border-[#292938] bg-[#181821] px-2 py-0.5 text-[#F4F4F8]"
                        >
                          {branch}
                        </span>
                      ))
                    ) : (
                      <span className="text-[#C5C7D0]">All branches</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8E92A4]">Allowed Degrees</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {Array.isArray(eligibility.allowedDegrees) &&
                    eligibility.allowedDegrees.length > 0 ? (
                      eligibility.allowedDegrees.map((degree) => (
                        <span
                          key={degree}
                          className="rounded border border-[#292938] bg-[#181821] px-2 py-0.5 text-[#F4F4F8]"
                        >
                          {degree}
                        </span>
                      ))
                    ) : (
                      <span className="text-[#C5C7D0]">All degrees</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8E92A4]">Required Skills</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {Array.isArray(eligibility.requiredSkills) &&
                    eligibility.requiredSkills.length > 0 ? (
                      eligibility.requiredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded border border-[#8275FF]/40 bg-[#8275FF]/15 px-2 py-0.5 text-[#C5C7D0]"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-[#C5C7D0]">None specified</span>
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            {(inspectJob.moderationNotes || inspectJob.moderatedAt) && (
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8E92A4]">
                  Last Moderation Record
                </h3>
                <div className="rounded-lg border border-[#292938] bg-[#0B0B10] p-4 text-xs text-[#C5C7D0]">
                  {inspectJob.moderatedAt && (
                    <p className="font-mono text-[#8E92A4]">
                      Moderated on {formatDate(inspectJob.moderatedAt)}
                    </p>
                  )}
                  {inspectJob.moderationNotes && (
                    <p className="mt-1.5 text-[#F4F4F8]">
                      {inspectJob.moderationNotes}
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmationDialog
        open={Boolean(modDialog)}
        variant={activeDialogMeta?.variant || 'danger'}
        title={activeDialogMeta?.title || 'Moderate Job'}
        description={
          modDialog ? (
            <span className="block space-y-3">
              <span className="block">
                Confirm setting{' '}
                <strong className="text-white">{modDialog.job.title}</strong> (
                {modDialog.job.companyName || 'Recruiter'}) to{' '}
                <strong className="text-white">
                  {modDialog.targetStatus}
                </strong>
                .
                {modDialog.targetStatus === MODERATION_STATUSES.REMOVED && (
                  <span className="mt-1 block text-xs text-rose-300">
                    Removing a job also closes it (status: closed) and notifies
                    the recruiter.
                  </span>
                )}
              </span>
              <span className="block">
                <label
                  htmlFor="job-moderation-reason"
                  className="mb-1 block text-xs font-medium text-[#C5C7D0]"
                >
                  Audit Reason (optional)
                </label>
                <textarea
                  id="job-moderation-reason"
                  rows={2}
                  maxLength={1000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional audit reason (recorded in AuditLog)..."
                  className="w-full rounded-md border border-[#292938] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F4F8] placeholder:text-[#8E92A4] focus-visible:border-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                />
              </span>
              <span className="block text-xs text-[#8E92A4]">
                This action is logged to the immutable placement audit trail.
              </span>
            </span>
          ) : (
            ''
          )
        }
        confirmLabel={activeDialogMeta?.confirmLabel || 'Confirm'}
        isLoading={moderating}
        error={dialogError}
        onConfirm={handleConfirmModerate}
        onCancel={() => {
          if (!moderating) {
            setModDialog(null);
            setDialogError(null);
          }
        }}
      />
    </div>
  );
}
