import { ALLOWED_RESUME_MIME, MAX_RESUME_SIZE_BYTES } from './constants';

export function formatDate(value) {
  if (!value) return 'Not specified';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatScore(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return '—';
  }
  return `${Math.round(Number(score))}%`;
}

export function formatValue(value, fallback = 'Not specified') {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string' && value.trim() === '') return fallback;
  return String(value);
}

const STATUS_META_MAP = {
  open: { label: 'Open', variant: 'success' },
  approved: { label: 'Approved', variant: 'success' },
  shortlisted: { label: 'Shortlisted', variant: 'success' },
  offered: { label: 'Offered', variant: 'success' },
  completed: { label: 'Completed', variant: 'success' },
  extracted: { label: 'Extracted', variant: 'info' },
  eligible: { label: 'Eligible', variant: 'success' },
  verified: { label: 'Verified', variant: 'success' },
  active: { label: 'Active', variant: 'success' },
  filled: { label: 'Filled', variant: 'success' },

  interview: { label: 'Interview', variant: 'warning' },
  pending: { label: 'Pending', variant: 'warning' },
  pending_review: { label: 'Pending Review', variant: 'warning' },
  paused: { label: 'Paused', variant: 'warning' },
  flagged: { label: 'Flagged', variant: 'warning' },
  ai_unavailable: { label: 'AI Unavailable', variant: 'warning' },

  applied: { label: 'Applied', variant: 'info' },
  draft: { label: 'Draft', variant: 'info' },

  rejected: { label: 'Rejected', variant: 'danger' },
  closed: { label: 'Closed', variant: 'danger' },
  removed: { label: 'Removed', variant: 'danger' },
  failed: { label: 'Failed', variant: 'danger' },
  ineligible: { label: 'Not Eligible', variant: 'danger' },
  suspended: { label: 'Suspended', variant: 'danger' },

  withdrawn: { label: 'Withdrawn', variant: 'neutral' },
  skipped_ineligible: { label: 'Skipped (Ineligible)', variant: 'neutral' },
};

export function getStatusMeta(status) {
  if (!status) return { label: 'Unknown', variant: 'neutral' };
  const key = String(status).toLowerCase();
  return (
    STATUS_META_MAP[key] || {
      label: String(status).replace(/_/g, ' '),
      variant: 'neutral',
    }
  );
}

export function validatePdfFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select a PDF file to upload.' };
  }
  const name = (file.name || '').toLowerCase();
  const isPdfMime = file.type === ALLOWED_RESUME_MIME;
  const isPdfExt = name.endsWith('.pdf');
  if (!isPdfMime && !isPdfExt) {
    return { valid: false, error: 'Only PDF (.pdf) files are accepted.' };
  }
  if (file.type && !isPdfMime) {
    return { valid: false, error: 'Invalid file type. Only application/pdf is allowed.' };
  }
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return { valid: false, error: 'File exceeds the maximum allowed size of 5 MB.' };
  }
  return { valid: true, error: null };
}

export function parseCommaList(text) {
  if (!text) return [];
  return String(text)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function extractEntityId(val) {
  return val?._id || val?.id || (typeof val === 'string' ? val : null);
}

export function getApplicationJobTitle(app) {
  return app?.job?.title || app?.jobId?.title || app?.jobTitle || 'Untitled Role';
}

export function getApplicationCompany(app) {
  return app?.job?.companyName || app?.jobId?.companyName || app?.companyName || 'Campus Partner';
}

export function getApplicationScore(app) {
  return app?.matchScore ?? app?.match?.overallScore ?? app?.ranking?.overallScore ?? null;
}

/**
 * Resume analysis payloads arrive in two shapes:
 * - analyze response: flat { summary, skills, education, ... }
 * - persisted analysis document: { extractedData: { summary, skills, ... } }
 * Normalize to the flat AI_OUTPUT_CONTRACT shape and accept array-shaped skills.
 */
export function getAnalysisPayload(analysis) {
  const payload = analysis?.extractedData || analysis?.extracted || analysis;
  if (!payload) return null;
  const skills = payload.skills;
  return {
    ...payload,
    skills: Array.isArray(skills) ? { technical: skills, tools: [], soft: [] } : skills,
  };
}

export function buildCumulativeFunnelStages(statusCounts = {}) {
  const toCount = (n) => Math.max(0, Number(n) || 0);
  const offered = toCount(statusCounts?.offered);
  const interview = toCount(statusCounts?.interview) + offered;
  const shortlisted = toCount(statusCounts?.shortlisted) + interview;
  const applied =
    toCount(statusCounts?.applied) +
    shortlisted +
    toCount(statusCounts?.rejected) +
    toCount(statusCounts?.withdrawn);

  return [
    { key: 'applied', label: 'Applied', count: applied },
    { key: 'shortlisted', label: 'Shortlisted', count: shortlisted },
    { key: 'interview', label: 'Interview', count: interview },
    { key: 'offered', label: 'Offered', count: offered },
  ];
}
