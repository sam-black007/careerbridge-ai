import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  FileText,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { studentApi } from '../api/student';
import { applicationApi } from '../api/application';
import { aiApi } from '../api/ai';
import { jobApi } from '../api/job';
import { AI_DEGRADED_CODES, APPLICATION_STATUSES } from '../utils/constants';
import {
  formatDate,
  formatScore,
  formatValue,
  getApplicationCompany,
  getApplicationJobTitle,
  getApplicationScore,
} from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSkeleton from '../components/LoadingSkeleton';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import {
  BarDistributionChart,
  ChartContainer,
  CircularProgressRing,
  PipelineFunnel,
} from '../components/charts';

export default function StudentDashboard() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aiWarning, setAiWarning] = useState(null);

  const [profile, setProfile] = useState(null);
  const [resumesTotal, setResumesTotal] = useState(0);
  const [analysesTotal, setAnalysesTotal] = useState(0);
  const [hasCompletedAnalysis, setHasCompletedAnalysis] = useState(false);

  const [matches, setMatches] = useState([]);
  const [eligibleTotal, setEligibleTotal] = useState(0);

  const [applications, setApplications] = useState([]);
  const [applicationsTotal, setApplicationsTotal] = useState(0);

  const [applyModal, setApplyModal] = useState({
    open: false,
    job: null,
    coverNote: '',
    submitting: false,
    error: null,
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAiWarning(null);
    try {
      const [profileRes, resumesRes, analysesRes, appsRes] = await Promise.allSettled([
        studentApi.getProfile(),
        studentApi.listResumes({ page: 1, limit: 1 }),
        aiApi.listResumeAnalyses({ page: 1, limit: 5 }),
        applicationApi.listApplications({ page: 1, limit: 100 }),
      ]);

      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value);
      } else if (profileRes.reason?.status === 404) {
        setProfile(null);
      }

      if (resumesRes.status === 'fulfilled') {
        setResumesTotal(resumesRes.value.pagination?.total ?? 0);
      }

      if (analysesRes.status === 'fulfilled') {
        const list = analysesRes.value.data || [];
        setAnalysesTotal(analysesRes.value.pagination?.total ?? 0);
        setHasCompletedAnalysis(
          list.some((item) => item.analysisStatus === 'completed') ||
            (analysesRes.value.pagination?.total ?? 0) > 0
        );
      }

      if (appsRes.status === 'fulfilled') {
        setApplications(appsRes.value.data || []);
        setApplicationsTotal(appsRes.value.pagination?.total ?? 0);
      }

      try {
        const recRes = await aiApi.getRecommendations({
          page: 1,
          limit: 5,
          eligibleOnly: true,
        });
        const recList = recRes.data || [];
        const recTotal = recRes.pagination?.total ?? recList.length;

        if (recTotal > 0 && recList.length > 0) {
          setMatches(recList);
          setEligibleTotal(recTotal);
        } else {
          try {
            const fallbackJobs = await jobApi.listJobs({
              page: 1,
              limit: 5,
              status: 'open',
              eligibleOnly: true,
            });
            const fallbackList = fallbackJobs.data || [];
            setMatches(recList.length > 0 ? recList : fallbackList);
            setEligibleTotal(fallbackJobs.pagination?.total ?? fallbackList.length);
          } catch {
            setMatches(recList);
            setEligibleTotal(recTotal);
          }
        }
      } catch (aiErr) {
        if (
          AI_DEGRADED_CODES.has(aiErr.code) ||
          aiErr.status === 503 ||
          aiErr.status === 429
        ) {
          setAiWarning(
            'AI recommendations are temporarily unavailable. You can still browse all open jobs and check deterministic eligibility.'
          );
          try {
            const fallbackJobs = await jobApi.listJobs({
              page: 1,
              limit: 5,
              status: 'open',
              eligibleOnly: 'true',
            });
            setMatches(fallbackJobs.data || []);
            setEligibleTotal(fallbackJobs.pagination?.total ?? 0);
          } catch {
            setMatches([]);
            setEligibleTotal(0);
          }
        } else {
          setError(aiErr);
        }
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function openApplyModal(job) {
    setApplyModal({
      open: true,
      job,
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
        coverNote: applyModal.coverNote.trim() || undefined,
      });
      toast.success('Application submitted', `Applied to ${job.title}`);
      setApplyModal({ open: false, job: null, coverNote: '', submitting: false, error: null });
      await loadDashboard();
    } catch (err) {
      setApplyModal((prev) => ({
        ...prev,
        submitting: false,
        error: err.message || 'Failed to submit application.',
      }));
    }
  }

  if (loading) return <LoadingSkeleton variant="page" />;

  const profileComplete = Boolean(
    profile?.degree &&
      profile?.branch &&
      profile?.graduationYear &&
      profile?.cgpa !== undefined &&
      profile?.cgpa !== null
  );
  const resumeUploaded = resumesTotal > 0;
  const aiExtracted = hasCompletedAnalysis && analysesTotal > 0;

  const readinessSteps = [
    {
      key: 'profile',
      label: 'Academic Profile Completed',
      done: profileComplete,
      to: '/student/profile',
      cta: 'Complete Profile',
    },
    {
      key: 'resume',
      label: 'Primary PDF Resume Uploaded',
      done: resumeUploaded,
      to: '/student/resume',
      cta: 'Upload Resume',
    },
    {
      key: 'ai',
      label: 'AI Resume Extraction Run',
      done: aiExtracted,
      to: '/student/resume',
      cta: 'Analyze Resume',
    },
  ];
  const completedCount = readinessSteps.filter((s) => s.done).length;
  const allReady = completedCount === readinessSteps.length;

  const spotlight = matches[0] || null;
  const secondaryMatches = matches.slice(1, 5);

  const primaryCta = !resumeUploaded
    ? { label: 'Upload Resume', to: '/student/resume' }
    : { label: 'Explore Jobs', to: '/student/jobs' };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Placement Dashboard"
        subtitle="Career intelligence, deterministic eligibility, and pipeline status."
        actions={
          <Link
            to={primaryCta.to}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            {primaryCta.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      {error && <ErrorBanner message={error.message} onRetry={loadDashboard} />}
      {aiWarning && (
        <ErrorBanner
          variant="warning"
          title="AI Service Degraded"
          message={aiWarning}
        />
      )}

      {/* Hero Readiness & Telemetry Strip (5 / 7 Asymmetric Split) */}
      <section className="grid grid-cols-1 overflow-hidden rounded-xl border border-[#262636] bg-[#14141D] lg:grid-cols-12">
        {/* Left: Placement Readiness (5 cols) */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#262636] p-5 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-4">
            <CircularProgressRing
              value={completedCount}
              max={3}
              size={84}
              strokeWidth={8}
              label=""
              sublabel={`${completedCount}/3`}
              accentColor={allReady ? '#34D399' : '#FF792F'}
              showPercent={false}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold text-[#F7F7FA]">
                  Placement Readiness
                </h2>
                {allReady ? (
                  <StatusBadge status="verified" label="Placement Ready" />
                ) : (
                  <span className="inline-flex items-center rounded-full border border-[#FF792F]/40 bg-[#FF792F]/15 px-2.5 py-0.5 text-xs font-medium text-[#FF792F]">
                    Action Needed
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#9FA3B8]">
                {allReady
                  ? 'All readiness gates passed. Your profile is active for eligibility & AI matching.'
                  : 'Complete the remaining steps below to unlock full eligibility and AI matching.'}
              </p>
            </div>
          </div>

          {!allReady && (
            <ul className="space-y-2 border-t border-[#262636] pt-3">
              {readinessSteps.map((step) => (
                <li key={step.key} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 text-[#D4D6E0]">
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <span
                        className="ml-1 mr-1 h-2 w-2 shrink-0 rounded-full bg-[#FF792F]"
                        aria-hidden="true"
                      />
                    )}
                    <span className={step.done ? 'text-[#9FA3B8] line-through' : 'text-[#F7F7FA]'}>
                      {step.label}
                    </span>
                  </span>
                  {!step.done && (
                    <Link
                      to={step.to}
                      className="shrink-0 rounded font-medium text-[#FF792F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                    >
                      {step.cta}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right: Career Telemetry Rail (7 cols) */}
        <div className="grid grid-cols-2 divide-y divide-[#262636] sm:grid-cols-4 sm:divide-x sm:divide-y-0 lg:col-span-7">
          <div className="flex flex-col justify-center p-5 max-sm:border-r max-sm:border-[#262636]">
            <p className="text-xs font-medium text-[#9FA3B8]">
              Academic CGPA
            </p>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F7F7FA]">
              {profile?.cgpa !== undefined && profile?.cgpa !== null
                ? Number(profile.cgpa).toFixed(2)
                : 'Not set'}
            </p>
            <p className="mt-1 text-xs text-[#9FA3B8]">
              {profile?.branch || 'Branch unset'}
            </p>
          </div>

          <Link
            to="/student/resume"
            className="flex flex-col justify-center p-5 transition-colors hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8275FF]"
          >
            <p className="text-xs font-medium text-[#9FA3B8]">
              Resumes Uploaded
            </p>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F7F7FA]">
              {resumesTotal}
            </p>
            <p className="mt-1 text-xs font-medium text-[#A89FFF]">Manage PDFs</p>
          </Link>

          <Link
            to="/student/jobs?eligibleOnly=true"
            className="flex flex-col justify-center p-5 transition-colors hover:bg-[#1B1B26] max-sm:border-r max-sm:border-[#262636] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8275FF]"
          >
            <p className="text-xs font-medium text-[#9FA3B8]">
              Eligible Jobs
            </p>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F7F7FA]">
              {eligibleTotal}
            </p>
            <p className="mt-1 text-xs font-medium text-emerald-400">Eligibility verified</p>
          </Link>

          <Link
            to="/student/applications"
            className="flex flex-col justify-center p-5 transition-colors hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8275FF]"
          >
            <p className="text-xs font-medium text-[#9FA3B8]">
              Total Applications
            </p>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F7F7FA]">
              {applicationsTotal}
            </p>
            <p className="mt-1 text-xs text-[#9FA3B8]">View pipeline</p>
          </Link>
        </div>
      </section>

      {/* Main Asymmetric Editorial Workspace (8 / 4 Split) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Top Eligible Matches (8 cols) */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#8275FF]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#F7F7FA]">
                Top Eligible Matches
              </h2>
            </div>
            <Link
              to="/student/jobs"
              className="text-xs font-medium text-[#A89FFF] hover:text-[#C2BCFF] hover:underline"
            >
              View all ({eligibleTotal})
            </Link>
          </div>

          {!spotlight ? (
            <EmptyState
              icon={<Briefcase className="h-5 w-5" />}
              title="No eligible matches yet"
              description="Update your academic profile or browse all open jobs to check deterministic eligibility."
              action={{ label: 'Browse All Open Jobs', to: '/student/jobs' }}
            />
          ) : (
            <div className="space-y-4">
              {/* Spotlight Match (#1) */}
              {(() => {
                const job =
                  spotlight.job ||
                  (spotlight.jobId && typeof spotlight.jobId === 'object' ? spotlight.jobId : null) ||
                  spotlight;
                const jobId = job._id || job.id;
                const isEligible = spotlight.eligibility?.isEligible ?? spotlight.isEligible ?? true;
                const score = getApplicationScore(spotlight);
                const matchedSkills =
                  spotlight.ranking?.matchedSkills || job.eligibility?.requiredSkills || [];

                return (
                  <article className="rounded-xl border border-[#262636] border-l-4 border-l-[#8275FF] bg-[#14141D] p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-[#A89FFF]">
                          Top Recommended Match
                        </span>
                        <h3 className="mt-1 font-display text-lg font-semibold text-[#F7F7FA]">
                          {job.title || getApplicationJobTitle(spotlight)}
                        </h3>
                        <p className="mt-0.5 text-sm text-[#D4D6E0]">
                          {formatValue(job.companyName, getApplicationCompany(spotlight))} ·{' '}
                          {formatValue(job.location)} · {formatValue(job.workMode, 'onsite')}
                          {job.packageLpa ? ` · ${job.packageLpa} LPA` : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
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
                      </div>
                    </div>

                    {/* Separate Soft AI Match Bar */}
                    <div className="mt-4 rounded-lg border border-[#262636] bg-[#0B0B10] p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#9FA3B8]">
                          Soft AI Match Score
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#F7F7FA]">
                          {score !== null && score !== undefined
                            ? formatScore(score)
                            : 'Unavailable'}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#262636]">
                        <div
                          className="h-full rounded-full bg-[#8275FF] transition-[width] duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(0, Number(score) || 0))}%`,
                          }}
                        />
                      </div>
                    </div>

                    {matchedSkills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {matchedSkills.slice(0, 6).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-[#262636] bg-[#0B0B10] px-2 py-0.5 text-xs text-[#D4D6E0]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#262636] pt-3">
                      <Link
                        to={`/student/jobs?jobId=${jobId}&openGap=true`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#262636] bg-[#0B0B10] px-3 text-xs font-medium text-[#D4D6E0] transition-colors hover:border-[#8275FF] hover:text-[#F7F7FA]"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#A89FFF]" aria-hidden="true" />
                        Skill Gap
                      </Link>
                      <button
                        type="button"
                        disabled={!isEligible || job.hasApplied || !resumeUploaded}
                        onClick={() => openApplyModal(job)}
                        className="inline-flex h-9 items-center rounded-md bg-[#8275FF] px-4 text-xs font-semibold text-[#0B0B10] transition-colors hover:bg-[#968BFF] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                      >
                        {job.hasApplied ? 'Applied' : 'Quick Apply'}
                      </button>
                    </div>
                  </article>
                );
              })()}

              {/* Ranked Eligible Feed (2-5) */}
              {secondaryMatches.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-[#262636] bg-[#14141D]">
                  <ul className="divide-y divide-[#262636]">
                    {secondaryMatches.map((item) => {
                      const job =
                        item.job ||
                        (item.jobId && typeof item.jobId === 'object' ? item.jobId : null) ||
                        item;
                      const jobId = job._id || job.id;
                      const isEligible = item.eligibility?.isEligible ?? item.isEligible ?? true;
                      const score = getApplicationScore(item);

                      return (
                        <li
                          key={jobId}
                          className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#1B1B26] sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <Link
                              to={`/student/jobs?jobId=${jobId}`}
                              className="truncate text-sm font-medium text-[#F7F7FA] hover:text-[#A89FFF]"
                            >
                              {job.title || getApplicationJobTitle(item)}
                            </Link>
                            <p className="mt-0.5 truncate text-xs text-[#9FA3B8]">
                              {formatValue(job.companyName, getApplicationCompany(item))} ·{' '}
                              {formatValue(job.location)} · Deadline {formatDate(job.deadline)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5">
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
                            {score !== null && score !== undefined && (
                              <span className="rounded-md border border-[#8275FF]/40 bg-[#8275FF]/15 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#F7F7FA]">
                                {formatScore(score)}
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right: Applications Summary & Profile Snapshot (4 cols) */}
        <aside className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-[#262636] bg-[#14141D] p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#262636] pb-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[#A89FFF]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#F7F7FA]">
                  Recent Applications
                </h2>
              </div>
              <Link
                to="/student/applications"
                className="text-xs font-medium text-[#A89FFF] hover:text-[#C2BCFF] hover:underline"
              >
                View all ({applicationsTotal})
              </Link>
            </div>

            {applications.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="No applications submitted yet"
                description="Apply to eligible roles from Job Discovery."
                action={{ label: 'Browse Open Jobs', to: '/student/jobs' }}
              />
            ) : (
              <ul className="divide-y divide-[#262636]">
                {applications.slice(0, 5).map((app) => {
                  const appScore =
                    getApplicationScore(app) ??
                    app.matchScoreSnapshot ??
                    app.rankingSnapshot?.overallScore;

                  return (
                    <li
                      key={app._id || app.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F7F7FA]">
                          {getApplicationJobTitle(app)}
                        </p>
                        <p className="text-xs text-[#9FA3B8]">
                          {getApplicationCompany(app)} · {formatDate(app.createdAt)}
                          {appScore !== null && appScore !== undefined
                            ? ` · ${formatScore(appScore)}`
                            : ''}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Profile Snapshot Strip */}
          <section className="rounded-xl border border-[#262636] bg-[#14141D] p-5">
            <div className="flex items-center justify-between border-b border-[#262636] pb-3">
              <h2 className="font-display text-base font-semibold text-[#F7F7FA]">
                Profile Snapshot
              </h2>
              <Link
                to="/student/profile"
                className="text-xs font-medium text-[#A89FFF] hover:text-[#C2BCFF] hover:underline"
              >
                Edit profile
              </Link>
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-[#9FA3B8]">Degree &amp; Branch</dt>
                <dd className="font-medium text-[#D4D6E0]">
                  {profile?.degree || profile?.branch
                    ? `${formatValue(profile?.degree)} · ${formatValue(profile?.branch)}`
                    : 'Not specified'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#9FA3B8]">Graduation Year</dt>
                <dd className="font-mono text-[#D4D6E0]">
                  {formatValue(profile?.graduationYear)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#9FA3B8]">Active Backlogs</dt>
                <dd className="font-mono text-[#D4D6E0]">
                  {profile?.activeBacklogs !== undefined && profile?.activeBacklogs !== null
                    ? profile.activeBacklogs
                    : 'Not specified'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#9FA3B8]">Work Authorization</dt>
                <dd className="text-[#D4D6E0]">
                  {formatValue(profile?.workAuthorization)}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      {/* Graphical Data Representation: Match Score Distribution & Application Funnel */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {(() => {
          const scoredMatches = matches
            .slice(0, 5)
            .map((item, idx) => {
              const job =
                item.job ||
                (item.jobId && typeof item.jobId === 'object' ? item.jobId : null) ||
                item;
              const rawScore = getApplicationScore(item) ?? item.overallScore ?? null;
              if (rawScore === null || rawScore === undefined || Number.isNaN(Number(rawScore))) {
                return null;
              }
              return {
                id: job._id || job.id || idx,
                role: job.title || getApplicationJobTitle(item),
                score: Math.round(Number(rawScore)),
              };
            })
            .filter(Boolean);

          return (
            <ChartContainer
              title="Top Match Scores"
              subtitle="AI-ranked fit across your top eligible opportunities"
              empty={scoredMatches.length === 0}
              emptyMessage="Run AI matching on open roles to visualize your match score distribution."
              tableData={{
                columns: [
                  { key: 'role', label: 'Role' },
                  { key: 'score', label: 'Match Score', align: 'right' },
                ],
                rows: scoredMatches.map((m) => ({
                  id: m.id,
                  role: m.role,
                  score: `${m.score}%`,
                })),
              }}
            >
              <BarDistributionChart
                ariaLabel="Top job match score distribution"
                showPercentage={false}
                valueFormatter={(val) => `${val}%`}
                data={scoredMatches.map((m) => ({
                  key: m.id,
                  label: m.role,
                  value: m.score,
                  color: '#8275FF',
                }))}
                emptyMessage="Run AI matching on open roles to visualize your match score distribution."
              />
            </ChartContainer>
          );
        })()}

        {(() => {
          const shortlistedCount = applications.filter((a) =>
            [
              APPLICATION_STATUSES.SHORTLISTED,
              APPLICATION_STATUSES.INTERVIEW,
              APPLICATION_STATUSES.OFFERED,
            ].includes(a.status)
          ).length;
          const interviewCount = applications.filter((a) =>
            [APPLICATION_STATUSES.INTERVIEW, APPLICATION_STATUSES.OFFERED].includes(a.status)
          ).length;
          const offeredCount = applications.filter(
            (a) => a.status === APPLICATION_STATUSES.OFFERED
          ).length;
          const pipelineStages = [
            { key: 'applied', label: 'Applied', count: Math.max(applicationsTotal, applications.length) },
            { key: 'shortlisted', label: 'Shortlisted', count: shortlistedCount },
            { key: 'interview', label: 'Interview', count: interviewCount },
            { key: 'offered', label: 'Offered', count: offeredCount },
          ];

          return (
            <ChartContainer
              title="Application Pipeline"
              subtitle="Cumulative progression across your submitted applications"
              empty={pipelineStages[0].count === 0}
              emptyMessage="Submit applications to track stage-by-stage progression."
              tableData={{
                columns: [
                  { key: 'stage', label: 'Stage' },
                  { key: 'count', label: 'Applications', align: 'right' },
                ],
                rows: pipelineStages.map((s) => ({
                  id: s.key,
                  stage: s.label,
                  count: s.count,
                })),
              }}
            >
              <PipelineFunnel
                ariaLabel="Student application pipeline"
                stages={pipelineStages}
              />
            </ChartContainer>
          );
        })()}
      </section>

      {/* Quick Apply Modal (role="dialog") */}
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
          setApplyModal({ open: false, job: null, coverNote: '', submitting: false, error: null })
        }
        preventClose={applyModal.submitting}
        footer={
          <>
            <button
              type="button"
              disabled={applyModal.submitting}
              onClick={() =>
                setApplyModal({ open: false, job: null, coverNote: '', submitting: false, error: null })
              }
              className="inline-flex h-10 items-center rounded-md border border-[#292938] bg-[#0B0B10] px-4 text-sm font-medium text-[#C5C7D0] hover:bg-[#292938]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="dashboard-apply-form"
              disabled={applyModal.submitting}
              className="inline-flex h-10 items-center rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] hover:bg-[#9388FF] disabled:opacity-50"
            >
              {applyModal.submitting ? 'Submitting…' : 'Submit Application'}
            </button>
          </>
        }
      >
        <form id="dashboard-apply-form" onSubmit={handleConfirmApply} className="space-y-4">
          {applyModal.error && <ErrorBanner message={applyModal.error} />}
          <div className="space-y-1.5">
            <label htmlFor="dashboard-cover-note" className="block text-sm font-medium text-[#C5C7D0]">
              Cover Note (optional)
            </label>
            <textarea
              id="dashboard-cover-note"
              rows={4}
              value={applyModal.coverNote}
              onChange={(e) => setApplyModal((prev) => ({ ...prev, coverNote: e.target.value }))}
              placeholder="Briefly highlight relevant projects or coursework for this role..."
              className="w-full rounded-md border border-[#292938] bg-[#0B0B10] p-3 text-sm text-[#C5C7D0] placeholder:text-[#9FA3B8] focus-visible:border-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
