import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react';
import { jobApi } from '../api/job';
import { applicationApi } from '../api/application';
import { recruiterApi } from '../api/recruiter';
import { JOB_STATUSES } from '../utils/constants';
import { formatDate, formatScore } from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import TelemetryRail from '../components/TelemetryRail';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSkeleton from '../components/LoadingSkeleton';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import {
  BarDistributionChart,
  ChartContainer,
  PipelineFunnel,
} from '../components/charts';

function renderVerificationBanner(profile, profileMissing) {
  if (profileMissing) {
    return (
      <ErrorBanner
        variant="warning"
        title="Company Profile Incomplete"
        message={
          <span>
            Complete your organization profile so the Placement Cell can verify your
            account and unlock job publishing.{' '}
            <Link
              to="/recruiter/profile"
              className="font-semibold underline underline-offset-2 hover:text-[#F4F4F8]"
            >
              Complete Profile →
            </Link>
          </span>
        }
      />
    );
  }

  if (!profile || profile.verificationStatus === 'verified') return null;

  if (profile.verificationStatus === 'rejected') {
    return (
      <ErrorBanner
        variant="error"
        title="Organization Verification Rejected"
        message={
          <span>
            {profile.rejectionReason
              ? `Reason: ${profile.rejectionReason}. `
              : 'Your recruiter verification was rejected by the Placement Cell. '}
            Update your organization details to request re-review.{' '}
            <Link
              to="/recruiter/profile"
              className="font-semibold underline underline-offset-2 hover:text-white"
            >
              Update Profile →
            </Link>
          </span>
        }
      />
    );
  }

  if (profile.verificationStatus === 'suspended') {
    return (
      <ErrorBanner
        variant="error"
        title="Recruiter Account Suspended"
        message="Your recruiter account has been suspended by the Placement Cell. Job publishing is disabled until reinstated."
      />
    );
  }

  return (
    <ErrorBanner
      variant="warning"
      title="Verification Pending"
      message={
        <span>
          Your recruiter account is pending Placement Cell verification. You can save
          jobs as drafts while awaiting approval.{' '}
          <Link
            to="/recruiter/profile"
            className="font-semibold underline underline-offset-2 hover:text-[#F4F4F8]"
          >
            Complete Profile →
          </Link>
        </span>
      }
    />
  );
}

export default function RecruiterDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileMissing, setProfileMissing] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [kpis, setKpis] = useState({
    openJobs: 0,
    totalApplicants: 0,
    applied: 0,
    shortlisted: 0,
    interview: 0,
    offered: 0,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setProfileMissing(false);
    try {
      const [
        profRes,
        jobsListRes,
        openJobsCountRes,
        appsListRes,
        appliedCountRes,
        shortlistedCountRes,
        interviewCountRes,
        offeredCountRes,
      ] = await Promise.allSettled([
        recruiterApi.getProfile(),
        jobApi.listJobs({ page: 1, limit: 10, mine: 'true' }),
        jobApi.listJobs({ page: 1, limit: 1, status: JOB_STATUSES.OPEN, mine: 'true' }),
        applicationApi.listApplications({ page: 1, limit: 5 }),
        applicationApi.listApplications({ page: 1, limit: 1, status: 'applied' }),
        applicationApi.listApplications({ page: 1, limit: 1, status: 'shortlisted' }),
        applicationApi.listApplications({ page: 1, limit: 1, status: 'interview' }),
        applicationApi.listApplications({ page: 1, limit: 1, status: 'offered' }),
      ]);

      let firstError = null;

      if (profRes.status === 'fulfilled') {
        setProfile(profRes.value);
      } else if (profRes.reason?.status === 404) {
        setProfile(null);
        setProfileMissing(true);
      } else {
        firstError = firstError || profRes.reason;
      }

      if (jobsListRes.status === 'fulfilled') {
        setJobs(jobsListRes.value.data || []);
      } else {
        firstError = firstError || jobsListRes.reason;
      }

      if (appsListRes.status === 'fulfilled') {
        setApplicants(appsListRes.value.data || []);
      } else {
        firstError = firstError || appsListRes.reason;
      }

      setKpis({
        openJobs:
          openJobsCountRes.status === 'fulfilled'
            ? openJobsCountRes.value.pagination?.total ?? 0
            : 0,
        totalApplicants:
          appsListRes.status === 'fulfilled'
            ? appsListRes.value.pagination?.total ?? 0
            : 0,
        applied:
          appliedCountRes.status === 'fulfilled'
            ? appliedCountRes.value.pagination?.total ?? 0
            : 0,
        shortlisted:
          shortlistedCountRes.status === 'fulfilled'
            ? shortlistedCountRes.value.pagination?.total ?? 0
            : 0,
        interview:
          interviewCountRes.status === 'fulfilled'
            ? interviewCountRes.value.pagination?.total ?? 0
            : 0,
        offered:
          offeredCountRes.status === 'fulfilled'
            ? offeredCountRes.value.pagination?.total ?? 0
            : 0,
      });

      if (firstError) {
        setError(firstError);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const funnelStages = useMemo(() => {
    const offeredCount = kpis.offered;
    const interviewReached = kpis.interview + offeredCount;
    const shortlistedReached = kpis.shortlisted + interviewReached;
    const totalEntered = Math.max(
      kpis.totalApplicants,
      kpis.applied + shortlistedReached
    );

    return [
      { key: 'applied', label: 'Applied', count: totalEntered },
      { key: 'shortlisted', label: 'Shortlisted', count: shortlistedReached },
      { key: 'interview', label: 'Interview', count: interviewReached },
      { key: 'offered', label: 'Offered', count: offeredCount },
    ];
  }, [kpis.totalApplicants, kpis.applied, kpis.shortlisted, kpis.interview, kpis.offered]);

  const hasFunnelActivity = useMemo(
    () => funnelStages.some((s) => s.count > 0),
    [funnelStages]
  );

  const activeJobDistribution = useMemo(() => {
    const activeJobs = jobs.filter((j) => j.status === JOB_STATUSES.OPEN);
    const source = activeJobs.length > 0 ? activeJobs : jobs;
    return source.slice(0, 6).map((job) => ({
      key: job._id || job.id,
      label: job.title,
      value: Number(job.applicationCount ?? 0),
    }));
  }, [jobs]);

  if (loading) return <LoadingSkeleton variant="page" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruiter Dashboard"
        subtitle="Hiring pipeline, active roles, and applicants awaiting triage."
        actions={
          <>
            <Link
              to="/recruiter/profile"
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#262636] bg-[#14141D] px-4 text-sm font-medium text-[#D4D6E0] transition-colors duration-150 hover:bg-[#1B1B26] hover:text-[#F7F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              Company Profile
            </Link>
            <Link
              to="/recruiter/jobs?action=create"
              className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#968BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Job Posting
            </Link>
          </>
        }
      />

      {error && (
        <ErrorBanner
          message={error.message || 'Some dashboard metrics could not be loaded.'}
          onRetry={loadData}
        />
      )}

      {renderVerificationBanner(profile, profileMissing)}

      <TelemetryRail
        ariaLabel="Recruiter hiring metrics"
        items={[
          {
            label: 'Open Jobs',
            value: kpis.openJobs,
            hint: 'Accepting applications',
            icon: <Briefcase className="h-4 w-4" />,
            to: '/recruiter/jobs?status=open',
            tone: 'primary',
          },
          {
            label: 'Total Applicants',
            value: kpis.totalApplicants,
            hint: 'Across all roles',
            icon: <Users className="h-4 w-4" />,
            to: '/recruiter/applicants',
          },
          {
            label: 'Shortlisted',
            value: kpis.shortlisted,
            hint: 'Passed initial triage',
            icon: <UserCheck className="h-4 w-4" />,
            to: '/recruiter/applicants?status=shortlisted',
            tone: 'success',
          },
          {
            label: 'Interview',
            value: kpis.interview,
            hint: 'Active interviews',
            icon: <CalendarClock className="h-4 w-4" />,
            to: '/recruiter/applicants?status=interview',
            tone: 'warning',
          },
          {
            label: 'Offers Issued',
            value: kpis.offered,
            hint: 'Offers extended',
            icon: <Award className="h-4 w-4" />,
            to: '/recruiter/applicants?status=offered',
            tone: 'success',
          },
        ]}
      />

      <section
        aria-label="Hiring Pipeline and Job Application Analytics"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <ChartContainer
          title="Hiring Pipeline Funnel"
          subtitle="Cumulative conversion from application through offer"
          empty={!hasFunnelActivity}
          emptyMessage="No pipeline activity recorded yet."
          tableData={{
            columns: [
              { key: 'stage', label: 'Stage' },
              { key: 'count', label: 'Candidates', align: 'right' },
            ],
            rows: funnelStages.map((s) => ({
              id: s.key,
              stage: s.label,
              count: s.count,
            })),
          }}
        >
          <PipelineFunnel stages={funnelStages} />
        </ChartContainer>

        <ChartContainer
          title="Applications per Active Job"
          subtitle="Applicant volume across your active job postings"
          empty={activeJobDistribution.length === 0}
          emptyMessage="Create a job posting to track applicant volume."
          tableData={{
            columns: [
              { key: 'role', label: 'Job Role' },
              { key: 'applications', label: 'Applications', align: 'right' },
            ],
            rows: activeJobDistribution.map((item) => ({
              id: item.key,
              role: item.label,
              applications: item.value,
            })),
          }}
        >
          <BarDistributionChart
            data={activeJobDistribution}
            ariaLabel="Applications per active job distribution"
          />
        </ChartContainer>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#262636] bg-[#14141D] p-5">
          <div className="mb-4 flex items-center justify-between border-b border-[#262636] pb-3">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#A89FFF]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#F7F7FA]">
                Your Job Postings
              </h2>
            </div>
            <Link
              to="/recruiter/jobs"
              className="rounded text-xs font-medium text-[#A89FFF] hover:text-[#C2BCFF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            >
              Manage jobs
            </Link>
          </div>

          {jobs.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="h-5 w-5" />}
              title="No job postings yet"
              description="Create a job posting with clear hard eligibility criteria."
              action={{ label: 'Create First Job', to: '/recruiter/jobs?action=create' }}
            />
          ) : (
            <ul className="divide-y divide-[#262636]">
              {jobs.slice(0, 5).map((job) => {
                const jobId = job._id || job.id;
                return (
                  <li key={jobId}>
                    <Link
                      to={`/recruiter/applicants?jobId=${jobId}`}
                      className="flex items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors duration-150 hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F7F7FA]">
                          {job.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#9FA3B8]">
                          {job.location} · Deadline{' '}
                          <span className="font-mono tabular-nums">
                            {formatDate(job.deadline)}
                          </span>{' '}
                          ·{' '}
                          <span className="font-mono tabular-nums text-[#D4D6E0]">
                            {job.applicationCount ?? 0} apps
                          </span>
                        </p>
                      </div>
                      <StatusBadge status={job.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[#262636] bg-[#14141D] p-5">
          <div className="mb-4 flex items-center justify-between border-b border-[#262636] pb-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#A89FFF]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#F7F7FA]">
                Recent Applicants
              </h2>
            </div>
            <Link
              to="/recruiter/applicants"
              className="rounded text-xs font-medium text-[#A89FFF] hover:text-[#C2BCFF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            >
              Review all
            </Link>
          </div>

          {applicants.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No applicants yet"
              description="Applicants will appear here once students apply to your open jobs."
            />
          ) : (
            <ul className="divide-y divide-[#262636]">
              {applicants.slice(0, 5).map((app) => {
                const appId = app._id || app.id;
                const isEligible =
                  app.eligibilitySnapshot?.isEligible ?? app.isEligible;
                const score =
                  app.matchScoreSnapshot ??
                  app.matchScore ??
                  app.rankingSnapshot?.overallScore;

                return (
                  <li key={appId}>
                    <Link
                      to={`/recruiter/applicants?applicationId=${appId}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors duration-150 hover:bg-[#1B1B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#F7F7FA]">
                          {app.student?.fullName || app.studentName || 'Candidate'}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#9FA3B8]">
                          {app.job?.title || app.jobTitle || 'Role'} · AI Match{' '}
                          <span className="font-mono font-semibold tabular-nums text-[#A89FFF]">
                            {formatScore(score)}
                          </span>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {typeof isEligible === 'boolean' && (
                          <StatusBadge
                            status={isEligible ? 'eligible' : 'ineligible'}
                            icon={
                              isEligible ? (
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              ) : undefined
                            }
                          />
                        )}
                        <StatusBadge status={app.status} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
