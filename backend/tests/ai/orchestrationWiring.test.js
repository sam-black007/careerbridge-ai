import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AIUnavailableError,
  AIRateLimitError,
  AIValidationError,
} from '../../src/services/ai/errors.js';
import { MockAIProvider } from '../../src/services/ai/index.js';
import {
  AiUnavailableError,
  AiRateLimitError,
  AiValidationError,
  ForbiddenError,
} from '../../src/utils/errors.js';

const mockAnalyzeResume = vi.fn();
const mockMatchJob = vi.fn();
const mockAnalyzeSkillGap = vi.fn();

vi.mock('../../src/services/ai/index.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    analyzeResume: (...args) => mockAnalyzeResume(...args),
    matchJob: (...args) => mockMatchJob(...args),
    analyzeSkillGap: (...args) => mockAnalyzeSkillGap(...args),
  };
});

vi.mock('../../src/models/Resume.model.js', () => ({
  Resume: {
    findOne: vi.fn(),
  },
}));

vi.mock('../../src/models/ResumeAnalysis.model.js', () => ({
  ResumeAnalysis: {
    findOneAndUpdate: vi.fn(),
  },
}));

vi.mock('../../src/models/StudentProfile.model.js', () => ({
  StudentProfile: {
    findOne: vi.fn(),
  },
}));

vi.mock('../../src/models/Job.model.js', () => ({
  Job: {
    findById: vi.fn(),
    findOne: vi.fn(),
  },
}));

vi.mock('../../src/models/JobMatch.model.js', () => ({
  JobMatch: {
    findOneAndUpdate: vi.fn(),
  },
}));

vi.mock('../../src/models/Application.model.js', () => ({
  Application: {
    findOne: vi.fn(),
    exists: vi.fn(),
    updateOne: vi.fn().mockResolvedValue({ acknowledged: true }),
  },
}));

import { Resume } from '../../src/models/Resume.model.js';
import { ResumeAnalysis } from '../../src/models/ResumeAnalysis.model.js';
import { StudentProfile } from '../../src/models/StudentProfile.model.js';
import { Job } from '../../src/models/Job.model.js';
import { JobMatch } from '../../src/models/JobMatch.model.js';
import { Application } from '../../src/models/Application.model.js';
import {
  analyzeResume,
  matchJob,
  analyzeSkillGap,
} from '../../src/services/aiOrchestration.service.js';

describe('AI Orchestration <-> AI Module Wiring & Error Mapping', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Resume.findOne.mockResolvedValue({
      _id: 'res_1',
      studentId: 'stu_1',
      extractedText: 'Sample B.Tech CSE resume text with JavaScript and Node.js.',
    });
    ResumeAnalysis.findOneAndUpdate.mockResolvedValue({ _id: 'ana_1' });
    const studentData = {
      userId: 'stu_1',
      degree: 'B.Tech',
      branch: 'CSE',
      graduationYear: 2027,
      cgpa: 8.5,
      activeBacklogs: 0,
      skills: ['javascript', 'node.js'],
      age: 21,
    };
    StudentProfile.findOne.mockResolvedValue({
      ...studentData,
      toObject: () => studentData,
    });
    const jobDoc = {
      _id: 'job_1',
      status: 'open',
      moderationStatus: 'approved',
      eligibility: {
        minCgpa: 7.0,
        allowedBranches: ['CSE'],
        allowedDegrees: ['B.Tech'],
        graduationYears: [2027],
        requiredSkills: ['javascript'],
        maxBacklogs: 0,
      },
      toObject: () => ({
        _id: 'job_1',
        title: 'Backend Intern',
        requiredSkills: ['javascript'],
      }),
    };
    Job.findById.mockResolvedValue(jobDoc);
    Job.findOne.mockResolvedValue(jobDoc);
    JobMatch.findOneAndUpdate.mockResolvedValue({});
  });

  it('completes analyzeResume using MockAIProvider output', async () => {
    const provider = new MockAIProvider();
    expect(provider).toBeDefined();
    mockAnalyzeResume.mockResolvedValue({
      skills: ['JavaScript', 'Node.js'],
      education: [],
      experience: [],
      projects: [],
      certifications: [],
      summary: 'Mock summary',
      modelName: 'mock-model',
      promptVersion: 'v1',
    });

    const out = await analyzeResume('stu_1', 'res_1');
    expect(out.analysisStatus).toBe('completed');
    expect(out.analysisId).toBe('ana_1');
    expect(ResumeAnalysis.findOneAndUpdate).toHaveBeenCalledWith(
      { resumeId: 'res_1' },
      expect.objectContaining({ status: 'completed', errorMessage: null }),
      { upsert: true, new: true }
    );
  });

  it('maps AIUnavailableError -> AiUnavailableError (503) and records ai_unavailable', async () => {
    mockAnalyzeResume.mockRejectedValue(new AIUnavailableError('GEMINI_API_KEY is not configured.'));

    await expect(analyzeResume('stu_1', 'res_1')).rejects.toBeInstanceOf(AiUnavailableError);
    expect(ResumeAnalysis.findOneAndUpdate).toHaveBeenCalledWith(
      { resumeId: 'res_1' },
      expect.objectContaining({ status: 'ai_unavailable' }),
      { upsert: true, new: true }
    );
  });

  it('maps AIRateLimitError -> AiRateLimitError (429)', async () => {
    mockAnalyzeResume.mockRejectedValue(new AIRateLimitError('Rate limited'));

    await expect(analyzeResume('stu_1', 'res_1')).rejects.toBeInstanceOf(AiRateLimitError);
  });

  it('maps AIValidationError -> AiValidationError (502) and records schema_failed', async () => {
    mockAnalyzeResume.mockRejectedValue(new AIValidationError('Schema mismatch'));

    await expect(analyzeResume('stu_1', 'res_1')).rejects.toBeInstanceOf(AiValidationError);
    expect(ResumeAnalysis.findOneAndUpdate).toHaveBeenCalledWith(
      { resumeId: 'res_1' },
      expect.objectContaining({ status: 'schema_failed' }),
      { upsert: true, new: true }
    );
  });

  it('degrades matchJob gracefully when aiModule.matchJob fails', async () => {
    mockMatchJob.mockRejectedValue(new AIUnavailableError('No key'));

    const res = await matchJob({ userId: 'stu_1', role: 'student' }, 'job_1');
    expect(res.eligibility.isEligible).toBe(true);
    expect(res.ranking.scoringStatus).toBe('ai_unavailable');
    expect(res.ranking.overallScore).toBeNull();
  });

  it('maps AIUnavailableError in analyzeSkillGap to AiUnavailableError (503)', async () => {
    mockAnalyzeSkillGap.mockRejectedValue(new AIUnavailableError('No key'));

    await expect(
      analyzeSkillGap({ userId: 'stu_1', role: 'student' }, 'job_1')
    ).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it('rejects matchJob for student when job is draft or unapproved (403)', async () => {
    Job.findOne.mockResolvedValueOnce({
      _id: 'job_draft',
      status: 'draft',
      moderationStatus: 'approved',
    });
    await expect(matchJob({ id: 'stu_1', role: 'student' }, 'job_draft')).rejects.toMatchObject({
      name: 'ForbiddenError',
      statusCode: 403,
    });

    Job.findOne.mockResolvedValueOnce({
      _id: 'job_pending',
      status: 'open',
      moderationStatus: 'pending_review',
    });
    await expect(matchJob({ id: 'stu_1', role: 'student' }, 'job_pending')).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });

  it('enforces applicant and submitted resumeId checks for recruiter matchJob (403)', async () => {
    Job.findOne.mockResolvedValue({
      _id: 'job_1',
      recruiterId: 'rec_1',
      status: 'open',
      moderationStatus: 'approved',
      eligibility: {
        minCgpa: 7.0,
        allowedBranches: ['CSE'],
        allowedDegrees: ['B.Tech'],
        graduationYears: [2027],
        requiredSkills: ['javascript'],
        maxBacklogs: 0,
      },
      toObject: () => ({ _id: 'job_1', title: 'Backend Intern' }),
    });

    Application.findOne.mockReturnValueOnce({
      select: () => ({ lean: () => Promise.resolve(null) }),
    });
    await expect(
      matchJob({ id: 'rec_1', role: 'recruiter' }, 'job_1', { studentId: 'stu_1' })
    ).rejects.toBeInstanceOf(ForbiddenError);

    Application.findOne.mockReturnValueOnce({
      select: () => ({ lean: () => Promise.resolve({ _id: 'app_1', resumeId: 'res_1' }) }),
    });
    await expect(
      matchJob({ id: 'rec_1', role: 'recruiter' }, 'job_1', {
        studentId: 'stu_1',
        resumeId: 'res_other',
      })
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('rejects analyzeSkillGap when job is draft or unapproved (403)', async () => {
    Job.findOne.mockResolvedValueOnce({
      _id: 'job_draft',
      status: 'draft',
      moderationStatus: 'approved',
    });
    await expect(analyzeSkillGap('stu_1', { jobId: 'job_draft' })).rejects.toMatchObject({
      name: 'ForbiddenError',
      statusCode: 403,
    });

    Job.findOne.mockResolvedValueOnce({
      _id: 'job_pending',
      status: 'open',
      moderationStatus: 'pending_review',
    });
    await expect(analyzeSkillGap('stu_1', { jobId: 'job_pending' })).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });
});
