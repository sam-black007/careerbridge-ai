import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { adminApi } from '../api/admin';
import { formatScore } from '../utils/formatters';
import ErrorBanner from '../components/ErrorBanner';
import FilterToolbar from '../components/FilterToolbar';
import LoadingSkeleton from '../components/LoadingSkeleton';
import PageHeader from '../components/PageHeader';
import {
  BarDistributionChart,
  ChartContainer,
  CircularProgressRing,
  PipelineFunnel,
  calcPercent,
} from '../components/charts';

const DEFAULT_BRANCHES = [
  'CSE',
  'IT',
  'ECE',
  'EEE',
  'ME',
  'CE',
  'AI/ML',
  'Data Science',
];

const GRADUATION_YEARS = ['2024', '2025', '2026', '2027', '2028', '2029', '2030'];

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

export default function AdminAnalyticsPage() {
  const [graduationYear, setGraduationYear] = useState('');
  const [branch, setBranch] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [knownBranches, setKnownBranches] = useState(DEFAULT_BRANCHES);

  const loadAnalytics = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const data = await adminApi.getPlacementAnalytics({
          graduationYear: graduationYear || undefined,
          branch: branch || undefined,
        });
        setAnalytics(data);

        if (Array.isArray(data?.byBranch) && data.byBranch.length > 0) {
          setKnownBranches((prev) => {
            const merged = new Set(prev);
            for (const row of data.byBranch) {
              const name = row?.branch || row?._id;
              if (name && name !== 'Unknown') merged.add(name);
            }
            return [...merged];
          });
        }
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [graduationYear, branch]
  );

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const byBranch = useMemo(
    () => (Array.isArray(analytics?.byBranch) ? analytics.byBranch : []),
    [analytics]
  );

  const topSkills = useMemo(
    () => (Array.isArray(analytics?.topSkills) ? analytics.topSkills : []),
    [analytics]
  );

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
    () => Object.values(statusCounts).some((count) => Number(count) > 0),
    [statusCounts]
  );

  const { totalStudents, placedStudents } = useMemo(() => {
    return byBranch.reduce(
      (acc, row) => ({
        totalStudents: acc.totalStudents + (Number(row?.total) || 0),
        placedStudents: acc.placedStudents + (Number(row?.placed ?? row?.count) || 0),
      }),
      { totalStudents: 0, placedStudents: 0 }
    );
  }, [byBranch]);

  const branchChartData = useMemo(
    () =>
      byBranch.map((b, idx) => {
        const name = b.branch || b._id || `Branch ${idx + 1}`;
        const placed = Number(b.placed ?? b.count) || 0;
        const total = Number(b.total) || 0;
        return {
          key: name,
          label: `${name} (${placed}/${total} placed)`,
          value: placed,
          color: placed > 0 ? '#8275FF' : '#292938',
        };
      }),
    [byBranch]
  );

  const skillChartData = useMemo(
    () =>
      topSkills.map((s, idx) => {
        const name = s.skill || s._id || `Skill ${idx + 1}`;
        return {
          key: name,
          label: name,
          value: Number(s.count) || 0,
          color: idx < 3 ? '#FF792F' : '#8275FF',
        };
      }),
    [topSkills]
  );

  const hasActiveFilters = Boolean(graduationYear || branch);
  const placementRate = Number(analytics?.placementRate) || 0;

  if (loading && !analytics) {
    return <LoadingSkeleton variant="page" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Placement Analytics"
        subtitle="Department placement rates, application funnel counts, and high-demand skills."
        actions={
          <button
            type="button"
            onClick={() => loadAnalytics({ silent: true })}
            disabled={refreshing}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#292938] bg-[#181821] px-3.5 text-sm font-medium text-[#C5C7D0] transition-colors duration-150 hover:bg-[#292938] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'motion-safe:animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        }
      />

      <FilterToolbar
        filters={[
          {
            key: 'graduationYear',
            label: 'Filter by graduation year',
            value: graduationYear,
            onChange: setGraduationYear,
            options: [
              { value: '', label: 'All Graduation Years' },
              ...GRADUATION_YEARS.map((yr) => ({
                value: yr,
                label: `Class of ${yr}`,
              })),
            ],
          },
          {
            key: 'branch',
            label: 'Filter by branch',
            value: branch,
            onChange: setBranch,
            options: [
              { value: '', label: 'All Branches' },
              ...knownBranches.map((b) => ({ value: b, label: b })),
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onClear={() => {
          setGraduationYear('');
          setBranch('');
        }}
      />

      {error && (
        <ErrorBanner
          title="Failed to load placement analytics"
          message={error.message}
          onRetry={() => loadAnalytics()}
        />
      )}

      {/* Hero Placement Rate Card */}
      <section
        aria-label="Overall Placement Rate"
        className="rounded-xl border border-[#292938] bg-[#181821] p-6"
      >
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-6">
            <CircularProgressRing
              value={placementRate}
              max={100}
              size={120}
              strokeWidth={10}
              label="Placement Rate"
              sublabel={
                totalStudents > 0
                  ? `${placedStudents}/${totalStudents}`
                  : '0/0'
              }
              accentColor="#8275FF"
            />
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#8E92A4]">
                Overall Placement Rate
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#F4F4F8]">
                {formatScore(placementRate)}
              </p>
              <p className="mt-1 text-xs text-[#C5C7D0]">
                {hasActiveFilters
                  ? `Filtered view${
                      graduationYear ? ` · Class of ${graduationYear}` : ''
                    }${branch ? ` · ${branch}` : ''}`
                  : 'Across all active student profiles'}
              </p>
            </div>
          </div>

          <dl className="grid w-full grid-cols-3 gap-4 rounded-lg border border-[#292938] bg-[#0B0B10] p-4 sm:w-auto sm:min-w-[300px]">
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-[#8E92A4]">
                Students
              </dt>
              <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                {totalStudents}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-[#8E92A4]">
                Placed
              </dt>
              <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-400">
                {placedStudents}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-[#8E92A4]">
                Unplaced
              </dt>
              <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#C5C7D0]">
                {Math.max(0, totalStudents - placedStudents)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Branch & Funnel Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartContainer
          title="Placement by Branch"
          subtitle="Placed vs total students across departments"
          loading={loading}
          empty={byBranch.length === 0}
          emptyMessage="No branch placement data available for the selected filters."
          tableData={{
            columns: [
              { key: 'branch', label: 'Branch' },
              { key: 'placed', label: 'Placed', numeric: true },
              { key: 'total', label: 'Total', numeric: true },
              { key: 'rate', label: 'Rate', numeric: true },
            ],
            rows: byBranch.map((b) => {
              const placed = Number(b.placed ?? b.count) || 0;
              const total = Number(b.total) || 0;
              return {
                branch: b.branch || b._id || 'Unknown',
                placed,
                total,
                rate: `${calcPercent(placed, total, 1)}%`,
              };
            }),
          }}
        >
          <BarDistributionChart
            orientation="horizontal"
            data={branchChartData}
            showPercentage={false}
            ariaLabel="Placed students by branch"
            emptyMessage="No branch placement data available."
          />
        </ChartContainer>

        <ChartContainer
          title="Application Funnel"
          subtitle="Cross-platform application progression"
          loading={loading}
          empty={!funnelHasData}
          emptyMessage="No application funnel data available."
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
          <div className="space-y-3">
            <PipelineFunnel stages={funnelStages} />
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#292938] bg-[#0B0B10] px-4 py-2.5 text-xs text-[#C5C7D0]">
              <span>
                Rejected:{' '}
                <strong className="font-mono tabular-nums text-rose-400">
                  {statusCounts.rejected}
                </strong>
              </span>
              <span>
                Withdrawn:{' '}
                <strong className="font-mono tabular-nums text-[#8E92A4]">
                  {statusCounts.withdrawn}
                </strong>
              </span>
            </div>
          </div>
        </ChartContainer>
      </div>

      {/* Top Skills */}
      <ChartContainer
        title="Top In-Demand Skills"
        subtitle="Most frequent skills across filtered student profiles"
        loading={loading}
        empty={topSkills.length === 0}
        emptyMessage="No skill demand data available for the selected filters."
        tableData={{
          columns: [
            { key: 'skill', label: 'Skill' },
            { key: 'count', label: 'Student Profiles', numeric: true },
          ],
          rows: topSkills.map((s) => ({
            skill: s.skill || s._id || 'Unknown',
            count: Number(s.count) || 0,
          })),
        }}
      >
        <BarDistributionChart
          orientation="horizontal"
          data={skillChartData}
          ariaLabel="Top in-demand skills"
          emptyMessage="No skill demand data available."
        />
      </ChartContainer>

      {/* Honest unavailable state for unbacked analytics */}
      <ChartContainer
        title="Placed Salary Distribution & Monthly Placement Time-Series"
        subtitle="CTC package bands and month-over-month placement velocity"
        unavailable
        unavailableMessage="Placed-salary distributions and monthly time-series data are not provided by GET /api/v1/admin/analytics/placements."
      />
    </div>
  );
}
