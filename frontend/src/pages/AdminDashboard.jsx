import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { adminApi } from '../api/admin';
import { MODERATION_STATUSES } from '../utils/constants';
import { formatDate, formatScore } from '../utils/formatters';
import ConfirmationDialog from '../components/ConfirmationDialog';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import KpiCard from '../components/KpiCard';
import LoadingSkeleton from '../components/LoadingSkeleton';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import {
  BarDistributionChart,
  ChartContainer,
  CircularProgressRing,
  PipelineFunnel,
  calcPercent,
} from '../components/charts';

function normalizeByStatus(byStatus) {
  const counts = {
    applied: 0,
    shortlisted: 0,
    interview: 0,
    offered: 0,
    rejected: 0,
    withdrawn: 0,
  };

  if (Array.isArray(byStatus)) {
    for (const item of byStatus) {
      const key = String(item?.status || item?._id || '').toLowerCase();
      if (key in counts) {
        counts[key] = Number(item?.count) || 0;
      }
    }
  } else if (byStatus && typeof byStatus === 'object') {
    for (const key of Object.keys(counts)) {
      if (typeof byStatus[key] === 'number') {
        counts[key] = byStatus[key];
      }
    }
  }

  return counts;
}

export default function AdminDashboard() {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState(null);

  const [analytics, setAnalytics] = useState(null);
  const [analyticsError, setAnalyticsError] = useState(null);

  const [pendingJobs, setPendingJobs] = useState([]);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [jobsError, setJobsError] = useState(null);

  const [approveTarget, setApproveTarget] = useState(null);
  const [approveReason, setApproveReason] = useState('');
  const [approving, setApproving] = useState(false);
  const [approveError, setApproveError] = useState(null);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setOverviewError(null);
    setAnalyticsError(null);
    setJobsError(null);

    const [overviewRes, analyticsRes, jobsRes] = await Promise.allSettled([
      adminApi.getOverview(),
      adminApi.getPlacementAnalytics(),
      adminApi.listJobs({
        page: 1,
        limit: 5,
        moderationStatus: MODERATION_STATUSES.PENDING_REVIEW,
      }),
    ]);

    if (overviewRes.status === 'fulfilled') {
      setOverview(overviewRes.value);
    } else {
      setOverviewError(overviewRes.reason);
    }

    if (analyticsRes.status === 'fulfilled') {
      setAnalytics(analyticsRes.value);
    } else {
      setAnalyticsError(analyticsRes.reason);
    }

    if (jobsRes.status === 'fulfilled') {
      setPendingJobs(jobsRes.value?.data || []);
      setPendingTotal(jobsRes.value?.pagination?.total ?? 0);
    } else {
      setJobsError(jobsRes.reason);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const statusCounts = useMemo(
    () => normalizeByStatus(analytics?.byStatus),
    [analytics]
  );

  const funnelStages = useMemo(
    () => [
      { key: 'applied', label: 'Applied', count: statusCounts.applied },
      { key: 'shortlisted', label: 'Shortlisted', count: statusCounts.shortlisted },
      { key: 'interview', label: 'Interview', count: statusCounts.interview },
      { key: 'offered', label: 'Offered', count: statusCounts.offered },
    ],
    [statusCounts]
  );

  const funnelHasData = useMemo(
    () =>
      Object.values(statusCounts).some((count) => Number(count) > 0),
    [statusCounts]
  );

  const byBranch = useMemo(
    () => (Array.isArray(analytics?.byBranch) ? analytics.byBranch : []),
    [analytics]
  );

  const branchChartData = useMemo(
    () =>
      byBranch.slice(0, 6).map((b, idx) => {
        const name = b.branch || b._id || `Branch ${idx + 1}`;
        const placed = Number(b.placed ?? b.count) || 0;
        const total = Number(b.total) || 0;
        return {
          key: name,
          label: `${name} (${placed}/${total})`,
          value: placed,
          color: placed > 0 ? '#8275FF' : '#292938',
        };
      }),
    [byBranch]
  );

  const placementRate = Number(analytics?.placementRate) || 0;
  const totalStudents =
    overview?.totalStudents ??
    byBranch.reduce((sum, b) => sum + (Number(b?.total) || 0), 0);
  const placedStudents =
    overview?.placedCount ??
    byBranch.reduce((sum, b) => sum + (Number(b?.placed ?? b?.count) || 0), 0);

  const allKpisZero =
    overview &&
    (overview.totalStudents ?? 0) === 0 &&
    (overview.totalRecruiters ?? 0) === 0 &&
    (overview.openJobs ?? 0) === 0 &&
    (overview.totalApplications ?? 0) === 0 &&
    (overview.placedCount ?? 0) === 0;

  async function handleConfirmApprove() {
    if (!approveTarget) return;
    const jobId = approveTarget._id || approveTarget.id;
    setApproving(true);
    setApproveError(null);
    try {
      await adminApi.moderateJob(jobId, {
        moderationStatus: MODERATION_STATUSES.APPROVED,
        reason: approveReason.trim() || undefined,
      });
      toast.success(
        'Job approved',
        `"${approveTarget.title}" has been approved and logged to the audit trail.`
      );
      setApproveTarget(null);
      setApproveReason('');
      await loadDashboard({ silent: true });
    } catch (err) {
      setApproveError(err?.message || 'Failed to approve job.');
    } finally {
      setApproving(false);
    }
  }

  if (loading) {
    return <LoadingSkeleton variant="page" />;
  }

  const kpis = [
    {
      label: 'Total Students',
      value: overview?.totalStudents ?? 0,
      icon: <Users className="h-4 w-4" />,
      tone: 'neutral',
      to: '/admin/users?role=student',
    },
    {
      label: 'Total Recruiters',
      value: overview?.totalRecruiters ?? 0,
      icon: <Building2 className="h-4 w-4" />,
      tone: 'neutral',
      to: '/admin/users?role=recruiter',
    },
    {
      label: 'Open Jobs',
      value: overview?.openJobs ?? 0,
      icon: <Briefcase className="h-4 w-4" />,
      tone: 'primary',
      to: '/admin/jobs?status=open',
    },
    {
      label: 'Total Applications',
      value: overview?.totalApplications ?? 0,
      icon: <FileText className="h-4 w-4" />,
      tone: 'neutral',
    },
    {
      label: 'Placed Students',
      value: overview?.placedCount ?? 0,
      icon: <Award className="h-4 w-4" />,
      tone: 'success',
      to: '/admin/analytics',
      hint:
        typeof analytics?.placementRate === 'number'
          ? `${formatScore(analytics.placementRate)} placement rate`
          : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Placement Cell Overview"
        subtitle="Platform-wide metrics across students, recruiters, and active hiring cycles."
        actions={
          <>
            <button
              type="button"
              onClick={() => loadDashboard({ silent: true })}
              disabled={refreshing}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-[#292938] bg-[#181821] px-3.5 text-sm font-medium text-[#C5C7D0] transition-colors duration-150 hover:bg-[#292938] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'motion-safe:animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <Link
              to="/admin/jobs?moderationStatus=pending_review"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>Moderate Jobs</span>
            </Link>
          </>
        }
      />

      {overviewError && (
        <ErrorBanner
          title="Unable to load platform overview"
          message={overviewError.message}
          onRetry={() => loadDashboard()}
        />
      )}

      {!overviewError && (
        <section aria-label="Platform KPIs" className="space-y-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {kpis.map((item) => (
              <KpiCard
                key={item.label}
                label={item.label}
                value={item.value}
                icon={item.icon}
                tone={item.tone}
                to={item.to}
                hint={item.hint}
                className="animate-cb-scale-in"
              />
            ))}
          </div>
          {allKpisZero && (
            <p className="text-xs text-[#C5C7D0]/80">
              No placement cycle records yet. Metrics will populate as students and recruiters join.
            </p>
          )}
        </section>
      )}

      <section aria-label="Operational Queues and Shortcuts" className="animate-cb-fade-up">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#C5C7D0]">
          Operational Queues &amp; Shortcuts
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Link
            to="/admin/users"
            className="group flex flex-col justify-between rounded-lg border border-[#292938] bg-[#181821] p-5 transition-colors duration-150 hover:border-[#8275FF]/60 hover:bg-[#1E1E2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#292938] bg-[#0B0B10] text-[#8275FF]">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">User Governance</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#C5C7D0]/85">
                  Activate or suspend student and recruiter accounts (AuditLog-backed).
                </p>
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#8275FF] group-hover:underline">
              Manage Users <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/admin/jobs?moderationStatus=pending_review"
            className="group flex flex-col justify-between rounded-lg border border-[#292938] bg-[#181821] p-5 transition-colors duration-150 hover:border-[#FF792F]/60 hover:bg-[#1E1E2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#FF792F]/30 bg-[#FF792F]/15 text-[#FF792F]">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Job Moderation</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#C5C7D0]/85">
                    Review pending_review and flagged job postings across the portal.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-[#FF792F]/40 bg-[#FF792F]/15 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#FF792F]">
                {pendingTotal} pending
              </span>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#FF792F] group-hover:underline">
              Open Queue <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/admin/analytics"
            className="group flex flex-col justify-between rounded-lg border border-[#292938] bg-[#181821] p-5 transition-colors duration-150 hover:border-[#8275FF]/60 hover:bg-[#1E1E2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#292938] bg-[#0B0B10] text-[#8275FF]">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Placement Analytics</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#C5C7D0]/85">
                  Inspect placement rates by branch, funnel conversion, and top skills.
                </p>
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#8275FF] group-hover:underline">
              View Analytics <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>

      <section
        aria-label="Recent Moderation and Pipeline Snapshot"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2 animate-cb-fade-up"
      >
        {/* Pending Moderation Queue */}
        <div className="flex flex-col rounded-xl border border-[#292938] bg-[#181821] p-5">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#292938] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Pending Job Moderation Queue
              </h2>
              <p className="mt-0.5 text-xs text-[#C5C7D0]/75">
                Top 5 postings awaiting compliance approval
              </p>
            </div>
            <Link
              to="/admin/jobs?moderationStatus=pending_review"
              className="text-xs font-medium text-[#8275FF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            >
              View all ({pendingTotal})
            </Link>
          </div>

          {jobsError ? (
            <ErrorBanner
              message={jobsError.message}
              onRetry={() => loadDashboard({ silent: true })}
            />
          ) : pendingJobs.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5 text-emerald-400" />}
              title="All caught up"
              description="No job postings are currently awaiting review."
              className="flex-1 border-[#292938] bg-[#0B0B10] py-8"
            />
          ) : (
            <ul className="divide-y divide-[#292938]">
              {pendingJobs.map((job) => {
                const id = job._id || job.id;
                return (
                  <li
                    key={id}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-white">
                          {job.title}
                        </p>
                        <StatusBadge status={job.moderationStatus || 'pending_review'} />
                      </div>
                      <p className="mt-0.5 text-xs text-[#C5C7D0]/80">
                        {job.companyName || 'Recruiter'} · {job.location || 'Location N/A'}
                        {job.deadline && (
                          <span className="ml-2 font-mono tabular-nums text-[#8E92A4]">
                            Due {formatDate(job.deadline)}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        to="/admin/jobs?moderationStatus=pending_review"
                        className="inline-flex h-9 items-center rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] transition-colors hover:bg-[#292938] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                      >
                        Review
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setApproveTarget(job);
                          setApproveReason('');
                          setApproveError(null);
                        }}
                        className="inline-flex h-9 items-center rounded-md bg-[#8275FF] px-3 text-xs font-semibold text-[#0B0B10] transition-colors hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                      >
                        Approve
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Application Pipeline Snapshot */}
        <ChartContainer
          title="Application Pipeline Snapshot"
          subtitle="Platform-wide stage conversion from placement analytics"
          unavailable={Boolean(analyticsError)}
          unavailableMessage={
            analyticsError?.message || 'Unable to load placement pipeline analytics.'
          }
          empty={!analyticsError && !funnelHasData}
          emptyMessage="No application pipeline activity recorded yet."
          tableData={{
            columns: [
              { key: 'stage', label: 'Stage' },
              { key: 'count', label: 'Count', numeric: true },
            ],
            rows: [
              { stage: 'Applied', count: statusCounts.applied },
              { stage: 'Shortlisted', count: statusCounts.shortlisted },
              { stage: 'Interview', count: statusCounts.interview },
              { stage: 'Offered', count: statusCounts.offered },
              { stage: 'Rejected', count: statusCounts.rejected },
              { stage: 'Withdrawn', count: statusCounts.withdrawn },
            ],
          }}
        >
          <PipelineFunnel stages={funnelStages} />
        </ChartContainer>
      </section>

      <section
        aria-label="Placement Rate and Branch Distribution"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-cb-fade-up"
      >
        <ChartContainer
          title="Overall Placement Rate"
          subtitle="Placed vs total active student profiles"
          unavailable={Boolean(analyticsError)}
          unavailableMessage={
            analyticsError?.message || 'Unable to load placement rate analytics.'
          }
          empty={!analyticsError && totalStudents === 0 && placementRate === 0}
          emptyMessage="No student placement records available yet."
          tableData={{
            columns: [
              { key: 'metric', label: 'Metric' },
              { key: 'value', label: 'Value', align: 'right' },
            ],
            rows: [
              { id: 'placed', metric: 'Placed Students', value: placedStudents },
              { id: 'total', metric: 'Total Students', value: totalStudents },
              { id: 'rate', metric: 'Placement Rate', value: formatScore(placementRate) },
            ],
          }}
          className="lg:col-span-4"
        >
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-4 rounded-lg border border-[#292938] bg-[#0B0B10] p-4">
            <CircularProgressRing
              value={placementRate}
              max={100}
              size={128}
              strokeWidth={11}
              label="Placement Rate"
              sublabel={`${placedStudents}/${totalStudents}`}
              accentColor="#8275FF"
            />
            <div className="flex items-center gap-4 text-xs text-[#C5C7D0]">
              <span>
                Placed:{' '}
                <strong className="font-mono tabular-nums text-[#F4F4F8]">
                  {placedStudents}
                </strong>
              </span>
              <span className="text-[#3A3A4E]">·</span>
              <span>
                Total:{' '}
                <strong className="font-mono tabular-nums text-[#F4F4F8]">
                  {totalStudents}
                </strong>
              </span>
            </div>
          </div>
        </ChartContainer>

        <ChartContainer
          title="Placement by Branch"
          subtitle="Placed students across academic departments"
          unavailable={Boolean(analyticsError)}
          unavailableMessage={
            analyticsError?.message || 'Unable to load branch placement breakdown.'
          }
          empty={!analyticsError && branchChartData.length === 0}
          emptyMessage="No branch placement data recorded yet."
          tableData={{
            columns: [
              { key: 'branch', label: 'Branch' },
              { key: 'placed', label: 'Placed', align: 'right' },
              { key: 'total', label: 'Total', align: 'right' },
              { key: 'rate', label: 'Rate', align: 'right' },
            ],
            rows: byBranch.slice(0, 6).map((b) => {
              const placed = Number(b.placed ?? b.count) || 0;
              const total = Number(b.total) || 0;
              return {
                id: b.branch || b._id || 'unknown',
                branch: b.branch || b._id || 'Unknown',
                placed,
                total,
                rate: `${calcPercent(placed, total, 1)}%`,
              };
            }),
          }}
          className="lg:col-span-8"
        >
          <BarDistributionChart
            orientation="horizontal"
            data={branchChartData}
            showPercentage={false}
            ariaLabel="Placed students by branch"
            emptyMessage="No branch placement data recorded yet."
          />
        </ChartContainer>
      </section>

      {/* Honest unavailable state for unbacked metrics */}
      <ChartContainer
        title="Placed Salary Distribution & Period-over-Period Deltas"
        subtitle="Compensation bands and historical % change metrics"
        unavailable
        unavailableMessage="Placed-salary distribution and period-over-period % change deltas are not provided by /api/v1/admin/overview or /api/v1/admin/analytics/placements."
        className="animate-cb-fade-up"
      />

      <ConfirmationDialog
        open={Boolean(approveTarget)}
        variant="primary"
        title="Approve Job Posting"
        description={
          approveTarget ? (
            <span className="block space-y-3">
              <span className="block">
                Approve <strong className="text-white">{approveTarget.title}</strong> at{' '}
                <strong className="text-white">{approveTarget.companyName || 'Recruiter'}</strong>{' '}
                for student visibility?
              </span>
              <span className="block">
                <label
                  htmlFor="dashboard-approve-reason"
                  className="mb-1 block text-xs font-medium text-[#C5C7D0]"
                >
                  Audit Reason (optional)
                </label>
                <textarea
                  id="dashboard-approve-reason"
                  rows={2}
                  maxLength={1000}
                  value={approveReason}
                  onChange={(e) => setApproveReason(e.target.value)}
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
        confirmLabel="Confirm Approve"
        isLoading={approving}
        error={approveError}
        onConfirm={handleConfirmApprove}
        onCancel={() => {
          if (!approving) {
            setApproveTarget(null);
            setApproveError(null);
          }
        }}
      />
    </div>
  );
}
