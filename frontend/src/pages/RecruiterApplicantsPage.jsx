import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  RefreshCw,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { applicationApi } from '../api/application';
import { jobApi } from '../api/job';
import { studentApi } from '../api/student';
import { aiApi } from '../api/ai';
import {
  AI_DEGRADED_CODES,
  APPLICATION_TRANSITIONS,
} from '../utils/constants';
import {
  extractEntityId,
  formatDate,
  formatScore,
  getApplicationJobTitle,
} from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import FilterToolbar from '../components/FilterToolbar';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import SlideOverDrawer from '../components/SlideOverDrawer';
import ConfirmationDialog from '../components/ConfirmationDialog';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/Toast';
import { ActivityTimeline } from '../components/charts';

function isAiUnavailableError(err) {
  if (!err) return false;
  return (
    err.status === 503 ||
    err.status === 429 ||
    err.status === 502 ||
    AI_DEGRADED_CODES.has(err.code)
  );
}

export default function RecruiterApplicantsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  // Server-side filters
  const [jobIdFilter, setJobIdFilter] = useState(
    () => searchParams.get('jobId') || ''
  );
  const [statusFilter, setStatusFilter] = useState(
    () => searchParams.get('status') || ''
  );

  // Current-page client-side filters
  const [eligibilityFilter, setEligibilityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // Rejection confirmation dialog state
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [rejectError, setRejectError] = useState(null);

  // CandidateDetailDrawer state
  const [selectedApp, setSelectedApp] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [studentProfile, setStudentProfile] = useState(null);
  const [progressData, setProgressData] = useState(null);
  const [matchResult, setMatchResult] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [aiDegraded, setAiDegraded] = useState(false);
  const [drawerError, setDrawerError] = useState(null);
  const [transitionNote, setTransitionNote] = useState('');

  const loadJobs = useCallback(async () => {
    try {
      const res = await jobApi.listJobs({ page: 1, limit: 100, mine: 'true' });
      setJobs(res.data || []);
    } catch {
      // Non-blocking: job filter falls back to All My Jobs
    }
  }, []);

  const loadApplicants = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await applicationApi.listApplications({
          page,
          limit: 20,
          jobId: jobIdFilter || undefined,
          status: statusFilter || undefined,
        });
        setApplications(res.data || []);
        setPagination(res.pagination);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [jobIdFilter, statusFilter]
  );

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    loadApplicants(1);
  }, [loadApplicants]);

  const openCandidateDrawer = useCallback(async (app) => {
    setSelectedApp(app);
    setDrawerLoading(true);
    setDrawerError(null);
    setStudentProfile(null);
    setProgressData(null);
    setMatchResult(null);
    setAiDegraded(false);
    setTransitionNote('');

    const appId = extractEntityId(app);
    const studentId = extractEntityId(app.studentId) || extractEntityId(app.student);
    const jobId = extractEntityId(app.jobId) || extractEntityId(app.job);

    try {
      const [studentRes, progressRes] = await Promise.allSettled([
        studentId ? studentApi.getStudentById(studentId) : Promise.resolve(null),
        applicationApi.getProgress(appId),
      ]);

      if (studentRes.status === 'fulfilled') {
        setStudentProfile(studentRes.value);
      }
      if (progressRes.status === 'fulfilled') {
        setProgressData(progressRes.value);
      }
    } catch (err) {
      setDrawerError(err);
    } finally {
      setDrawerLoading(false);
    }

    if (jobId && studentId) {
      setMatchLoading(true);
      try {
        const match = await aiApi.matchJob(jobId, { studentId });
        setMatchResult(match);
      } catch (err) {
        if (isAiUnavailableError(err)) {
          setAiDegraded(true);
        } else {
          setDrawerError(err);
        }
      } finally {
        setMatchLoading(false);
      }
    }
  }, []);

  // Support deep-link ?applicationId=... from Dashboard
  useEffect(() => {
    const targetAppId = searchParams.get('applicationId');
    if (!targetAppId) return;

    const match = applications.find((a) => (a._id || a.id) === targetAppId);
    if (match) {
      openCandidateDrawer(match);
      const next = new URLSearchParams(searchParams);
      next.delete('applicationId');
      setSearchParams(next, { replace: true });
    } else if (!loading) {
      applicationApi
        .getApplication(targetAppId)
        .then((app) => {
          if (app) openCandidateDrawer(app);
        })
        .catch(() => {});
      const next = new URLSearchParams(searchParams);
      next.delete('applicationId');
      setSearchParams(next, { replace: true });
    }
  }, [applications, loading, searchParams, setSearchParams, openCandidateDrawer]);

  async function refreshAiMatch() {
    if (!selectedApp) return;
    const studentId =
      extractEntityId(selectedApp.studentId) ||
      extractEntityId(selectedApp.student);
    const jobId =
      extractEntityId(selectedApp.jobId) || extractEntityId(selectedApp.job);
    if (!jobId || !studentId) return;

    setMatchLoading(true);
    setAiDegraded(false);
    setDrawerError(null);
    try {
      const match = await aiApi.matchJob(jobId, { studentId });
      setMatchResult(match);
      toast.success('AI match refreshed', 'Candidate ranking has been updated.');
    } catch (err) {
      if (isAiUnavailableError(err)) {
        setAiDegraded(true);
        toast.warning(
          'AI service unavailable',
          'Deterministic eligibility and stage transitions remain operational.'
        );
      } else {
        setDrawerError(err);
      }
    } finally {
      setMatchLoading(false);
    }
  }

  async function executeTransition(
    applicationId,
    nextStatus,
    noteText = '',
    { throwOnError = false } = {}
  ) {
    setError(null);
    setUpdatingId(applicationId);
    try {
      const updated = await applicationApi.updateStatus(applicationId, {
        status: nextStatus,
        note: noteText.trim() || undefined,
      });
      toast.success(
        'Stage updated',
        `Candidate moved to ${nextStatus}.`
      );
      await loadApplicants(pagination.page);

      if (selectedApp && (selectedApp._id || selectedApp.id) === applicationId) {
        setSelectedApp((prev) =>
          prev ? { ...prev, status: updated?.status || nextStatus } : prev
        );
        try {
          const prog = await applicationApi.getProgress(applicationId);
          setProgressData(prog);
        } catch {
          // ignore
        }
        setTransitionNote('');
      }
    } catch (err) {
      if (err.status === 409) {
        await loadApplicants(pagination.page);
      }
      setError(err);
      toast.error('Transition failed', err.message || 'Could not update status.');
      if (throwOnError) throw err;
    } finally {
      setUpdatingId(null);
    }
  }

  function requestTransition(app, nextStatus, noteText = '') {
    if (nextStatus === 'rejected') {
      setRejectError(null);
      setRejectNote(noteText);
      setRejectTarget(app);
      return;
    }
    executeTransition(app._id || app.id, nextStatus, noteText);
  }

  async function handleConfirmReject() {
    if (!rejectTarget) return;
    const id = rejectTarget._id || rejectTarget.id;
    setRejecting(true);
    setRejectError(null);
    try {
      await executeTransition(id, 'rejected', rejectNote, { throwOnError: true });
      setRejectTarget(null);
      setRejectNote('');
    } catch (err) {
      setRejectError(err.message || 'Failed to reject candidate.');
    } finally {
      setRejecting(false);
    }
  }

  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      const isElig = app.eligibilitySnapshot?.isEligible ?? app.isEligible;
      if (eligibilityFilter === 'eligible' && isElig !== true) return false;
      if (eligibilityFilter === 'ineligible' && isElig !== false) return false;

      if (query) {
        const name = (
          app.studentId?.fullName ||
          app.student?.fullName ||
          app.studentName ||
          ''
        ).toLowerCase();
        const branch = (app.studentId?.branch || app.student?.branch || '').toLowerCase();
        const degree = (app.studentId?.degree || app.student?.degree || '').toLowerCase();
        if (
          !name.includes(query) &&
          !branch.includes(query) &&
          !degree.includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [applications, eligibilityFilter, searchQuery]);

  const hasActiveFilters = Boolean(
    jobIdFilter || statusFilter || eligibilityFilter !== 'all' || searchQuery
  );

  const columns = [
    {
      key: 'candidate',
      header: 'Candidate',
      render: (row) => (
        <button
          type="button"
          onClick={() => openCandidateDrawer(row)}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] rounded"
        >
          <span className="block font-medium text-[#F4F4F8] hover:text-[#8275FF] transition-colors">
            {row.studentId?.fullName || row.student?.fullName || row.studentName || 'Candidate'}
          </span>
          <span className="mt-0.5 block text-xs text-cb-muted">
            {row.studentId?.degree || row.student?.degree || 'Degree N/A'} ·{' '}
            {row.studentId?.branch || row.student?.branch || 'Branch N/A'}
          </span>
        </button>
      ),
    },
    {
      key: 'job',
      header: 'Applied Role',
      render: (row) => (
        <span className="text-sm text-[#C5C7D0]">
          {getApplicationJobTitle(row)}
        </span>
      ),
    },
    {
      key: 'eligibility',
      header: 'Hard Eligibility',
      render: (row) => {
        const isEligible =
          row.eligibilitySnapshot?.isEligible ?? row.isEligible;
        return typeof isEligible === 'boolean' ? (
          <StatusBadge
            status={isEligible ? 'eligible' : 'ineligible'}
            icon={
              isEligible ? (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <XCircle className="h-3 w-3" aria-hidden="true" />
              )
            }
          />
        ) : (
          <span className="text-xs text-cb-muted">—</span>
        );
      },
    },
    {
      key: 'matchScore',
      header: 'AI Match',
      render: (row) => {
        const score =
          row.matchScoreSnapshot ??
          row.matchScore ??
          row.rankingSnapshot?.overallScore;
        const numeric =
          score !== null && score !== undefined && !Number.isNaN(Number(score))
            ? Math.max(0, Math.min(100, Math.round(Number(score))))
            : null;

        return (
          <div className="flex min-w-[90px] items-center gap-2">
            <span className="font-mono text-xs font-semibold tabular-nums text-[#F4F4F8]">
              {formatScore(score)}
            </span>
            {numeric !== null && (
              <div
                aria-hidden="true"
                className="h-1.5 w-12 overflow-hidden rounded-full bg-[#292938]"
              >
                <div
                  className="h-full rounded-full bg-[#8275FF]"
                  style={{ width: `${numeric}%` }}
                />
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Stage',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      header: 'Applied',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-cb-muted">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => {
        const id = row._id || row.id;
        const allowed = (APPLICATION_TRANSITIONS[row.status] || []).filter(
          (s) => s !== 'withdrawn'
        );
        const candidateName =
          row.studentId?.fullName ||
          row.student?.fullName ||
          row.studentName ||
          'candidate';

        return (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openCandidateDrawer(row)}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 text-xs font-medium text-[#C5C7D0] transition-colors hover:bg-[#292938] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Inspect
            </button>

            {allowed.length === 0 ? (
              <span className="text-xs text-cb-muted">Finalized</span>
            ) : (
              <select
                aria-label={`Transition stage for ${candidateName}`}
                disabled={updatingId === id}
                value=""
                onChange={(e) => {
                  const nextStatus = e.target.value;
                  if (nextStatus) {
                    requestTransition(row, nextStatus);
                  }
                }}
                className="h-8 rounded-md border border-[#292938] bg-[#0B0B10] px-2 text-xs text-[#C5C7D0] transition-colors focus-visible:border-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] disabled:opacity-50"
              >
                <option value="">Move to stage…</option>
                {allowed.map((next) => (
                  <option key={next} value={next}>
                    {next.charAt(0).toUpperCase() + next.slice(1)}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      },
    },
  ];

  const drawerEligibility =
    matchResult?.eligibility || selectedApp?.eligibilitySnapshot || null;
  const drawerRanking =
    matchResult?.ranking || selectedApp?.rankingSnapshot || null;
  const drawerAllowedTransitions = selectedApp
    ? (APPLICATION_TRANSITIONS[selectedApp.status] || []).filter(
        (s) => s !== 'withdrawn'
      )
    : [];
  const timelineEvents =
    progressData?.statusHistory || selectedApp?.statusHistory || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applicant Review"
        subtitle="Filter by job or stage, verify hard eligibility separately from AI match, and advance qualified candidates."
        badge={
          <span className="rounded-full border border-[#292938] bg-[#181821] px-2.5 py-0.5 font-mono text-xs tabular-nums text-[#C5C7D0]">
            {pagination.total} total
          </span>
        }
      />

      <FilterToolbar
        search={{
          value: searchQuery,
          onChange: setSearchQuery,
          placeholder: 'Search candidate or branch (current page)…',
          label: 'Search candidates on current page',
        }}
        filters={[
          {
            key: 'jobId',
            label: 'Filter by job posting (server)',
            value: jobIdFilter,
            onChange: setJobIdFilter,
            options: [
              { value: '', label: 'All My Jobs' },
              ...jobs.map((j) => ({
                value: j._id || j.id,
                label: j.title,
              })),
            ],
          },
          {
            key: 'status',
            label: 'Filter by application status (server)',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: '', label: 'All Statuses' },
              { value: 'applied', label: 'Applied' },
              { value: 'shortlisted', label: 'Shortlisted' },
              { value: 'interview', label: 'Interview' },
              { value: 'offered', label: 'Offered' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'withdrawn', label: 'Withdrawn' },
            ],
          },
          {
            key: 'eligibility',
            label: 'Filter by hard eligibility (current page)',
            value: eligibilityFilter,
            onChange: setEligibilityFilter,
            options: [
              { value: 'all', label: 'Eligibility: All (current page)' },
              { value: 'eligible', label: 'Eligible Only (current page)' },
              { value: 'ineligible', label: 'Ineligible Only (current page)' },
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onClear={() => {
          setJobIdFilter('');
          setStatusFilter('');
          setEligibilityFilter('all');
          setSearchQuery('');
        }}
      />

      {error && (
        <ErrorBanner
          message={error.message}
          onRetry={() => loadApplicants(pagination.page)}
        />
      )}

      <DataTable
        columns={columns}
        data={filteredData}
        isLoading={loading}
        emptyState={
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title={
              hasActiveFilters
                ? 'No applicants match your filters'
                : 'No applications received yet'
            }
            description={
              hasActiveFilters
                ? 'Try clearing your current filters or switching job postings.'
                : 'Open your job postings to start receiving student applications.'
            }
            action={
              hasActiveFilters
                ? {
                    label: 'Clear Filters',
                    onClick: () => {
                      setJobIdFilter('');
                      setStatusFilter('');
                      setEligibilityFilter('all');
                      setSearchQuery('');
                    },
                  }
                : { label: 'Go to Job Postings', to: '/recruiter/jobs' }
            }
          />
        }
        pagination={{
          ...pagination,
          onPageChange: (p) => loadApplicants(p),
        }}
      />

      <SlideOverDrawer
        open={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={
          selectedApp?.studentId?.fullName ||
          selectedApp?.student?.fullName ||
          selectedApp?.studentName ||
          'Candidate Details'
        }
        subtitle={selectedApp ? getApplicationJobTitle(selectedApp) : undefined}
      >
        {selectedApp && (
          <div className="space-y-6">
            {drawerError && (
              <ErrorBanner
                message={drawerError.message || 'Unable to load full candidate details.'}
              />
            )}

            {/* Academic Summary (Zero Protected Attributes) */}
            <section className="rounded-lg border border-[#292938] bg-[#0B0B10] p-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#292938] pb-2.5">
                <h3 className="text-xs font-semibold text-cb-muted">
                  Academic & profile summary
                </h3>
                <StatusBadge status={selectedApp.status} />
              </div>

              {drawerLoading ? (
                <div className="mt-3">
                  <LoadingSkeleton variant="line" rows={3} />
                </div>
              ) : (
                <div className="mt-3 space-y-3 text-xs">
                  <dl className="grid grid-cols-2 gap-3">
                    <div>
                      <dt className="text-cb-muted">Degree & Branch</dt>
                      <dd className="mt-0.5 font-medium text-[#F4F4F8]">
                        {studentProfile?.degree ||
                          selectedApp.student?.degree ||
                          'N/A'}{' '}
                        ·{' '}
                        {studentProfile?.branch ||
                          selectedApp.student?.branch ||
                          'N/A'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-cb-muted">Graduation Year</dt>
                      <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#F4F4F8]">
                        {studentProfile?.graduationYear ??
                          selectedApp.student?.graduationYear ??
                          '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-cb-muted">CGPA</dt>
                      <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#F4F4F8]">
                        {studentProfile?.cgpa ??
                          selectedApp.student?.cgpa ??
                          '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-cb-muted">Active Backlogs</dt>
                      <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#F4F4F8]">
                        {studentProfile?.activeBacklogs ??
                          selectedApp.student?.activeBacklogs ??
                          0}
                      </dd>
                    </div>
                  </dl>

                  {Array.isArray(studentProfile?.skills) &&
                    studentProfile.skills.length > 0 && (
                      <div>
                        <p className="text-cb-muted">Listed Skills</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {studentProfile.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md border border-[#292938] bg-[#181821] px-2 py-0.5 text-[11px] text-[#C5C7D0]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  {(studentProfile?.portfolioUrl || studentProfile?.linkedinUrl) && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {studentProfile.portfolioUrl && (
                        <a
                          href={studentProfile.portfolioUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#8275FF] hover:text-[#9388FF]"
                        >
                          Portfolio
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                      {studentProfile.linkedinUrl && (
                        <a
                          href={studentProfile.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#8275FF] hover:text-[#9388FF]"
                        >
                          LinkedIn
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Hard Eligibility Gate (Deterministic) */}
            <section className="rounded-lg border border-[#292938] bg-[#0B0B10] p-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#292938] pb-2.5">
                <h3 className="text-xs font-semibold text-cb-muted">
                  Hard eligibility gate (deterministic)
                </h3>
                {typeof drawerEligibility?.isEligible === 'boolean' && (
                  <StatusBadge
                    status={
                      drawerEligibility.isEligible ? 'eligible' : 'ineligible'
                    }
                  />
                )}
              </div>

              {drawerEligibility?.ineligibilityReasons?.length > 0 ? (
                <ul className="mt-3 space-y-1.5 text-xs text-rose-300">
                  {drawerEligibility.ineligibilityReasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <XCircle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400"
                        aria-hidden="true"
                      />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-emerald-300">
                  {drawerEligibility?.isEligible === true
                    ? 'Candidate meets all mandatory eligibility gates for this role.'
                    : 'Deterministic eligibility snapshot recorded.'}
                </p>
              )}
            </section>

            {/* AI Match & Ranking (Soft) */}
            <section className="rounded-lg border border-[#292938] bg-[#0B0B10] p-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#292938] pb-2.5">
                <div className="flex items-center gap-1.5">
                  <Sparkles
                    className="h-3.5 w-3.5 text-[#8275FF]"
                    aria-hidden="true"
                  />
                  <h3 className="text-xs font-semibold text-cb-muted">
                    AI match & ranking (soft score)
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={matchLoading}
                  onClick={refreshAiMatch}
                  className="inline-flex items-center gap-1 rounded-md border border-[#292938] bg-[#181821] px-2.5 py-1 text-xs font-medium text-[#C5C7D0] transition-colors hover:bg-[#292938] hover:text-[#F4F4F8] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${matchLoading ? 'motion-safe:animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Refresh AI Match
                </button>
              </div>

              {aiDegraded && (
                <div className="mt-3">
                  <ErrorBanner
                    variant="warning"
                    title="AI Match Temporarily Unavailable (503)"
                    message="AI match service is temporarily unavailable. Deterministic eligibility and stage transitions remain fully operational."
                  />
                </div>
              )}

              {matchLoading ? (
                <div className="mt-3">
                  <LoadingSkeleton variant="line" rows={3} />
                </div>
              ) : (
                <div className="mt-3 space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-md border border-[#292938] bg-[#181821] px-3 py-2">
                    <span className="text-[#C5C7D0]">Overall Match Score</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#F4F4F8]">
                        {formatScore(
                          drawerRanking?.overallScore ??
                            selectedApp.matchScoreSnapshot
                        )}
                      </span>
                      {drawerRanking?.scoringStatus && (
                        <StatusBadge status={drawerRanking.scoringStatus} />
                      )}
                    </div>
                  </div>

                  {drawerRanking?.matchedSkills?.length > 0 && (
                    <div>
                      <p className="text-cb-muted">Matched Skills</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {drawerRanking.matchedSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-emerald-800/70 bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {drawerRanking?.missingRequiredSkills?.length > 0 && (
                    <div>
                      <p className="text-cb-muted">Missing Required Skills</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {drawerRanking.missingRequiredSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-[#FF792F]/40 bg-[#FF792F]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#FF792F]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {drawerRanking?.explanation && (
                    <div className="rounded-md border border-[#292938] bg-[#181821] p-3">
                      <p className="text-[11px] font-medium text-cb-muted">
                        Explanation
                      </p>
                      <p className="mt-1 leading-relaxed text-[#C5C7D0]">
                        {drawerRanking.explanation}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Stage Transition Controls */}
            <section className="rounded-lg border border-[#292938] bg-[#0B0B10] p-4 space-y-3">
              <h3 className="text-xs font-semibold text-cb-muted">
                Stage transition
              </h3>

              {drawerAllowedTransitions.length === 0 ? (
                <p className="text-xs text-cb-muted">
                  This application is in a finalized stage ({selectedApp.status}).
                </p>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="drawer-transition-note"
                      className="block text-xs font-medium text-[#C5C7D0]"
                    >
                      Optional Note
                    </label>
                    <input
                      id="drawer-transition-note"
                      type="text"
                      value={transitionNote}
                      onChange={(e) => setTransitionNote(e.target.value)}
                      placeholder="Add interview or review note…"
                      className="mt-1.5 h-9 w-full rounded-md border border-[#292938] bg-[#181821] px-3 text-xs text-[#C5C7D0] placeholder:text-cb-muted focus-visible:border-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {drawerAllowedTransitions.map((next) => (
                      <button
                        key={next}
                        type="button"
                        disabled={
                          updatingId === (selectedApp._id || selectedApp.id)
                        }
                        onClick={() =>
                          requestTransition(selectedApp, next, transitionNote)
                        }
                        className={`inline-flex h-9 items-center rounded-md px-3.5 text-xs font-semibold capitalize transition-colors disabled:opacity-50 ${
                          next === 'rejected'
                            ? 'border border-rose-800/70 bg-rose-950/60 text-rose-300 hover:bg-rose-900/60'
                            : 'bg-[#8275FF] text-[#0B0B10] hover:bg-[#9388FF]'
                        }`}
                      >
                        Move to {next}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Activity Timeline */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold text-cb-muted">
                Application history
              </h3>
              <ActivityTimeline
                events={timelineEvents}
                emptyMessage="No stage transitions recorded yet."
              />
            </section>
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmationDialog
        open={Boolean(rejectTarget)}
        title="Reject Candidate Application"
        description={`Are you sure you want to reject ${
          rejectTarget?.studentId?.fullName ||
          rejectTarget?.student?.fullName ||
          rejectTarget?.studentName ||
          'this candidate'
        }? This stage transition is final.`}
        confirmLabel="Reject Candidate"
        variant="danger"
        isLoading={rejecting}
        error={rejectError}
        onConfirm={handleConfirmReject}
        onCancel={() => !rejecting && setRejectTarget(null)}
      />
    </div>
  );
}
