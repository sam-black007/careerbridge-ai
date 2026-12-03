export const ROLES = Object.freeze({
  STUDENT: 'student',
  RECRUITER: 'recruiter',
  ADMIN: 'admin',
});

export const JOB_STATUSES = Object.freeze({
  DRAFT: 'draft',
  OPEN: 'open',
  PAUSED: 'paused',
  CLOSED: 'closed',
  FILLED: 'filled',
});

export const MODERATION_STATUSES = Object.freeze({
  PENDING_REVIEW: 'pending_review',
  APPROVED: 'approved',
  FLAGGED: 'flagged',
  REMOVED: 'removed',
});

export const APPLICATION_STATUSES = Object.freeze({
  APPLIED: 'applied',
  SHORTLISTED: 'shortlisted',
  INTERVIEW: 'interview',
  OFFERED: 'offered',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
});

export const APPLICATION_TRANSITIONS = Object.freeze({
  applied: ['shortlisted', 'rejected', 'withdrawn'],
  shortlisted: ['interview', 'rejected', 'withdrawn'],
  interview: ['offered', 'rejected', 'withdrawn'],
  offered: [],
  rejected: [],
  withdrawn: [],
});

export const ERROR_CODES = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  PDF_EXTRACTION_FAILED: 'PDF_EXTRACTION_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  UNPROCESSABLE_ENTITY: 'UNPROCESSABLE_ENTITY',
  RATE_LIMITED: 'RATE_LIMITED',
  AI_RATE_LIMITED: 'AI_RATE_LIMITED',
  AI_UNAVAILABLE: 'AI_UNAVAILABLE',
  AI_VALIDATION_ERROR: 'AI_VALIDATION_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
});

export const PAGINATION_DEFAULTS = Object.freeze({
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
});

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_RESUME_MIME = 'application/pdf';

export const AI_DEGRADED_CODES = new Set([
  ERROR_CODES.AI_UNAVAILABLE,
  ERROR_CODES.AI_RATE_LIMITED,
  ERROR_CODES.AI_VALIDATION_ERROR,
]);

export const ROLE_HOME_PATHS = Object.freeze({
  student: '/student/dashboard',
  recruiter: '/recruiter/dashboard',
  admin: '/admin/dashboard',
});
