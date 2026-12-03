import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Info,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { jobApi } from '../api/job';
import { aiApi } from '../api/ai';
import { studentApi } from '../api/student';
import { applicationApi } from '../api/application';
import { AI_DEGRADED_CODES } from '../utils/constants';
import { formatDate, formatScore, formatValue } from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import FilterToolbar from '../components/FilterToolbar';
import SlideOverDrawer from '../components/SlideOverDrawer';
import Modal from '../components/Modal';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSkeleton from '../components/LoadingSkeleton';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/Toast';
import { ChartContainer, RadarSkillChart } from '../components/charts';

const BRANCH_OPTIONS = [
  { value: '', label: 'All Branches' },
  { value: 'CSE', label: 'CSE' },
  { value: 'IT', label: 'IT' },
  { value: 'ECE', label: 'ECE' },
  { value: 'EEE', label: 'EEE' },
  { value: 'MECH', label: 'MECH' },
  { value: 'CIVIL', label: 'CIVIL' },
];

const JOB_TYPE_OPTIONS = [
  { value: '', label: 'All Job Types' },
  { value: 'full_time', label: 'Full-time' },
  { value: 'internship', label: 'Internship' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
];

const WORK_MODE_OPTIONS = [
  { value: '', label: 'Work Mode: All (Current page)' },
  { value: 'remote', label: 'Remote (Current page)' },
  { value: 'hybrid', label: 'Hybrid (Current page)' },
  { value: 'onsite', label: 'Onsite (Current page)' },
];

function buildSkillRadarData(job, studentSkills = [], gapData = null, matchData = null) {
  const reqSkills = job?.eligibility?.requiredSkills || job?.requiredSkills || [];
  const prefSkills = job?.preferredSkills || [];
  const matchedSet = new Set(
    [
      ...(gapData?.matchedSkills || []),
      ...(matchData?.ranking?.matchedSkills || []),
      ...studentSkills,
    ].map((s) => String(s).toLowerCase())
  );

  const combined = [];
  const seen = new Set();

  reqSkills.forEach((s) => {
    const key = String(s).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push({
        skill: s,
        required: 100,
        candidate: matchedSet.has(key) ? 90 : 15,
      });
    }
  });

  prefSkills.forEach((s) => {
    const key = String(s).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push({
        skill: s,
        required: 70,
        candidate: matchedSet.has(key) ? 85 : 15,
      });
    }
  });

  if (combined.length < 3 && gapData) {
    (gapData.missingRequiredSkills || []).forEach((s) => {
      const key = String(s).toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push({ skill: s, required: 100, candidate: 10 });
      }
    });
    (gapData.matchedSkills || []).forEach((s) => {
      const key = String(s).toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push({ skill: s, required: 90, candidate: 90 });
      }
    });
  }

  return combined.slice(0, 8);
}

export default function StudentJobsPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [resumes, setResumes] = useState([]);
  const [resumesTotal, setResumesTotal] = useState(null);
  const [studentSkills, setStudentSkills] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [branch, setBranch] = useState('');
  const [jobType, setJobType] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(
    searchParams.get('eligibleOnly') === 'true'
  );
  const [workMode, setWorkMode] = useState('');
  const [page, setPage] = useState(1);

  const [error, setError] = useState(null);
  const [appliedIds, setAppliedIds] = useState(new Set());

  const [drawer, setDrawer] = useState({
    open: false,
    mode: 'details',
    job: null,
    selectedResumeId: '',
    loadingDetails: false,
    detailsData: null,
    matchData: null,
    matchError: null,
    loadingGap: false,
    gapData: null,
    gapError: null,
  });

  const [applyModal, setApplyModal] = useState({
    open: false,
    job: null,
    resumeId: '',
    coverNote: '',
    submitting: false,
    error: null,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    async function loadPrerequisites() {
      const [resList, profRes] = await Promise.allSettled([
        studentApi.listResumes({ page: 1, limit: 20 }),
        studentApi.getProfile(),
      ]);

      if (!active) return;

      if (resList.status === 'fulfilled') {
        const list = resList.value.data || [];
        setResumes(list);
        setResumesTotal(resList.value.pagination?.total ?? list.length);
      } else {
        setResumesTotal(0);
      }

      if (profRes.status === 'fulfilled' && Array.isArray(profRes.value?.skills)) {
        setStudentSkills(profRes.value.skills);
      }
    }
    loadPrerequisites();
    return () => {
      active = false;
    };
  }, []);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await jobApi.listJobs({
        page,
        limit: 20,
        status: 'open',
        search: debouncedSearch || undefined,
        branch: branch || undefined,
        jobType: jobType || undefined,
        eligibleOnly: eligibleOnly ? 'true' : undefined,
      });
      setJobs(res.data || []);
      setPagination(
        res.pagination || { page, limit: 20, total: (res.data || []).length, totalPages: 1 }
      );
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, branch, jobType, eligibleOnly]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const primaryResumeId = useMemo(() => {
    const primary = resumes.find((r) => r.isPrimary) || resumes[0];
    return primary?._id || primary?.id || '';
  }, [resumes]);

  const hasZeroResumes = resumesTotal === 0;

  const visibleJobs = useMemo(() => {
    if (!workMode) return jobs;
    return jobs.filter(
      (j) => String(j.workMode || 'onsite').toLowerCase() === workMode
    );
  }, [jobs, workMode]);

  const fetchDetailsAndMatch = useCallback(
    async (job, resumeIdOverride) => {
      const jobId = job._id || job.id;
      const effectiveResumeId = resumeIdOverride ?? primaryResumeId;

      setDrawer((prev) => ({
        ...prev,
        loadingDetails: true,
        matchError: null,
      }));

      const [jobRes, matchRes] = await Promise.allSettled([
        jobApi.getJob(jobId),
        aiApi.matchJob(jobId, effectiveResumeId ? { resumeId: effectiveResumeId } : {}),
      ]);

      setDrawer((prev) => ({
        ...prev,
        loadingDetails: false,
        detailsData: jobRes.status === 'fulfilled' ? jobRes.value : job,
        matchData: matchRes.status === 'fulfilled' ? matchRes.value : null,
        matchError:
          matchRes.status === 'rejected'
            ? AI_DEGRADED_CODES.has(matchRes.reason?.code) ||
              matchRes.reason?.status === 503 ||
              matchRes.reason?.status === 429
              ? 'AI match score is temporarily unavailable. Deterministic eligibility gates remain active.'
              : matchRes.reason?.message || 'Unable to compute AI match.'
            : null,
      }));
    },
    [primaryResumeId]
  );

  const fetchSkillGap = useCallback(
    async (job, resumeIdOverride) => {
      const jobId = job._id || job.id;
      const effectiveResumeId = resumeIdOverride ?? primaryResumeId;

      setDrawer((prev) => ({
        ...prev,
        loadingGap: true,
        gapError: null,
      }));

      try {
        const res = await aiApi.analyzeSkillGap({
          jobId,
          ...(effectiveResumeId ? { resumeId: effectiveResumeId } : {}),
        });
        setDrawer((prev) => ({ ...prev, loadingGap: false, gapData: res }));
      } catch (err) {
        const msg =
          AI_DEGRADED_CODES.has(err.code) || err.status === 503 || err.status === 429
            ? 'AI skill-gap recommendations are temporarily unavailable. Review the job required skills in Details.'
            : err.message || 'Failed to analyze skill gap.';
        setDrawer((prev) => ({ ...prev, loadingGap: false, gapError: msg }));
      }
    },
    [primaryResumeId]
  );

  function openJobDrawer(job, mode) {
    if (hasZeroResumes) return;
    setDrawer({
      open: true,
      mode,
      job,
      selectedResumeId: primaryResumeId,
      loadingDetails: mode === 'details',
      detailsData: job,
      matchData: null,
      matchError: null,
      loadingGap: mode === 'skillGap',
      gapData: null,
      gapError: null,
    });

    if (mode === 'details') {
      fetchDetailsAndMatch(job, primaryResumeId);
    } else {
      fetchSkillGap(job, primaryResumeId);
    }
  }

  // Deep-link support from StudentDashboard (?jobId=...&openGap=true)
  useEffect(() => {
    const targetJobId = searchParams.get('jobId');
    if (!targetJobId || loading || hasZeroResumes || jobs.length === 0) return;
    const found = jobs.find((j) => (j._id || j.id) === targetJobId);
    if (found && !drawer.open) {
      const openGap = searchParams.get('openGap') === 'true';
      openJobDrawer(found, openGap ? 'skillGap' : 'details');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, loading, hasZeroResumes, jobs]);

  function openApplyModal(job) {
    if (hasZeroResumes) return;
    setApplyModal({
      open: true,
      job,
      resumeId: primaryResumeId,
      coverNote: '',
      submitting: false,
      error: null,
    });
  }

  async function handleConfirmApply(e) {
    e.preventDefault();
    const job = applyModal.job;
    if (!job) return;
    const jobId = job._id || job.id;

    setApplyModal((prev) => ({ ...prev, submitting: true, error: null }));
    try {
      await applicationApi.apply({
        jobId,
        resumeId: applyModal.resumeId || undefined,
        coverNote: applyModal.coverNote.trim() || undefined,
      });
      setAppliedIds((prev) => new Set(prev).add(jobId));
      toast.success('Application submitted', `Applied to ${job.title}`);
      setApplyModal({
        open: false,
        job: null,
        resumeId: primaryResumeId,
        coverNote: '',
        submitting: false,
        error: null,
      });
      await loadJobs();
    } catch (err) {
      if (err.status === 409) {
        setAppliedIds((prev) => new Set(prev).add(jobId));
      }
      setApplyModal((prev) => ({
        ...prev,
        submitting: false,
        error: err.message || 'Failed to submit application.',
      }));
    }
  }

  function handleClearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setBranch('');
    setJobType('');
    setEligibleOnly(false);
    setWorkMode('');
    setPage(1);
  }

  const hasActiveFilters = Boolean(
    searchInput || branch || jobType || eligibleOnly || workMode
  );

  const radarData = useMemo(
    () =>
      buildSkillRadarData(
        drawer.detailsData || drawer.job,
        studentSkills,
        drawer.gapData,
        drawer.matchData
      ),
    [drawer.detailsData, drawer.job, studentSkills, drawer.gapData, drawer.matchData]
  );

  const gateChecks =
    drawer.matchData?.eligibility?.gateChecks ||
    drawer.detailsData?.eligibility?.gateChecks ||
    drawer.job?.eligibility?.gateChecks ||
    null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Job Discovery"
        subtitle="Hard Eligibility is evaluated deterministically and shown separately from soft AI Match Score."
        badge={
          <span className="rounded-full border border-[#292938] bg-[#181821] px-3 py-0.5 font-mono text-xs text-[#C5C7D0]">
            Showing {visibleJobs.length} of {pagination.total} open jobs
          </span>
        }
      />

      {/* 0-Resume Blocking Gate */}
      {hasZeroResumes && (
        <div
          role="status"
          className="flex flex-col gap-4 rounded-xl border border-[#FF792F]/50 bg-[#181821] p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF792F]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#F4F4F8]">
                Resume Required for Matching &amp; Applications
              </h2>
              <p className="mt-1 text-xs text-[#C5C7D0]">
                Upload a PDF resume to unlock AI job matching, skill-gap analysis, and job applications.
              </p>
            </div>
          </div>
          <Link
            to="/student/resume"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors hover:bg-[#9388FF]"
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            Upload Resume
          </Link>
        </div>
      )}

      {/* FilterToolbar */}
      <div className="space-y-2">
        <FilterToolbar
          search={{
            value: searchInput,
            onChange: setSearchInput,
            placeholder: 'Search job title, company, or skill…',
            label: 'Search jobs',
          }}
          filters={[
            {
              key: 'branch',
              label: 'Filter by branch',
              value: branch,
              onChange: (val) => {
                setBranch(val);
                setPage(1);
              },
              options: BRANCH_OPTIONS,
            },
            {
              key: 'jobType',
              label: 'Filter by job type',
              value: jobType,
              onChange: (val) => {
                setJobType(val);
                setPage(1);
              },
              options: JOB_TYPE_OPTIONS,
            },
            {
              key: 'workMode',
              label: 'Work mode (current page filter)',
              value: workMode,
              onChange: setWorkMode,
              options: WORK_MODE_OPTIONS,
            },
          ]}
          toggles={[
            {
              key: 'eligibleOnly',
              label: 'Eligible Only',
              checked: eligibleOnly,
              onChange: (checked) => {
                setEligibleOnly(checked);
                setPage(1);
              },
            },
          ]}
          hasActiveFilters={hasActiveFilters}
          onClear={handleClearFilters}
        />

        {workMode && (
          <p className="flex items-center gap-1.5 px-1 text-xs text-[#8E92A4]">
            <Info className="h-3.5 w-3.5 text-[#8275FF]" aria-hidden="true" />
            <span>
              Work Mode (<span className="font-medium text-[#C5C7D0]">{workMode}</span>) is a{' '}
              <strong className="text-[#C5C7D0]">current page filter</strong> applied client-side to the loaded results.
            </span>
          </p>
        )}
      </div>

      {error && <ErrorBanner message={error.message} details={error.details} onRetry={loadJobs} />}

      {loading ? (
        <div className="space-y-4">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
        </div>
      ) : visibleJobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No matching jobs found"
          description={
            eligibleOnly
              ? 'No jobs match your current eligibility criteria or filters.'
              : 'Try clearing your search or adjusting filters.'
          }
          action={
            eligibleOnly
              ? { label: 'Show All Open Jobs', onClick: () => setEligibleOnly(false) }
              : hasActiveFilters
                ? { label: 'Clear Filters', onClick: handleClearFilters }
                : undefined
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {visibleJobs.map((job) => {
              const jobId = job._id || job.id;
              const isEligible = job.eligibility?.isEligible ?? job.isEligible;
              const ineligibilityReasons = job.eligibility?.ineligibilityReasons || [];
              const matchScore = job.ranking?.overallScore ?? job.matchScore;
              const scoringStatus = job.ranking?.scoringStatus;
              const reqSkills = job.eligibility?.requiredSkills || job.requiredSkills || [];
              const alreadyApplied = Boolean(job.hasApplied || appliedIds.has(jobId));

              return (
                <article
                  key={jobId}
                  className="rounded-xl border border-[#292938] bg-[#181821] p-5 transition-colors hover:border-[#3A3A4E]"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[#F4F4F8]">
                          {job.title}
                        </h3>
                        <StatusBadge status={job.status || 'open'} />
                      </div>
                      <p className="text-sm text-[#C5C7D0]">
                        {formatValue(job.companyName, 'Campus Partner')} ·{' '}
                        {formatValue(job.location)} · {formatValue(job.workMode, 'onsite')} ·{' '}
                        <span className="font-mono text-xs text-[#8E92A4]">
                          {formatValue(job.jobType, 'full_time')}
                        </span>
                      </p>
                      <p className="text-xs text-[#8E92A4]">
                        Deadline:{' '}
                        <span className="font-mono text-[#C5C7D0]">
                          {formatDate(job.deadline)}
                        </span>{' '}
                        · Package:{' '}
                        <span className="font-mono text-[#C5C7D0]">
                          {job.packageLpa ? `${job.packageLpa} LPA` : 'Not specified'}
                        </span>
                      </p>
                    </div>

                    {/* Separated Deterministic Eligibility vs Soft AI Match Score */}
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
                      {typeof isEligible === 'boolean' && (
                        <StatusBadge
                          status={isEligible ? 'eligible' : 'ineligible'}
                          icon={
                            isEligible ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" />
                            )
                          }
                          size="md"
                        />
                      )}

                      <div className="rounded-lg border border-[#292938] bg-[#0B0B10] px-3 py-1.5 text-xs">
                        {isEligible === false || scoringStatus === 'skipped_ineligible' ? (
                          <span className="text-[#8E92A4]">AI Score: Skipped (Ineligible)</span>
                        ) : matchScore !== undefined && matchScore !== null ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[#8E92A4]">AI Match:</span>
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#292938]">
                              <div
                                className="h-full rounded-full bg-[#8275FF]"
                                style={{
                                  width: `${Math.min(100, Math.max(0, Number(matchScore) || 0))}%`,
                                }}
                              />
                            </div>
                            <span className="font-mono font-semibold tabular-nums text-[#F4F4F8]">
                              {formatScore(matchScore)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[#8E92A4]">
                            AI Score: {scoringStatus === 'ai_unavailable' ? 'Unavailable' : 'On Demand'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isEligible === false && ineligibilityReasons.length > 0 && (
                    <div className="mt-3 rounded-lg border border-rose-800/70 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
                      {ineligibilityReasons.join(' · ')}
                    </div>
                  )}

                  {reqSkills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {reqSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-[#292938] bg-[#0B0B10] px-2 py-0.5 text-xs text-[#C5C7D0]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#292938] pt-3">
                    <button
                      type="button"
                      disabled={hasZeroResumes}
                      title={hasZeroResumes ? 'Upload a resume first' : undefined}
                      onClick={() => openJobDrawer(job, 'details')}
                      className="inline-flex h-9 items-center rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] transition-colors hover:border-[#8275FF] hover:text-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Details &amp; Match
                    </button>
                    <button
                      type="button"
                      disabled={hasZeroResumes}
                      title={hasZeroResumes ? 'Upload a resume first' : undefined}
                      onClick={() => openJobDrawer(job, 'skillGap')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] transition-colors hover:border-[#8275FF] hover:text-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#8275FF]" aria-hidden="true" />
                      Skill Gap
                    </button>
                    <button
                      type="button"
                      disabled={hasZeroResumes || isEligible === false || alreadyApplied}
                      title={hasZeroResumes ? 'Upload a resume first' : undefined}
                      onClick={() => openApplyModal(job)}
                      className="inline-flex h-9 items-center rounded-md bg-[#8275FF] px-4 text-xs font-semibold text-[#0B0B10] transition-colors hover:bg-[#9388FF] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {alreadyApplied
                        ? 'Applied'
                        : isEligible === false
                          ? 'Ineligible'
                          : 'Apply Now'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-[#292938] bg-[#181821] px-4 py-3 text-xs text-[#8E92A4]">
              <span className="font-mono">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-9 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] hover:bg-[#292938] disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] hover:bg-[#292938] disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Details & Match + Skill-Gap SlideOverDrawer */}
      <SlideOverDrawer
        open={drawer.open}
        title={drawer.job?.title || 'Job Intelligence'}
        subtitle={
          drawer.job
            ? `${formatValue(drawer.job.companyName, 'Campus Partner')} · ${formatValue(
                drawer.job.location
              )}`
            : undefined
        }
        onClose={() => setDrawer((prev) => ({ ...prev, open: false }))}
        footer={
          drawer.job && (
            <button
              type="button"
              disabled={
                hasZeroResumes ||
                (drawer.matchData?.eligibility?.isEligible ??
                  drawer.job?.eligibility?.isEligible) === false ||
                Boolean(
                  drawer.job?.hasApplied ||
                    appliedIds.has(drawer.job?._id || drawer.job?.id)
                )
              }
              onClick={() => {
                const target = drawer.job;
                setDrawer((prev) => ({ ...prev, open: false }));
                openApplyModal(target);
              }}
              className="inline-flex h-10 items-center rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] hover:bg-[#9388FF] disabled:opacity-50"
            >
              Apply to Role
            </button>
          )
        }
      >
        <div className="space-y-5">
          {/* Mode Switcher + Resume Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292938] pb-3">
            <div className="inline-flex rounded-lg border border-[#292938] bg-[#0B0B10] p-1">
              <button
                type="button"
                onClick={() => {
                  setDrawer((prev) => ({ ...prev, mode: 'details' }));
                  if (!drawer.matchData && !drawer.loadingDetails && drawer.job) {
                    fetchDetailsAndMatch(drawer.job, drawer.selectedResumeId);
                  }
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  drawer.mode === 'details'
                    ? 'bg-[#8275FF] text-[#0B0B10]'
                    : 'text-[#C5C7D0] hover:text-[#F4F4F8]'
                }`}
              >
                Details &amp; Match
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawer((prev) => ({ ...prev, mode: 'skillGap' }));
                  if (!drawer.gapData && !drawer.loadingGap && drawer.job) {
                    fetchSkillGap(drawer.job, drawer.selectedResumeId);
                  }
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  drawer.mode === 'skillGap'
                    ? 'bg-[#8275FF] text-[#0B0B10]'
                    : 'text-[#C5C7D0] hover:text-[#F4F4F8]'
                }`}
              >
                Skill-Gap Analysis
              </button>
            </div>

            {resumes.length > 1 && (
              <select
                aria-label="Select resume for analysis"
                value={drawer.selectedResumeId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setDrawer((prev) => ({ ...prev, selectedResumeId: nextId }));
                  if (drawer.job) {
                    if (drawer.mode === 'details') {
                      fetchDetailsAndMatch(drawer.job, nextId);
                    } else {
                      fetchSkillGap(drawer.job, nextId);
                    }
                  }
                }}
                className="h-9 rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 text-xs text-[#C5C7D0]"
              >
                {resumes.map((r) => {
                  const rid = r._id || r.id;
                  return (
                    <option key={rid} value={rid}>
                      {r.originalName || r.filename || 'Resume.pdf'}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {/* RadarSkillChart (Student vs Job Required/Preferred Skills) */}
          <ChartContainer
            title="Skill Alignment Radar"
            subtitle="Student verified skills vs. job required & preferred skills"
            loading={drawer.loadingDetails || drawer.loadingGap}
          >
            <RadarSkillChart
              data={radarData}
              candidateLabel="Your Skills"
              requiredLabel="Job Requirement"
              emptyMessage="No required or preferred skills specified for radar comparison."
            />
          </ChartContainer>

          {drawer.mode === 'details' ? (
            drawer.loadingDetails ? (
              <LoadingSkeleton variant="line" rows={6} />
            ) : (
              <div className="space-y-5">
                {drawer.matchError && (
                  <ErrorBanner variant="warning" message={drawer.matchError} />
                )}

                {/* Deterministic Gate Checks */}
                {gateChecks && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8E92A4]">
                      Layer 1 Deterministic Gate Checks
                    </h3>
                    <div className="divide-y divide-[#292938] rounded-lg border border-[#292938] bg-[#0B0B10]">
                      {Object.entries(gateChecks).map(([gate, info]) => (
                        <div
                          key={gate}
                          className="flex items-center justify-between px-3 py-2 text-xs"
                        >
                          <span className="capitalize text-[#C5C7D0]">{gate}</span>
                          <StatusBadge
                            status={info?.passed ? 'eligible' : 'ineligible'}
                            label={info?.passed ? 'Passed' : 'Failed'}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Ranking Breakdown */}
                {drawer.matchData?.ranking && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8E92A4]">
                        Layer 2 AI Ranking Breakdown
                      </h3>
                      <span className="font-mono text-sm font-semibold text-[#8275FF]">
                        {formatScore(drawer.matchData.ranking.overallScore)}
                      </span>
                    </div>
                    {drawer.matchData.ranking.explanation && (
                      <p className="rounded-lg border border-[#292938] bg-[#0B0B10] p-3 text-xs text-[#C5C7D0]">
                        {drawer.matchData.ranking.explanation}
                      </p>
                    )}
                  </div>
                )}

                {/* Job Description */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8E92A4]">
                    Role Description
                  </h3>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[#C5C7D0]">
                    {formatValue(drawer.detailsData?.description)}
                  </p>
                </div>
              </div>
            )
          ) : drawer.loadingGap ? (
            <LoadingSkeleton variant="line" rows={6} />
          ) : drawer.gapError ? (
            <ErrorBanner
              variant="warning"
              message={drawer.gapError}
              onRetry={() => drawer.job && fetchSkillGap(drawer.job, drawer.selectedResumeId)}
            />
          ) : drawer.gapData ? (
            <div className="space-y-5">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Matched Skills ({drawer.gapData.matchedSkills?.length || 0})
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {drawer.gapData.matchedSkills?.length ? (
                    drawer.gapData.matchedSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md border border-emerald-800/70 bg-emerald-950/60 px-2.5 py-1 text-xs font-medium text-emerald-400"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#8E92A4]">None detected</span>
                  )}
                </div>
              </div>

              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-400">
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Missing Required Skills ({drawer.gapData.missingRequiredSkills?.length || 0})
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {drawer.gapData.missingRequiredSkills?.length ? (
                    drawer.gapData.missingRequiredSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md border border-rose-800/70 bg-rose-950/60 px-2.5 py-1 text-xs font-medium text-rose-400"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#8E92A4]">All required skills matched</span>
                  )}
                </div>
              </div>

              {drawer.gapData.missingPreferredSkills?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FF792F]">
                    Missing Preferred Skills
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {drawer.gapData.missingPreferredSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md border border-[#FF792F]/40 bg-[#FF792F]/15 px-2.5 py-1 text-xs font-medium text-[#FF792F]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {drawer.gapData.recommendations?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8E92A4]">
                    Actionable Recommendations
                  </h3>
                  <ul className="mt-2 space-y-2.5">
                    {drawer.gapData.recommendations.map((rec, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-[#292938] bg-[#0B0B10] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#F4F4F8]">{rec.skill}</span>
                          <StatusBadge
                            variant={rec.priority === 'high' ? 'warning' : 'neutral'}
                            label={rec.priority}
                          />
                        </div>
                        <p className="mt-1 text-[#C5C7D0]">{rec.reason}</p>
                        <p className="mt-1.5 font-medium text-[#8275FF]">
                          Next step: {rec.actionableStep}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </SlideOverDrawer>

      {/* Apply Modal (role="dialog") */}
      <Modal
        open={applyModal.open}
        title={applyModal.job ? `Apply to ${applyModal.job.title}` : 'Apply to Role'}
        subtitle={
          applyModal.job
            ? `${formatValue(applyModal.job.companyName, 'Campus Partner')} · ${formatValue(
                applyModal.job.location
              )}`
            : undefined
        }
        onClose={() =>
          !applyModal.submitting &&
          setApplyModal({
            open: false,
            job: null,
            resumeId: primaryResumeId,
            coverNote: '',
            submitting: false,
            error: null,
          })
        }
        preventClose={applyModal.submitting}
        footer={
          <>
            <button
              type="button"
              disabled={applyModal.submitting}
              onClick={() =>
                setApplyModal({
                  open: false,
                  job: null,
                  resumeId: primaryResumeId,
                  coverNote: '',
                  submitting: false,
                  error: null,
                })
              }
              className="inline-flex h-10 items-center rounded-md border border-[#292938] bg-[#0B0B10] px-4 text-sm font-medium text-[#C5C7D0] hover:bg-[#292938]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="jobs-apply-form"
              disabled={applyModal.submitting}
              className="inline-flex h-10 items-center rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] hover:bg-[#9388FF] disabled:opacity-50"
            >
              {applyModal.submitting ? 'Submitting…' : 'Submit Application'}
            </button>
          </>
        }
      >
        <form id="jobs-apply-form" onSubmit={handleConfirmApply} className="space-y-4">
          {applyModal.error && <ErrorBanner message={applyModal.error} />}

          {resumes.length > 0 && (
            <div className="space-y-1.5">
              <label htmlFor="apply-resume-select" className="block text-sm font-medium text-[#C5C7D0]">
                Resume to Attach
              </label>
              <select
                id="apply-resume-select"
                value={applyModal.resumeId}
                onChange={(e) => setApplyModal((prev) => ({ ...prev, resumeId: e.target.value }))}
                className="h-10 w-full rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-sm text-[#C5C7D0]"
              >
                {resumes.map((r) => {
                  const rid = r._id || r.id;
                  return (
                    <option key={rid} value={rid}>
                      {r.originalName || r.filename || 'Resume.pdf'}
                      {r.isPrimary ? ' (Primary)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="jobs-cover-note" className="block text-sm font-medium text-[#C5C7D0]">
              Cover Note (optional)
            </label>
            <textarea
              id="jobs-cover-note"
              rows={4}
              value={applyModal.coverNote}
              onChange={(e) => setApplyModal((prev) => ({ ...prev, coverNote: e.target.value }))}
              placeholder="Highlight relevant experience or project work..."
              className="w-full rounded-md border border-[#292938] bg-[#0B0B10] p-3 text-sm text-[#C5C7D0] placeholder:text-[#8E92A4] focus-visible:border-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
