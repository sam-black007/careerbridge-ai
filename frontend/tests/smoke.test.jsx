import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  APPLICATION_STATUSES,
  APPLICATION_TRANSITIONS,
  ERROR_CODES,
  JOB_STATUSES,
  MAX_RESUME_SIZE_BYTES,
  ROLES,
} from '../src/utils/constants';
import {
  formatScore,
  formatValue,
  getAnalysisPayload,
  getStatusMeta,
  parseCommaList,
  validatePdfFile,
} from '../src/utils/formatters';
import { ApiError, normalizeApiError } from '../src/api/apiClient';
import StatusBadge from '../src/components/StatusBadge';
import ErrorBanner from '../src/components/ErrorBanner';
import LoadingSkeleton from '../src/components/LoadingSkeleton';
import DataTable from '../src/components/DataTable';
import AuthShell from '../src/components/AuthShell';
import TelemetryRail from '../src/components/TelemetryRail';

describe('CareerBridge AI Frontend Constants & Helpers', () => {
  it('defines canonical roles, statuses, and transitions', () => {
    expect(ROLES.STUDENT).toBe('student');
    expect(ROLES.RECRUITER).toBe('recruiter');
    expect(ROLES.ADMIN).toBe('admin');
    expect(JOB_STATUSES.OPEN).toBe('open');
    expect(APPLICATION_TRANSITIONS[APPLICATION_STATUSES.APPLIED]).toContain('shortlisted');
    expect(APPLICATION_TRANSITIONS[APPLICATION_STATUSES.OFFERED]).toEqual([]);
  });

  it('formats scores and grounded null values safely', () => {
    expect(formatScore(87.6)).toBe('88%');
    expect(formatScore(null)).toBe('—');
    expect(formatValue(null)).toBe('Not specified');
    expect(formatValue('   ')).toBe('Not specified');
    expect(formatValue('B.Tech')).toBe('B.Tech');
    expect(parseCommaList('React, Node.js , , MongoDB')).toEqual([
      'React',
      'Node.js',
      'MongoDB',
    ]);
  });

  it('maps domain statuses to accessible semantic variants', () => {
    expect(getStatusMeta('eligible')).toEqual({ label: 'Eligible', variant: 'success' });
    expect(getStatusMeta('ineligible')).toEqual({ label: 'Not Eligible', variant: 'danger' });
    expect(getStatusMeta('ai_unavailable')).toEqual({
      label: 'AI Unavailable',
      variant: 'warning',
    });
  });

  it('validates PDF-only resume uploads within 5 MB limit', () => {
    expect(
      validatePdfFile({ name: 'resume.pdf', type: 'application/pdf', size: 1024 })
    ).toEqual({ valid: true, error: null });

    expect(
      validatePdfFile({ name: 'resume.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 1024 }).valid
    ).toBe(false);

    expect(
      validatePdfFile({
        name: 'huge.pdf',
        type: 'application/pdf',
        size: MAX_RESUME_SIZE_BYTES + 1,
      }).valid
    ).toBe(false);
  });

  it('normalizes flat and persisted resume analysis payloads', () => {
    const flat = { summary: 'S', skills: { technical: ['React'], tools: [], soft: [] } };
    expect(getAnalysisPayload(flat).skills.technical).toEqual(['React']);

    const persisted = {
      _id: 'analysis-1',
      status: 'completed',
      extractedData: {
        skills: { technical: ['Node.js'], tools: ['Git'], soft: [] },
        education: [{ degree: 'B.Tech' }],
      },
    };
    const payload = getAnalysisPayload(persisted);
    expect(payload.skills.technical).toEqual(['Node.js']);
    expect(payload.education).toHaveLength(1);

    const arraySkills = { extractedData: { skills: ['React', 'SQL'] } };
    expect(getAnalysisPayload(arraySkills).skills.technical).toEqual(['React', 'SQL']);
    expect(getAnalysisPayload(null)).toBeNull();
  });

  it('normalizes backend error envelopes and network errors into ApiError', () => {
    const netErr = normalizeApiError({ message: 'Network Error' });
    expect(netErr).toBeInstanceOf(ApiError);
    expect(netErr.isNetworkError).toBe(true);
    expect(netErr.status).toBe(0);

    const valErr = normalizeApiError({
      response: {
        status: 400,
        data: {
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: 'Request validation failed.',
            details: [{ field: 'body.cgpa', message: 'CGPA must be between 0.0 and 10.0' }],
            requestId: 'req_123',
          },
        },
      },
    });
    expect(valErr.status).toBe(400);
    expect(valErr.code).toBe('VALIDATION_ERROR');
    expect(valErr.fieldErrors.cgpa).toBe('CGPA must be between 0.0 and 10.0');
    expect(valErr.requestId).toBe('req_123');
  });
});

describe('Core UI Components Smoke Render', () => {
  it('renders StatusBadge, ErrorBanner, LoadingSkeleton, and DataTable cleanly', () => {
    const badgeHtml = renderToStaticMarkup(<StatusBadge status="eligible" />);
    expect(badgeHtml).toContain('Eligible');

    const bannerHtml = renderToStaticMarkup(
      <ErrorBanner variant="warning" title="AI Degraded" message="Fallback active" />
    );
    expect(bannerHtml).toContain('role="alert"');
    expect(bannerHtml).toContain('AI Degraded');

    const skeletonHtml = renderToStaticMarkup(<LoadingSkeleton variant="table" rows={2} />);
    expect(skeletonHtml).toContain('aria-busy="true"');

    const tableHtml = renderToStaticMarkup(
      <DataTable
        columns={[{ key: 'name', header: 'Name' }]}
        data={[{ id: '1', name: 'Software Engineer' }]}
      />
    );
    expect(tableHtml).toContain('<table');
    expect(tableHtml).toContain('Software Engineer');

    const authHtml = renderToStaticMarkup(
      <AuthShell title="Sign in" subtitle="Portal access">
        <form>Auth Form</form>
      </AuthShell>
    );
    expect(authHtml).toContain('CareerBridge AI');
    expect(authHtml).toContain('Deterministic Eligibility First');
    expect(authHtml).toContain('role="switch"');
    expect(authHtml).toContain('Auth Form');

    const railHtml = renderToStaticMarkup(
      <TelemetryRail
        ariaLabel="Metrics"
        items={[
          { label: 'Open Jobs', value: 12, hint: 'Active roles', tone: 'primary' },
          { label: 'Placed', value: 45, tone: 'success' },
        ]}
      />
    );
    expect(railHtml).toContain('Open Jobs');
    expect(railHtml).toContain('12');
    expect(railHtml).toContain('Placed');
    expect(railHtml).toContain('45');
  });
});
