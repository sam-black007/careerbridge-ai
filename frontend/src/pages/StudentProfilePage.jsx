import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, ShieldCheck, X } from 'lucide-react';
import { studentApi } from '../api/student';
import { formatValue } from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import FormField, { getFormInputClassName } from '../components/FormField';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSkeleton from '../components/LoadingSkeleton';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../components/Toast';

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function mergeSkills(existingSkills, raw) {
  const candidates = String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (candidates.length === 0) return existingSkills;

  const existingLower = new Set(existingSkills.map((s) => s.toLowerCase()));
  const additions = candidates.filter((s) => !existingLower.has(s.toLowerCase()));
  return additions.length > 0 ? [...existingSkills, ...additions] : existingSkills;
}

export default function StudentProfilePage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [savedNotice, setSavedNotice] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [skillDraft, setSkillDraft] = useState('');

  const [form, setForm] = useState({
    rollNumber: '',
    degree: '',
    branch: '',
    graduationYear: String(new Date().getFullYear() + 1),
    cgpa: '',
    activeBacklogs: '0',
    skills: [],
    workAuthorization: '',
    portfolioUrl: '',
    linkedinUrl: '',
  });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await studentApi.getProfile();
      if (data) {
        setForm({
          rollNumber: data.rollNumber || '',
          degree: data.degree || '',
          branch: data.branch || '',
          graduationYear:
            data.graduationYear !== undefined && data.graduationYear !== null
              ? String(data.graduationYear)
              : String(new Date().getFullYear() + 1),
          cgpa:
            data.cgpa !== undefined && data.cgpa !== null ? String(data.cgpa) : '',
          activeBacklogs:
            data.activeBacklogs !== undefined && data.activeBacklogs !== null
              ? String(data.activeBacklogs)
              : '0',
          skills: Array.isArray(data.skills) ? data.skills : [],
          workAuthorization: data.workAuthorization || '',
          portfolioUrl: data.portfolioUrl || '',
          linkedinUrl: data.linkedinUrl || '',
        });
        setDirty(false);
      }
    } catch (err) {
      if (err.status !== 404) {
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!dirty) return undefined;
    function handleBeforeUnload(e) {
      e.preventDefault();
      e.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSavedNotice(null);
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function addSkillsFromText(raw) {
    const candidates = String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (candidates.length === 0) return;

    setForm((prev) => {
      const nextSkills = mergeSkills(prev.skills, raw);
      if (nextSkills === prev.skills) return prev;
      return { ...prev, skills: nextSkills };
    });
    setDirty(true);
    setSavedNotice(null);
  }

  function handleSkillKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (skillDraft.trim()) {
        addSkillsFromText(skillDraft);
        setSkillDraft('');
      }
    }
  }

  function handleRemoveSkill(skillToRemove) {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
    setDirty(true);
    setSavedNotice(null);
  }

  function validateForm() {
    const errs = {};
    if (!form.degree.trim()) {
      errs.degree = 'Degree is required for eligibility checks.';
    }
    if (!form.branch.trim()) {
      errs.branch = 'Branch / Major is required for eligibility checks.';
    }

    const gradYear = Number(form.graduationYear);
    if (
      form.graduationYear === '' ||
      !Number.isInteger(gradYear) ||
      gradYear < 2020 ||
      gradYear > 2035
    ) {
      errs.graduationYear = 'Enter a valid graduation year between 2020 and 2035.';
    }

    const cgpaNum = Number(form.cgpa);
    if (form.cgpa === '' || Number.isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      errs.cgpa = 'CGPA must be between 0.00 and 10.00.';
    }

    const backlogsNum = Number(form.activeBacklogs);
    if (
      form.activeBacklogs !== '' &&
      (!Number.isInteger(backlogsNum) || backlogsNum < 0 || backlogsNum > 20)
    ) {
      errs.activeBacklogs = 'Active backlogs must be a whole number from 0 to 20.';
    }

    if (form.portfolioUrl.trim() && !isValidHttpUrl(form.portfolioUrl.trim())) {
      errs.portfolioUrl = 'Enter a valid URL starting with http:// or https://.';
    }

    if (form.linkedinUrl.trim() && !isValidHttpUrl(form.linkedinUrl.trim())) {
      errs.linkedinUrl = 'Enter a valid URL starting with http:// or https://.';
    }

    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    let nextSkills = form.skills;
    if (skillDraft.trim()) {
      nextSkills = mergeSkills(form.skills, skillDraft);
      if (nextSkills !== form.skills) {
        setForm((prev) => ({ ...prev, skills: nextSkills }));
      }
      setSkillDraft('');
    }

    const clientErrors = validateForm();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const payload = {
        rollNumber: form.rollNumber.trim() || undefined,
        degree: form.degree.trim(),
        branch: form.branch.trim(),
        graduationYear: Number(form.graduationYear),
        cgpa: Number(form.cgpa),
        activeBacklogs: form.activeBacklogs === '' ? 0 : Number(form.activeBacklogs),
        skills: nextSkills,
        workAuthorization: form.workAuthorization.trim() || undefined,
        portfolioUrl: form.portfolioUrl.trim() || undefined,
        linkedinUrl: form.linkedinUrl.trim() || undefined,
      };
      await studentApi.updateProfile(payload);
      setDirty(false);
      setSavedNotice('Academic profile saved successfully.');
      toast.success('Academic profile saved', 'Eligibility rules updated.');
    } catch (err) {
      if (Array.isArray(err.details) && err.details.length > 0) {
        const mapped = {};
        err.details.forEach((d) => {
          if (d?.field && d?.message) mapped[d.field] = d.message;
        });
        if (Object.keys(mapped).length > 0) {
          setFieldErrors(mapped);
        }
      }
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton variant="page" />;

  const impactRows = [
    {
      label: 'Degree',
      value: form.degree.trim() || null,
      required: true,
    },
    {
      label: 'Branch / Major',
      value: form.branch.trim() || null,
      required: true,
    },
    {
      label: 'Graduation Year',
      value: form.graduationYear || null,
      required: true,
    },
    {
      label: 'CGPA',
      value: form.cgpa !== '' ? `${Number(form.cgpa).toFixed(2)} / 10` : null,
      required: true,
    },
    {
      label: 'Active Backlogs',
      value: form.activeBacklogs !== '' ? form.activeBacklogs : '0',
      required: true,
    },
    {
      label: 'Skills Indexed',
      value: form.skills.length > 0 ? `${form.skills.length} skills` : null,
      required: false,
    },
    {
      label: 'Work Authorization',
      value: form.workAuthorization.trim() || null,
      required: false,
    },
  ];

  const missingRequiredCount = impactRows.filter((r) => r.required && !r.value).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Academic Profile"
        subtitle="Used for deterministic job eligibility checks (degree, branch, CGPA, backlogs, and required skills)."
        badge={
          dirty ? (
            <StatusBadge status="pending" label="Unsaved Changes" />
          ) : (
            <StatusBadge status="verified" label="Layer 1 Synced" />
          )
        }
      />

      {error && <ErrorBanner message={error.message} details={error.details} />}
      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-800/70 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Academic Profile Form (8 cols) */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 lg:col-span-8"
        >
          {/* Section 1: Academic Standing */}
          <section className="rounded-xl border border-[#292938] bg-[#181821] p-6">
            <h2 className="border-b border-[#292938] pb-3 text-base font-semibold text-[#F4F4F8]">
              1. Academic Standing
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="rollNumber"
                label="Roll Number"
                hint="Optional university identifier"
                error={fieldErrors.rollNumber}
              >
                <input
                  type="text"
                  value={form.rollNumber}
                  onChange={(e) => updateField('rollNumber', e.target.value)}
                  className={getFormInputClassName(Boolean(fieldErrors.rollNumber))}
                  placeholder="CS2023001"
                />
              </FormField>

              <FormField
                id="degree"
                label="Degree"
                required
                error={fieldErrors.degree}
              >
                <input
                  type="text"
                  required
                  value={form.degree}
                  onChange={(e) => updateField('degree', e.target.value)}
                  className={getFormInputClassName(Boolean(fieldErrors.degree))}
                  placeholder="B.Tech"
                />
              </FormField>

              <FormField
                id="branch"
                label="Branch / Major"
                required
                error={fieldErrors.branch}
              >
                <input
                  type="text"
                  required
                  value={form.branch}
                  onChange={(e) => updateField('branch', e.target.value)}
                  className={getFormInputClassName(Boolean(fieldErrors.branch))}
                  placeholder="CSE"
                />
              </FormField>

              <FormField
                id="graduationYear"
                label="Graduation Year"
                required
                error={fieldErrors.graduationYear}
              >
                <input
                  type="number"
                  required
                  min={2020}
                  max={2035}
                  value={form.graduationYear}
                  onChange={(e) => updateField('graduationYear', e.target.value)}
                  className={getFormInputClassName(
                    Boolean(fieldErrors.graduationYear),
                    'font-mono'
                  )}
                />
              </FormField>

              <FormField
                id="cgpa"
                label="CGPA (0.00 – 10.00)"
                required
                error={fieldErrors.cgpa}
              >
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  required
                  value={form.cgpa}
                  onChange={(e) => updateField('cgpa', e.target.value)}
                  className={getFormInputClassName(Boolean(fieldErrors.cgpa), 'font-mono')}
                  placeholder="8.40"
                />
              </FormField>

              <FormField
                id="activeBacklogs"
                label="Active Backlogs"
                hint="Enter 0 if none"
                error={fieldErrors.activeBacklogs}
              >
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={form.activeBacklogs}
                  onChange={(e) => updateField('activeBacklogs', e.target.value)}
                  className={getFormInputClassName(
                    Boolean(fieldErrors.activeBacklogs),
                    'font-mono'
                  )}
                />
              </FormField>
            </div>
          </section>

          {/* Section 2: Technical Skills & Work Authorization */}
          <section className="rounded-xl border border-[#292938] bg-[#181821] p-6 space-y-4">
            <h2 className="border-b border-[#292938] pb-3 text-base font-semibold text-[#F4F4F8]">
              2. Technical Skills &amp; Work Authorization
            </h2>

            <FormField
              id="skillInput"
              label="Skills"
              hint="Press Enter or comma to add a skill tag"
              error={fieldErrors.skills}
            >
              {(a11yProps) => (
                <div className="flex gap-2">
                  <input
                    {...a11yProps}
                    type="text"
                    value={skillDraft}
                    onChange={(e) => setSkillDraft(e.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    className={getFormInputClassName(Boolean(fieldErrors.skills))}
                    placeholder="React, Node.js, TypeScript..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (skillDraft.trim()) {
                        addSkillsFromText(skillDraft);
                        setSkillDraft('');
                      }
                    }}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] transition-colors hover:border-[#8275FF] hover:text-[#F4F4F8]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                </div>
              )}
            </FormField>

            <div className="flex flex-wrap gap-2">
              {form.skills.length === 0 ? (
                <span className="text-xs text-[#8E92A4]">No skills added yet.</span>
              ) : (
                form.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#3A3A4E] bg-[#292938] px-2.5 py-1 text-xs font-medium text-[#C5C7D0]"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="rounded p-0.5 text-[#8E92A4] hover:bg-[#0B0B10] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))
              )}
            </div>

            <FormField
              id="workAuthorization"
              label="Work Authorization"
              hint="Optional — used when jobs specify work authorization rules"
              error={fieldErrors.workAuthorization}
            >
              <input
                type="text"
                value={form.workAuthorization}
                onChange={(e) => updateField('workAuthorization', e.target.value)}
                className={getFormInputClassName(Boolean(fieldErrors.workAuthorization))}
                placeholder="Citizen / Permanent Resident / Visa Eligible"
              />
            </FormField>
          </section>

          {/* Section 3: External Links */}
          <section className="rounded-xl border border-[#292938] bg-[#181821] p-6">
            <h2 className="border-b border-[#292938] pb-3 text-base font-semibold text-[#F4F4F8]">
              3. External Links
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="portfolioUrl"
                label="Portfolio URL"
                error={fieldErrors.portfolioUrl}
              >
                <input
                  type="url"
                  value={form.portfolioUrl}
                  onChange={(e) => updateField('portfolioUrl', e.target.value)}
                  className={getFormInputClassName(Boolean(fieldErrors.portfolioUrl))}
                  placeholder="https://portfolio.dev"
                />
              </FormField>

              <FormField
                id="linkedinUrl"
                label="LinkedIn URL"
                error={fieldErrors.linkedinUrl}
              >
                <input
                  type="url"
                  value={form.linkedinUrl}
                  onChange={(e) => updateField('linkedinUrl', e.target.value)}
                  className={getFormInputClassName(Boolean(fieldErrors.linkedinUrl))}
                  placeholder="https://linkedin.com/in/username"
                />
              </FormField>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#292938] pt-4">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center rounded-md bg-[#8275FF] px-5 text-sm font-semibold text-[#0B0B10] transition-colors hover:bg-[#9388FF] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
              >
                {saving ? 'Saving…' : 'Save Academic Profile'}
              </button>
            </div>
          </section>
        </form>

        {/* Right: Sticky Eligibility Impact Summary (4 cols) */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 rounded-xl border border-[#292938] bg-[#181821] p-5 space-y-4">
            <div className="flex items-start gap-3 border-b border-[#292938] pb-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#8275FF]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-[#F4F4F8]">
                  Eligibility Impact Summary
                </h2>
                <p className="mt-0.5 text-xs text-[#8E92A4]">
                  Layer 1 deterministic job gates evaluate these fields directly before AI ranking runs.
                </p>
              </div>
            </div>

            {missingRequiredCount > 0 && (
              <div className="rounded-lg border border-[#FF792F]/40 bg-[#FF792F]/10 p-3 text-xs text-[#FF792F]">
                {missingRequiredCount} required eligibility{' '}
                {missingRequiredCount === 1 ? 'field is' : 'fields are'} missing. Complete them to unlock job eligibility checks.
              </div>
            )}

            <dl className="divide-y divide-[#292938] text-xs">
              {impactRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="flex items-center gap-2 text-[#8E92A4]">
                    {row.required && !row.value && (
                      <span
                        className="h-2 w-2 rounded-full bg-[#FF792F]"
                        title="Required for eligibility"
                        aria-hidden="true"
                      />
                    )}
                    <span>{row.label}</span>
                  </dt>
                  <dd
                    className={
                      row.value
                        ? 'font-mono font-medium text-[#F4F4F8]'
                        : 'text-[#8E92A4]'
                    }
                  >
                    {formatValue(row.value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
