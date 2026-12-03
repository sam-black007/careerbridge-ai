import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { recruiterApi } from '../api/recruiter';
import PageHeader from '../components/PageHeader';
import FormField, { getFormInputClassName } from '../components/FormField';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSkeleton from '../components/LoadingSkeleton';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../components/Toast';

const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-1000', '1000+'];

const INITIAL_FORM = {
  companyName: '',
  companyWebsite: '',
  industry: '',
  companySize: '',
  designation: '',
  phone: '',
  workEmail: '',
  headquartersLocation: '',
  description: '',
};

function validateProfileForm(form) {
  const errors = {};
  const companyName = form.companyName.trim();
  const designation = form.designation.trim();
  const website = form.companyWebsite.trim();
  const workEmail = form.workEmail.trim();
  const phone = form.phone.trim();

  if (companyName.length < 2) {
    errors.companyName = 'Company name must be at least 2 characters.';
  } else if (companyName.length > 150) {
    errors.companyName = 'Company name cannot exceed 150 characters.';
  }

  if (designation.length < 2) {
    errors.designation = 'Designation must be at least 2 characters.';
  } else if (designation.length > 100) {
    errors.designation = 'Designation cannot exceed 100 characters.';
  }

  if (website) {
    try {
      const parsed = new URL(website);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.companyWebsite = 'Website must start with http:// or https://.';
      }
    } catch {
      errors.companyWebsite = 'Enter a valid URL (e.g., https://acme.example.com).';
    }
  }

  if (workEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail)) {
    errors.workEmail = 'Enter a valid work email address.';
  }

  if (phone && phone.length > 20) {
    errors.phone = 'Phone number cannot exceed 20 characters.';
  }

  return errors;
}

function getVerificationBadgeProps(verificationStatus) {
  switch (verificationStatus) {
    case 'verified':
      return {
        status: 'verified',
        label: 'Verified',
        icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />,
      };
    case 'rejected':
      return {
        status: 'rejected',
        label: 'Verification Rejected',
        icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      };
    case 'suspended':
      return {
        status: 'suspended',
        label: 'Suspended',
        icon: <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />,
      };
    default:
      return {
        status: 'pending',
        label: 'Pending Verification',
        icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
      };
  }
}

export default function RecruiterProfilePage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedNotice, setSavedNotice] = useState(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await recruiterApi.getProfile();
      if (data) {
        setProfile(data);
        setForm({
          companyName: data.companyName || '',
          companyWebsite: data.companyWebsite || '',
          industry: data.industry || '',
          companySize: data.companySize || '',
          designation: data.designation || '',
          phone: data.phone || '',
          workEmail: data.workEmail || '',
          headquartersLocation: data.headquartersLocation || '',
          description: data.description || '',
        });
      }
    } catch (err) {
      if (err.status !== 404) setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    const validationErrors = validateProfileForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      const updated = await recruiterApi.updateProfile({
        companyName: form.companyName.trim(),
        companyWebsite: form.companyWebsite.trim() || undefined,
        industry: form.industry.trim() || undefined,
        companySize: form.companySize || undefined,
        designation: form.designation.trim(),
        phone: form.phone.trim() || undefined,
        workEmail: form.workEmail.trim() || undefined,
        headquartersLocation: form.headquartersLocation.trim() || undefined,
        description: form.description.trim() || undefined,
      });
      setProfile(updated);
      setSavedNotice('Company profile saved successfully.');
      toast.success('Profile saved', 'Your organization details have been updated.');
    } catch (err) {
      setError(err);
      toast.error('Failed to save profile', err.message || 'Please check your inputs.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton variant="page" />;

  const verificationStatus = profile?.verificationStatus || 'pending';
  const badgeProps = getVerificationBadgeProps(verificationStatus);

  const checklist = [
    {
      label: 'Company Name provided',
      done: form.companyName.trim().length >= 2,
    },
    {
      label: 'Recruiter Designation set',
      done: form.designation.trim().length >= 2,
    },
    {
      label: 'Company Website added',
      done: form.companyWebsite.trim().length > 0 && !fieldErrors.companyWebsite,
    },
    {
      label: 'Placement Cell Verification',
      done: verificationStatus === 'verified',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Company Profile"
        subtitle="Manage your organization details visible to students and the placement cell."
        badge={
          <StatusBadge
            status={badgeProps.status}
            label={badgeProps.label}
            icon={badgeProps.icon}
            size="md"
          />
        }
        actions={
          <Link
            to="/recruiter/jobs"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#292938] bg-[#181821] px-4 text-sm font-medium text-[#C5C7D0] transition-colors duration-150 hover:bg-[#292938] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
          >
            View Job Postings
          </Link>
        }
      />

      {verificationStatus === 'rejected' && (
        <ErrorBanner
          variant="error"
          title="Verification Rejected"
          message={
            profile?.rejectionReason
              ? `Placement Cell feedback: ${profile.rejectionReason}`
              : 'Your organization verification was rejected. Please review and update your details.'
          }
        />
      )}

      {verificationStatus === 'suspended' && (
        <ErrorBanner
          variant="error"
          title="Account Suspended"
          message="Your recruiter account is currently suspended by the Placement Cell. Job publishing is disabled."
        />
      )}

      {verificationStatus === 'pending' && (
        <ErrorBanner
          variant="warning"
          title="Verification Pending"
          message="Your organization is awaiting Placement Cell verification. You can save job drafts now and publish once verified."
        />
      )}

      {error && <ErrorBanner message={error.message} details={error.details} />}

      {savedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-emerald-800/70 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-lg border border-[#292938] bg-[#181821] p-6 lg:col-span-2"
        >
          <div className="border-b border-[#292938] pb-3">
            <h2 className="text-base font-semibold text-[#F4F4F8]">
              Organization Details
            </h2>
            <p className="mt-0.5 text-xs text-[#8E92A4]">
              Required fields are marked with an asterisk (*).
            </p>
          </div>

          <FormField
            id="companyName"
            label="Company Name"
            required
            error={fieldErrors.companyName}
          >
            {(a11yProps) => (
              <input
                {...a11yProps}
                type="text"
                value={form.companyName}
                onChange={(e) => updateField('companyName', e.target.value)}
                placeholder="Acme Technologies"
                className={getFormInputClassName(Boolean(fieldErrors.companyName))}
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="designation"
              label="Your Designation"
              required
              error={fieldErrors.designation}
            >
              {(a11yProps) => (
                <input
                  {...a11yProps}
                  type="text"
                  value={form.designation}
                  onChange={(e) => updateField('designation', e.target.value)}
                  placeholder="University Recruiting Lead"
                  className={getFormInputClassName(Boolean(fieldErrors.designation))}
                />
              )}
            </FormField>

            <FormField id="industry" label="Industry" error={fieldErrors.industry}>
              {(a11yProps) => (
                <input
                  {...a11yProps}
                  type="text"
                  value={form.industry}
                  onChange={(e) => updateField('industry', e.target.value)}
                  placeholder="Software & Cloud"
                  className={getFormInputClassName(Boolean(fieldErrors.industry))}
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="companyWebsite"
              label="Company Website"
              hint="Include https:// or http://"
              error={fieldErrors.companyWebsite}
            >
              {(a11yProps) => (
                <input
                  {...a11yProps}
                  type="url"
                  value={form.companyWebsite}
                  onChange={(e) => updateField('companyWebsite', e.target.value)}
                  placeholder="https://acme.example.com"
                  className={getFormInputClassName(Boolean(fieldErrors.companyWebsite))}
                />
              )}
            </FormField>

            <FormField id="companySize" label="Company Size">
              {(a11yProps) => (
                <select
                  {...a11yProps}
                  value={form.companySize}
                  onChange={(e) => updateField('companySize', e.target.value)}
                  className={getFormInputClassName(false)}
                >
                  <option value="">Select size</option>
                  {COMPANY_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size} employees
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="workEmail" label="Work Email" error={fieldErrors.workEmail}>
              {(a11yProps) => (
                <input
                  {...a11yProps}
                  type="email"
                  value={form.workEmail}
                  onChange={(e) => updateField('workEmail', e.target.value)}
                  placeholder="talent@acme.example.com"
                  className={getFormInputClassName(Boolean(fieldErrors.workEmail))}
                />
              )}
            </FormField>

            <FormField id="phone" label="Contact Phone" error={fieldErrors.phone}>
              {(a11yProps) => (
                <input
                  {...a11yProps}
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className={getFormInputClassName(Boolean(fieldErrors.phone))}
                />
              )}
            </FormField>
          </div>

          <FormField id="headquartersLocation" label="Headquarters Location">
            {(a11yProps) => (
              <input
                {...a11yProps}
                type="text"
                value={form.headquartersLocation}
                onChange={(e) => updateField('headquartersLocation', e.target.value)}
                placeholder="Bengaluru, India"
                className={getFormInputClassName(false)}
              />
            )}
          </FormField>

          <FormField id="description" label="About Organization">
            {(a11yProps) => (
              <textarea
                {...a11yProps}
                rows={4}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Share your engineering culture, mission, and campus hiring focus."
                className={`${getFormInputClassName(false)} h-auto py-2.5`}
              />
            )}
          </FormField>

          <div className="flex justify-end border-t border-[#292938] pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#8275FF] px-5 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#9388FF] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              {saving && (
                <Loader2
                  className="h-4 w-4 motion-safe:animate-spin"
                  aria-hidden="true"
                />
              )}
              <span>{saving ? 'Saving…' : 'Save Profile'}</span>
            </button>
          </div>
        </form>

        <aside className="space-y-4 lg:col-span-1">
          <div className="rounded-lg border border-[#292938] bg-[#181821] p-6">
            <div className="flex items-center gap-2 border-b border-[#292938] pb-3">
              <Building2 className="h-4 w-4 text-[#8275FF]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#F4F4F8]">
                Verification Readiness
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#C5C7D0]">
              The Placement Cell verifies recruiter organizations before public job
              postings go live to students. Draft jobs can still be prepared at any
              time.
            </p>

            <ul className="mt-4 space-y-2.5">
              {checklist.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-md border border-[#292938] bg-[#0B0B10] px-3 py-2 text-xs"
                >
                  {item.done ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className="h-4 w-4 shrink-0 text-[#FF792F]"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={item.done ? 'text-[#F4F4F8]' : 'text-[#8E92A4]'}
                  >
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
