import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Loader2,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { jobApi } from '../api/job';
import { recruiterApi } from '../api/recruiter';
import { JOB_STATUSES } from '../utils/constants';
import { formatDate, parseCommaList } from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import FilterToolbar from '../components/FilterToolbar';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import ConfirmationDialog from '../components/ConfirmationDialog';
import FormField, { getFormInputClassName } from '../components/FormField';
import ErrorBanner from '../components/ErrorBanner';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../components/Toast';

const DEGREES = ['B.Tech', 'B.E', 'B.Sc', 'M.Tech', 'M.Sc', 'MCA', 'MBA', 'PhD', 'Other'];

const JOB_TYPE_OPTIONS = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'internship', label: 'Internship' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
];

const WORK_MODE_OPTIONS = [
  { value: 'onsite', label: 'Onsite' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'remote', label: 'Remote' },
];

const WORK_AUTH_PRESETS = ['citizen', 'student_visa', 'work_permit'];

function formatJobType(jobType) {
  const found = JOB_TYPE_OPTIONS.find((opt) => opt.value === jobType);
  return found ? found.label : jobType || '—';
}

const INITIAL_JOB_FORM = {
  title: '',
  description: '',
  location: '',
  workMode: 'onsite',
  jobType: 'full_time',
  packageLpa: '',
  openingsCount: '1',
  deadline: '',
  status: JOB_STATUSES.OPEN,
  minCgpa: '6.5',
  allowedBranchesText: 'CSE, IT',
  allowedDegrees: ['B.Tech'],
  maxBacklogs: '0',
  graduationYearsText: String(new Date().getFullYear() + 1),
  requiredSkillsText: '',
  workAuthorizationRequired: [],
  preferredSkillsText: '',
};

function validateJobForm(form) {
  const errors = {};
  if (form.title.trim().length < 3) {
    errors.title = 'Job title must be at least 3 characters.';
  }
  if (!form.location.trim()) {
    errors.location = 'Location is required.';
  }
  if (!form.deadline) {
    errors.deadline = 'Application deadline is required.';
  }
  if (form.description.trim().length < 20) {
    errors.description = 'Description must be at least 20 characters.';
  }
  const cgpa = Number(form.minCgpa);
  if (Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
    errors.minCgpa = 'Minimum CGPA must be between 0 and 10.';
  }
  if (form.maxBacklogs !== '') {
    const backlogs = Number(form.maxBacklogs);
    if (!Number.isInteger(backlogs) || backlogs < 0) {
      errors.maxBacklogs = 'Max backlogs must be 0 or a positive integer.';
    }
  }
  if (form.packageLpa !== '') {
    const pkg = Number(form.packageLpa);
    if (Number.isNaN(pkg) || pkg < 0) {
      errors.packageLpa = 'Package (LPA) must be 0 or greater.';
    }
  }
  if (form.openingsCount !== '') {
    const openings = Number(form.openingsCount);
    if (!Number.isInteger(openings) || openings < 1) {
      errors.openingsCount = 'Openings must be a whole number of at least 1.';
    }
  }
  return errors;
}

export default function RecruiterJobsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [error, setError] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState('pending');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(
    () => searchParams.get('status') || ''
  );
  const [jobTypeFilter, setJobTypeFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [form, setForm] = useState(INITIAL_JOB_FORM);
  const [workAuthInput, setWorkAuthInput] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const isVerified = verificationStatus === 'verified';

  const loadProfile = useCallback(async () => {
    try {
      const profile = await recruiterApi.getProfile();
      setVerificationStatus(profile?.verificationStatus || 'pending');
    } catch {
      setVerificationStatus('pending');
    }
  }, []);

  const loadJobs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await jobApi.listJobs({
          page,
          limit: 20,
          mine: 'true',
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          jobType: jobTypeFilter || undefined,
        });
        setJobs(res.data || []);
        setPagination(res.pagination);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, jobTypeFilter]
  );

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    loadJobs(1);
  }, [loadJobs]);

  const openCreate = useCallback(() => {
    setEditingJobId(null);
    setForm({
      ...INITIAL_JOB_FORM,
      status: isVerified ? JOB_STATUSES.OPEN : JOB_STATUSES.DRAFT,
    });
    setWorkAuthInput('');
    setFieldErrors({});
    setFormError(null);
    setModalOpen(true);
  }, [isVerified]);

  useEffect(() => {
    if (searchParams.get('action') === 'create') {
      openCreate();
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreate]);

  function openEdit(job) {
    setEditingJobId(job._id || job.id);
    setForm({
      title: job.title || '',
      description: job.description || '',
      location: job.location || '',
      workMode: job.workMode || 'onsite',
      jobType: job.jobType || 'full_time',
      packageLpa: job.packageLpa ?? '',
      openingsCount: String(job.openingsCount ?? 1),
      deadline: job.deadline ? String(job.deadline).slice(0, 10) : '',
      status: job.status === JOB_STATUSES.OPEN && isVerified ? JOB_STATUSES.OPEN : JOB_STATUSES.DRAFT,
      minCgpa: String(job.eligibility?.minCgpa ?? 0),
      allowedBranchesText: (job.eligibility?.allowedBranches || []).join(', '),
      allowedDegrees: Array.isArray(job.eligibility?.allowedDegrees)
        ? job.eligibility.allowedDegrees
        : [],
      maxBacklogs: String(job.eligibility?.maxBacklogs ?? 0),
      graduationYearsText: (job.eligibility?.graduationYears || []).join(', '),
      requiredSkillsText: (job.eligibility?.requiredSkills || []).join(', '),
      workAuthorizationRequired: Array.isArray(
        job.eligibility?.workAuthorizationRequired
      )
        ? job.eligibility.workAuthorizationRequired
        : [],
      preferredSkillsText: (job.preferredSkills || []).join(', '),
    });
    setWorkAuthInput('');
    setFieldErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function updateFormField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function toggleDegree(degree) {
    setForm((prev) => {
      const exists = prev.allowedDegrees.includes(degree);
      return {
        ...prev,
        allowedDegrees: exists
          ? prev.allowedDegrees.filter((d) => d !== degree)
          : [...prev.allowedDegrees, degree],
      };
    });
  }

  function addWorkAuthTag(rawTag) {
    const tag = String(rawTag || '').trim();
    if (!tag) return;
    setForm((prev) => {
      if (prev.workAuthorizationRequired.includes(tag)) return prev;
      return {
        ...prev,
        workAuthorizationRequired: [...prev.workAuthorizationRequired, tag],
      };
    });
    setWorkAuthInput('');
  }

  function removeWorkAuthTag(tag) {
    setForm((prev) => ({
      ...prev,
      workAuthorizationRequired: prev.workAuthorizationRequired.filter(
        (t) => t !== tag
      ),
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError(null);

    const errors = validateJobForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const effectiveStatus = isVerified ? form.status : JOB_STATUSES.DRAFT;
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        workMode: form.workMode,
        jobType: form.jobType,
        packageLpa: form.packageLpa !== '' ? Number(form.packageLpa) : undefined,
        openingsCount: Number(form.openingsCount) || 1,
        deadline: form.deadline,
        eligibility: {
          minCgpa: Number(form.minCgpa),
          allowedBranches: parseCommaList(form.allowedBranchesText),
          allowedDegrees: form.allowedDegrees,
          maxBacklogs:
            form.maxBacklogs !== '' ? Number(form.maxBacklogs) : undefined,
          graduationYears: parseCommaList(form.graduationYearsText)
            .map(Number)
            .filter((n) => Number.isInteger(n)),
          requiredSkills: parseCommaList(form.requiredSkillsText),
          workAuthorizationRequired: form.workAuthorizationRequired,
        },
        preferredSkills: parseCommaList(form.preferredSkillsText),
      };

      if (!editingJobId) {
        payload.status = effectiveStatus;
        await jobApi.createJob(payload);
        toast.success(
          effectiveStatus === JOB_STATUSES.OPEN ? 'Job published' : 'Draft saved',
          `"${payload.title}" has been created.`
        );
      } else {
        await jobApi.updateJob(editingJobId, payload);
        toast.success('Job updated', `"${payload.title}" changes saved.`);
      }

      setModalOpen(false);
      await loadJobs(pagination.page);
    } catch (err) {
      setFormError(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(job) {
    const id = job._id || job.id;
    const nextStatus =
      job.status === JOB_STATUSES.OPEN ? JOB_STATUSES.CLOSED : JOB_STATUSES.OPEN;

    if (nextStatus === JOB_STATUSES.OPEN && !isVerified) {
      toast.warning(
        'Verification required',
        'Placement Cell verification is required before publishing a job.'
      );
      return;
    }

    setError(null);
    try {
      await jobApi.updateJobStatus(id, nextStatus);
      toast.success(
        nextStatus === JOB_STATUSES.OPEN ? 'Job opened' : 'Job closed',
        `"${job.title}" is now ${nextStatus}.`
      );
      await loadJobs(pagination.page);
    } catch (err) {
      setError(err);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget._id || deleteTarget.id;
    setDeleting(true);
    setDeleteError(null);
    try {
      await jobApi.deleteJob(id);
      toast.success('Job closed', `"${deleteTarget.title}" was soft-closed.`);
      setDeleteTarget(null);
      await loadJobs(pagination.page);
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete job posting.');
    } finally {
      setDeleting(false);
    }
  }

  const hasActiveFilters = Boolean(search || statusFilter || jobTypeFilter);

  const columns = [
    {
      key: 'title',
      header: 'Role',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#F4F4F8]">{row.title}</p>
          <p className="mt-0.5 text-xs text-cb-muted">
            {row.location} · {formatJobType(row.jobType)} · {row.workMode}
          </p>
        </div>
      ),
    },
    {
      key: 'packageLpa',
      header: 'Package',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-[#C5C7D0]">
          {row.packageLpa !== null && row.packageLpa !== undefined
            ? `${row.packageLpa} LPA`
            : '—'}
        </span>
      ),
    },
    {
      key: 'eligibility',
      header: 'Hard Criteria',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-[#C5C7D0]">
          CGPA ≥ {row.eligibility?.minCgpa ?? 0} · Backlogs ≤{' '}
          {row.eligibility?.maxBacklogs ?? 0}
        </span>
      ),
    },
    {
      key: 'applicants',
      header: 'Applicants',
      render: (row) => (
        <Link
          to={`/recruiter/applicants?jobId=${row._id || row.id}`}
          className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#8275FF] hover:text-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] rounded"
        >
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          {row.applicationCount ?? 0}
        </Link>
      ),
    },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-cb-muted">
          {formatDate(row.deadline)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => {
        const isOpen = row.status === JOB_STATUSES.OPEN;
        const publishDisabled = !isOpen && !isVerified;

        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => openEdit(row)}
              className="rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 py-1 text-xs font-medium text-[#C5C7D0] transition-colors hover:bg-[#292938] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            >
              Edit
            </button>
            <button
              type="button"
              disabled={publishDisabled}
              title={
                publishDisabled
                  ? 'Placement Cell verification required to publish'
                  : undefined
              }
              onClick={() => handleToggleStatus(row)}
              className="rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 py-1 text-xs font-medium text-[#C5C7D0] transition-colors hover:bg-[#292938] hover:text-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            >
              {isOpen ? 'Close' : 'Open'}
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeleteTarget(row);
              }}
              aria-label={`Delete ${row.title}`}
              className="inline-flex items-center rounded-md border border-rose-800/70 bg-rose-950/60 p-1.5 text-rose-400 transition-colors hover:bg-rose-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Postings"
        subtitle="Configure hard eligibility gates separately from preferred AI ranking skills."
        badge={
          <span className="rounded-full border border-[#292938] bg-[#181821] px-2.5 py-0.5 font-mono text-xs tabular-nums text-[#C5C7D0]">
            {pagination.total} total
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Job Posting
          </button>
        }
      />

      {!isVerified && (
        <ErrorBanner
          variant="warning"
          title="Draft-Only Mode (Verification Pending)"
          message={
            <span>
              Placement Cell verification is required before publishing jobs as Open.
              You can create and save job drafts now.{' '}
              <Link
                to="/recruiter/profile"
                className="font-semibold underline underline-offset-2 hover:text-[#F4F4F8]"
              >
                View Company Profile →
              </Link>
            </span>
          }
        />
      )}

      <FilterToolbar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: 'Search by job title or location…',
          label: 'Search job postings',
        }}
        filters={[
          {
            key: 'status',
            label: 'Filter by job status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: '', label: 'All Statuses' },
              { value: 'open', label: 'Open' },
              { value: 'draft', label: 'Draft' },
              { value: 'closed', label: 'Closed' },
            ],
          },
          {
            key: 'jobType',
            label: 'Filter by job type',
            value: jobTypeFilter,
            onChange: setJobTypeFilter,
            options: [
              { value: '', label: 'All Job Types' },
              ...JOB_TYPE_OPTIONS,
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onClear={() => {
          setSearch('');
          setStatusFilter('');
          setJobTypeFilter('');
        }}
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
        emptyTitle="No job postings yet"
        emptyDescription="Create your first job posting to start receiving student applications."
        emptyState={undefined}
        pagination={{
          ...pagination,
          onPageChange: (p) => loadJobs(p),
        }}
      />

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        preventClose={saving}
        size="lg"
        title={editingJobId ? 'Edit Job Posting' : 'Create Job Posting'}
        subtitle="Separate deterministic eligibility gates from soft AI ranking preferences."
      >
        {formError && (
          <div className="mb-4">
            <ErrorBanner message={formError.message} details={formError.details} />
          </div>
        )}

        <form onSubmit={handleSave} noValidate className="space-y-6">
          {/* 1. Role Details */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold text-cb-muted">
              1. Role details
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="job-title"
                label="Job Title"
                required
                error={fieldErrors.title}
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    value={form.title}
                    onChange={(e) => updateFormField('title', e.target.value)}
                    placeholder="Software Engineer Intern"
                    className={getFormInputClassName(Boolean(fieldErrors.title))}
                  />
                )}
              </FormField>

              <FormField
                id="job-location"
                label="Location"
                required
                error={fieldErrors.location}
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    value={form.location}
                    onChange={(e) => updateFormField('location', e.target.value)}
                    placeholder="Bengaluru / Remote"
                    className={getFormInputClassName(Boolean(fieldErrors.location))}
                  />
                )}
              </FormField>

              <FormField id="job-type" label="Job Type" required>
                {(a11yProps) => (
                  <select
                    {...a11yProps}
                    value={form.jobType}
                    onChange={(e) => updateFormField('jobType', e.target.value)}
                    className={getFormInputClassName(false)}
                  >
                    {JOB_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <FormField id="job-workmode" label="Work Mode" required>
                {(a11yProps) => (
                  <select
                    {...a11yProps}
                    value={form.workMode}
                    onChange={(e) => updateFormField('workMode', e.target.value)}
                    className={getFormInputClassName(false)}
                  >
                    {WORK_MODE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <FormField
                id="job-package"
                label="Package (LPA)"
                error={fieldErrors.packageLpa}
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    type="number"
                    step="0.1"
                    min={0}
                    value={form.packageLpa}
                    onChange={(e) => updateFormField('packageLpa', e.target.value)}
                    placeholder="12.5"
                    className={`${getFormInputClassName(Boolean(fieldErrors.packageLpa))} font-mono tabular-nums`}
                  />
                )}
              </FormField>

              <FormField
                id="job-openings"
                label="Openings"
                error={fieldErrors.openingsCount}
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    type="number"
                    min={1}
                    value={form.openingsCount}
                    onChange={(e) => updateFormField('openingsCount', e.target.value)}
                    placeholder="1"
                    className={`${getFormInputClassName(Boolean(fieldErrors.openingsCount))} font-mono tabular-nums`}
                  />
                )}
              </FormField>

              <FormField
                id="job-deadline"
                label="Application Deadline"
                required
                error={fieldErrors.deadline}
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    type="date"
                    value={form.deadline}
                    onChange={(e) => updateFormField('deadline', e.target.value)}
                    className={`${getFormInputClassName(Boolean(fieldErrors.deadline))} font-mono`}
                  />
                )}
              </FormField>
            </div>

            {!editingJobId && (
              <FormField
                id="job-status"
                label="Initial Publish Status"
                hint={
                  !isVerified
                    ? 'Placement Cell verification is required before publishing a job.'
                    : undefined
                }
              >
                {(a11yProps) => (
                  <select
                    {...a11yProps}
                    value={isVerified ? form.status : JOB_STATUSES.DRAFT}
                    disabled={!isVerified}
                    onChange={(e) => updateFormField('status', e.target.value)}
                    className={getFormInputClassName(false)}
                  >
                    <option value={JOB_STATUSES.OPEN} disabled={!isVerified}>
                      Open (Publish immediately)
                    </option>
                    <option value={JOB_STATUSES.DRAFT}>Draft (Save without publishing)</option>
                  </select>
                )}
              </FormField>
            )}

            {!isVerified && (
              <div className="flex items-start gap-2 rounded-md border border-[#FF792F]/40 bg-[#FF792F]/15 px-3 py-2 text-xs text-[#FF792F]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Placement Cell verification is required before publishing a job. This
                  posting will be saved as a Draft.
                </span>
              </div>
            )}

            <FormField
              id="job-desc"
              label="Role Description"
              required
              hint="Minimum 20 characters."
              error={fieldErrors.description}
            >
              {(a11yProps) => (
                <textarea
                  {...a11yProps}
                  rows={3}
                  value={form.description}
                  onChange={(e) => updateFormField('description', e.target.value)}
                  placeholder="Describe responsibilities, tech stack, and selection process..."
                  className={`${getFormInputClassName(Boolean(fieldErrors.description))} h-auto py-2`}
                />
              )}
            </FormField>
          </fieldset>

          {/* 2. Hard Eligibility Gate */}
          <fieldset className="space-y-4 rounded-lg border border-[#292938] bg-[#0B0B10] p-4">
            <legend className="px-1.5 text-xs font-semibold text-[#F4F4F8]">
              2. Hard eligibility gate (mandatory criteria)
            </legend>
            <p className="text-xs text-cb-muted">
              Students who do not meet these criteria are marked Ineligible automatically.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="minCgpa"
                label="Minimum CGPA"
                error={fieldErrors.minCgpa}
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    value={form.minCgpa}
                    onChange={(e) => updateFormField('minCgpa', e.target.value)}
                    className={`${getFormInputClassName(Boolean(fieldErrors.minCgpa))} font-mono tabular-nums`}
                  />
                )}
              </FormField>

              <FormField
                id="maxBacklogs"
                label="Max Active Backlogs"
                error={fieldErrors.maxBacklogs}
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    type="number"
                    min={0}
                    value={form.maxBacklogs}
                    onChange={(e) => updateFormField('maxBacklogs', e.target.value)}
                    className={`${getFormInputClassName(Boolean(fieldErrors.maxBacklogs))} font-mono tabular-nums`}
                  />
                )}
              </FormField>

              <FormField
                id="allowedBranches"
                label="Allowed Branches"
                hint="Comma-separated (empty = all branches)"
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    value={form.allowedBranchesText}
                    onChange={(e) =>
                      updateFormField('allowedBranchesText', e.target.value)
                    }
                    placeholder="CSE, IT, ECE"
                    className={getFormInputClassName(false)}
                  />
                )}
              </FormField>

              <FormField
                id="gradYears"
                label="Graduation Years"
                hint="Comma-separated years"
              >
                {(a11yProps) => (
                  <input
                    {...a11yProps}
                    value={form.graduationYearsText}
                    onChange={(e) =>
                      updateFormField('graduationYearsText', e.target.value)
                    }
                    placeholder="2026, 2027"
                    className={`${getFormInputClassName(false)} font-mono tabular-nums`}
                  />
                )}
              </FormField>
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#C5C7D0]">
                Allowed Degrees
              </span>
              <div className="flex flex-wrap gap-2">
                {DEGREES.map((degree) => {
                  const selected = form.allowedDegrees.includes(degree);
                  return (
                    <button
                      key={degree}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleDegree(degree)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] ${
                        selected
                          ? 'border-[#8275FF] bg-[#8275FF]/15 text-[#F4F4F8]'
                          : 'border-[#292938] bg-[#181821] text-cb-muted hover:border-[#3A3A4E] hover:text-[#C5C7D0]'
                      }`}
                    >
                      {degree}
                    </button>
                  );
                })}
              </div>
            </div>

            <FormField
              id="requiredSkills"
              label="Mandatory Required Skills"
              hint="Comma-separated hard skill requirements"
            >
              {(a11yProps) => (
                <input
                  {...a11yProps}
                  value={form.requiredSkillsText}
                  onChange={(e) =>
                    updateFormField('requiredSkillsText', e.target.value)
                  }
                  placeholder="React, Node.js, SQL"
                  className={getFormInputClassName(false)}
                />
              )}
            </FormField>

            <div className="space-y-2">
              <label
                htmlFor="workAuthInput"
                className="block text-sm font-medium text-[#C5C7D0]"
              >
                Work Authorization Required
              </label>
              <p className="text-xs text-cb-muted">
                Add accepted work authorization statuses (leave empty for no restriction).
              </p>

              <div className="flex gap-2">
                <input
                  id="workAuthInput"
                  type="text"
                  value={workAuthInput}
                  onChange={(e) => setWorkAuthInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addWorkAuthTag(workAuthInput);
                    }
                  }}
                  placeholder="e.g., citizen, student_visa"
                  className={getFormInputClassName(false)}
                />
                <button
                  type="button"
                  onClick={() => addWorkAuthTag(workAuthInput)}
                  className="shrink-0 rounded-md border border-[#292938] bg-[#181821] px-3 text-xs font-medium text-[#C5C7D0] hover:bg-[#292938] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {WORK_AUTH_PRESETS.filter(
                  (p) => !form.workAuthorizationRequired.includes(p)
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => addWorkAuthTag(preset)}
                    className="rounded-full border border-dashed border-[#3A3A4E] px-2.5 py-0.5 text-[11px] text-cb-muted hover:border-[#8275FF] hover:text-[#C5C7D0]"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              {form.workAuthorizationRequired.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {form.workAuthorizationRequired.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-[#8275FF]/40 bg-[#8275FF]/15 px-2.5 py-0.5 text-xs font-medium text-[#F4F4F8]"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeWorkAuthTag(tag)}
                        aria-label={`Remove ${tag}`}
                        className="rounded-full p-0.5 text-[#C5C7D0] hover:bg-[#292938] hover:text-white"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </fieldset>

          {/* 3. Preferred Skills */}
          <fieldset className="space-y-3 rounded-lg border border-[#292938] bg-[#181821] p-4">
            <legend className="px-1.5 text-xs font-semibold text-cb-muted">
              3. Preferred skills (soft AI ranking only)
            </legend>
            <FormField
              id="preferredSkills"
              label="Preferred Skills"
              hint="Used by AI matching to rank eligible candidates; does not disqualify applicants."
            >
              {(a11yProps) => (
                <input
                  {...a11yProps}
                  value={form.preferredSkillsText}
                  onChange={(e) =>
                    updateFormField('preferredSkillsText', e.target.value)
                  }
                  placeholder="TypeScript, Docker, AWS"
                  className={getFormInputClassName(false)}
                />
              )}
            </FormField>
          </fieldset>

          <div className="flex flex-col-reverse gap-2.5 border-t border-[#292938] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-md border border-[#292938] bg-[#292938] px-4 text-sm font-medium text-[#C5C7D0] transition-colors hover:bg-[#343446] hover:text-[#F4F4F8] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#8275FF] px-5 text-sm font-semibold text-[#0B0B10] transition-colors hover:bg-[#9388FF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && (
                <Loader2
                  className="h-4 w-4 motion-safe:animate-spin"
                  aria-hidden="true"
                />
              )}
              <span>
                {saving
                  ? 'Saving…'
                  : editingJobId
                    ? 'Update Job'
                    : isVerified && form.status === JOB_STATUSES.OPEN
                      ? 'Publish Job'
                      : 'Save Draft'}
              </span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Close & Remove Job Posting"
        description={`Are you sure you want to soft-close "${deleteTarget?.title || 'this job'}"? Students will no longer be able to apply.`}
        confirmLabel="Close Job"
        variant="danger"
        isLoading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
