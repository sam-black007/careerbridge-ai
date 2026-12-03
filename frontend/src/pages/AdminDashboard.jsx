import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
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
import LoadingSkeleton from '../components/LoadingSkeleton';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import TelemetryRail from '../components/TelemetryRail';
import { Award } from 'lucide-react';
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

  const funnelStages = useMemo(() => {
    const offeredCount = statusCounts.offered;
    const interviewReached = statusCounts.interview + offeredCount;
    const shortlistedReached = statusCounts.shortlisted + interviewReached;
    const totalApplications =
      statusCounts.applied +
      shortlistedReached +
      statusCounts.rejected +
      statusCounts.withdrawn;

    return [
      { key: 'applied', label: 'Applied', count: totalApplications },
      { key: 'shortlisted', label: 'Shortlisted', count: shortlistedReached },
      { key: 'interview', label: 'Interview', count: interviewReached },
      { key: 'offered', label: 'Offered', count: offeredCount },
    ];
  }, [statusCounts]);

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
              className="inline-flex h-10 items-center gap-2 rounded-md border border-[#262636] bg-[#14141D] px-3.5 text-sm font-medium text-[#D4D6E0] transition-colors duration-150 hover:bg-[#1B1B26] hover:text-[#F7F7FA] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'motion-safe:animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <Link
              to="/admin/jobs?moderationStatus=pending_review"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#968BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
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
        <div className="space-y-2">
          <TelemetryRail ariaLabel="Platform KPIs" items={kpis} />
          {allKpisZero && (
            <p className="text-xs text-[#9FA3B8]">
              No placement cycle records yet. Metrics will populate as students and recruiters join.
            </p>
          )}
        </div>
      )}

      <section aria-label="Operational Queues and Shortcuts">
        <h2 className="mb-3 font-display text-sm font-semibold text-[#D4D6E0]">
          Operational Queues
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Link
            to="/admin/users"
            className="group flex flex-col justify-between rounded-xl border border-[#262636] bg-[#14141D] p-5 transition-colors duration-150 hover:border-[#8275FF]/60 hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#262636] bg-[#0B0B10] text-[#A89FFF]">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F7F7FA]">User Governance</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#9FA3B8]">
                  Activate or suspend student and recruiter accounts with full audit history.
                </p>
              </div>
            </div>
            <span className="mt-4 text-xs font-medium text-[#A89FFF] group-hover:underline">
              Manage Users
            </span>
          </Link>

          <Link
            to="/admin/jobs?moderationStatus=pending_review"
            className="group flex flex-col justify-between rounded-xl border border-[#262636] bg-[#14141D] p-5 transition-colors duration-150 hover:border-[#FF792F]/60 hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#FF792F]/30 bg-[#FF792F]/15 text-[#FF792F]">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#F7F7FA]">Job Moderation</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#9FA3B8]">
                    Review pending and flagged job postings before student visibility.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-[#FF792F]/40 bg-[#FF792F]/15 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#FF792F]">
                {pendingTotal} pending
              </span>
            </div>
            <span className="mt-4 text-xs font-medium text-[#FF792F] group-hover:underline">
              Open Queue
            </span>
          </Link>

          <Link
            to="/admin/analytics"
            className="group flex flex-col justify-between rounded-xl border border-[#262636] bg-[#14141D] p-5 transition-colors duration-150 hover:border-[#8275FF]/60 hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#262636] bg-[#0B0B10] text-[#A89FFF]">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F7F7FA]">Placement Analytics</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#9FA3B8]">
                  Inspect placement rates by branch, funnel conversion, and top skills.
                </p>
              </div>
            </div>
            <span className="mt-4 text-xs font-medium text-[#A89FFF] group-hover:underline">
              View Analytics
            </span>
          </Link>
        </div>
      </section>

      <section
        aria-label="Recent Moderation and Pipeline Snapshot"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        {/* Pending Moderation Queue */}
        <div className="flex flex-col rounded-xl border border-[#262636] bg-[#14141D] p-5">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#262636] pb-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F7F7FA]">
                Pending Job Moderation Queue
              </h2>
              <p className="mt-0.5 text-xs text-[#9FA3B8]">
                Top 5 postings awaiting compliance approval
              </p>
            </div>
            <Link
              to="/admin/jobs?moderationStatus=pending_review"
              className="text-xs font-medium text-[#A89FFF] hover:text-[#C2BCFF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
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
              className="flex-1 border-[#262636] bg-[#0B0B10] py-8"
            />
          ) : (
            <ul className="divide-y divide-[#262636]">
              {pendingJobs.map((job) => {
                const id = job._id || job.id;
                return (
                  <li
                    key={id}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-[#F7F7FA]">
                          {job.title}
                        </p>
                        <StatusBadge status={job.moderationStatus || 'pending_review'} />
                      </div>
                      <p className="mt-0.5 text-xs text-[#D4D6E0]">
                        {job.companyName || 'Recruiter'} · {job.location || 'Location N/A'}
                        {job.deadline && (
                          <span className="ml-2 font-mono tabular-nums text-[#9FA3B8]">
                            Due {formatDate(job.deadline)}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        to="/admin/jobs?moderationStatus=pending_review"
                        className="inline-flex h-9 items-center rounded-md border border-[#262636] bg-[#0B0B10] px-3 text-xs font-medium text-[#D4D6E0] transition-colors hover:bg-[#1B1B26] hover:text-[#F7F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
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
                        className="inline-flex h-9 items-center rounded-md bg-[#8275FF] px-3 text-xs font-semibold text-[#0B0B10] transition-colors hover:bg-[#968BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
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
          subtitle="Platform-wide cumulative progression from placement analytics"
          unavailable={Boolean(analyticsError)}
          unavailableMessage={
            analyticsError?.message || 'Unable to load placement pipeline analytics.'
          }
          empty={!analyticsError && !funnelHasData}
          emptyMessage="No application pipeline activity recorded yet."
          tableData={{
            columns: [
              { key: 'stage', label: 'Stage' },
              { key: 'count', label: 'Count', align: 'right' },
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
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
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
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-4 rounded-lg border border-[#262636] bg-[#0B0B10] p-4">
            <CircularProgressRing
              value={placementRate}
              max={100}
              size={128}
              strokeWidth={11}
              label="Placement Rate"
              sublabel={`${placedStudents}/${totalStudents}`}
              accentColor="#8275FF"
            />
            <div className="flex items-center gap-4 text-xs text-[#D4D6E0]">
              <span>
                Placed:{' '}
                <strong className="font-mono tabular-nums text-[#F7F7FA]">
                  {placedStudents}
                </strong>
              </span>
              <span className="text-[#36364C]">·</span>
              <span>
                Total:{' '}
                <strong className="font-mono tabular-nums text-[#F7F7FA]">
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
