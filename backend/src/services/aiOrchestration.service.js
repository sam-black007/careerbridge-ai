import { JOB_STATUSES, MODERATION_STATUSES, ROLES } from '../../../shared/constants.js';
import { Application } from '../models/Application.model.js';
import { Job } from '../models/Job.model.js';
import { JobMatch } from '../models/JobMatch.model.js';
import { Resume } from '../models/Resume.model.js';
import { ResumeAnalysis } from '../models/ResumeAnalysis.model.js';
import { StudentProfile } from '../models/StudentProfile.model.js';
import {
  AiRateLimitError,
  AiUnavailableError,
  AiValidationError,
  ForbiddenError,
  NotFoundError,
  UnprocessableEntityError,
} from '../utils/errors.js';

function mapAiServiceError(err) {
  if (err?.code === 'AI_RATE_LIMITED') {
    return new AiRateLimitError(err.message || 'AI service rate limit exceeded. Please try again later.');
  }
  if (err?.code === 'AI_VALIDATION_ERROR') {
    return new AiValidationError(err.message || 'AI response failed schema validation.');
  }
  if (err?.code === 'AI_UNAVAILABLE' || err?.name === 'AIServiceError' || err?.name === 'AIUnavailableError') {
    return new AiUnavailableError(err.message || 'AI service is currently unavailable.');
  }
  return err;
}
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { evaluateEligibility } from './job.service.js';

const PROTECTED_ATTRIBUTE_KEYS = new Set([
  'age',
  'dateOfBirth',
  'dob',
  'gender',
  'sex',
  'race',
  'ethnicity',
  'religion',
  'nationality',
  'maritalStatus',
  'caste',
  'photo',
  'profilePicture',
]);

export function stripProtectedAttributes(input) {
  if (!input || typeof input !== 'object') return input;
  if (Array.isArray(input)) return input.map(stripProtectedAttributes);
  // Keep non-plain values (ObjectId, Date, Buffer) intact — recursing into them
  // corrupts ids into "[object Object]" and dates into "{}".
  const proto = Object.getPrototypeOf(input);
  if (proto !== Object.prototype && proto !== null) return input;

  const clean = {};
  for (const [key, value] of Object.entries(input)) {
    if (PROTECTED_ATTRIBUTE_KEYS.has(key)) {
      continue;
    }
    clean[key] = value && typeof value === 'object' ? stripProtectedAttributes(value) : value;
  }
  return clean;
}

async function loadAiModule() {
  try {
    return await import('./ai/index.js');
  } catch {
    return null;
  }
}

export async function analyzeResume(studentId, resumeId) {
  const resume = await Resume.findOne({ _id: resumeId, isDeleted: false });
  if (!resume) {
    throw new NotFoundError('Resume not found.');
  }

  if (String(resume.studentId) !== String(studentId)) {
    throw new ForbiddenError('You do not have permission to analyze this resume.');
  }

  if (!resume.extractedText || resume.extractedText.trim().length < 50) {
    throw new UnprocessableEntityError(
      'Resume has no extractable text available for AI analysis.'
    );
  }

  const aiModule = await loadAiModule();
  if (!aiModule || typeof aiModule.analyzeResume !== 'function') {
    await ResumeAnalysis.findOneAndUpdate(
      { resumeId: resume._id },
      {
        resumeId: resume._id,
        studentId,
        status: 'ai_unavailable',
        errorMessage: 'AI service module is not configured or unavailable.',
      },
      { upsert: true, new: true }
    );
    throw new AiUnavailableError('AI resume analysis service is currently unavailable.');
  }

  let result;
  try {
    result = await aiModule.analyzeResume({
      resumeText: resume.extractedText,
    });
  } catch (err) {
    const mappedErr = mapAiServiceError(err);
    const failureStatus = mappedErr instanceof AiValidationError ? 'schema_failed' : 'ai_unavailable';
    await ResumeAnalysis.findOneAndUpdate(
      { resumeId: resume._id },
      {
        resumeId: resume._id,
        studentId,
        status: failureStatus,
        errorMessage: mappedErr?.message || 'AI resume analysis failed.',
        analyzedAt: new Date(),
      },
      { upsert: true, new: true }
    );
    throw mappedErr;
  }

  const analysis = await ResumeAnalysis.findOneAndUpdate(
    { resumeId: resume._id },
    {
      resumeId: resume._id,
      studentId,
      status: 'completed',
      extractedData: result,
      modelName: result.modelName || null,
      promptVersion: result.promptVersion || null,
      errorMessage: null,
      analyzedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  return {
    ...result,
    analysisId: String(analysis._id),
    analysisStatus: 'completed',
  };
}

export async function listResumeAnalyses(studentId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { studentId };

  const [items, total] = await Promise.all([
    ResumeAnalysis.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ResumeAnalysis.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getResumeAnalysisById(requester, analysisId) {
  const analysis = await ResumeAnalysis.findById(analysisId).lean();
  if (!analysis) {
    throw new NotFoundError('Resume analysis not found.');
  }

  if (
    requester.role !== ROLES.ADMIN &&
    String(analysis.studentId) !== String(requester.id)
  ) {
    throw new ForbiddenError('You do not have permission to view this resume analysis.');
  }

  return analysis;
}

/**
 * The Job model stores hard gates under `eligibility`, but the AI layer reads them
 * top-level (requiredSkills, minCgpa, ...). Flatten them so prompts and deterministic
 * skill diffing see the real job requirements.
 */
function prepareJobForAi(job) {
  const sanitized = stripProtectedAttributes(job.toObject());
  const eligibility = job.eligibility ?? {};

  return {
    ...sanitized,
    minCgpa: eligibility.minCgpa ?? 0,
    maxBacklogs: eligibility.maxBacklogs ?? null,
    allowedBranches: eligibility.allowedBranches ?? [],
    allowedDegrees: eligibility.allowedDegrees ?? [],
    graduationYears: eligibility.graduationYears ?? [],
    requiredSkills: eligibility.requiredSkills ?? [],
  };
}

async function persistMatchSnapshot(jobId, studentId, eligibility, ranking) {
  await Application.updateOne(
    { jobId, studentId, isDeleted: false },
    {
      $set: {
        matchScoreSnapshot: ranking.overallScore ?? null,
        'eligibilitySnapshot.isEligible': eligibility.isEligible,
        'eligibilitySnapshot.checkedAt': eligibility.checkedAt,
      },
    }
  );
}

export async function matchJob(requester, jobId, { studentId: targetStudentId, resumeId } = {}) {
  const job = await Job.findOne({ _id: jobId, isDeleted: false });
  if (!job) {
    throw new NotFoundError('Job not found.');
  }

  let studentId = requester.id;
  if (requester.role !== ROLES.RECRUITER && requester.role !== ROLES.ADMIN) {
    if (job.status !== JOB_STATUSES.OPEN || job.moderationStatus !== MODERATION_STATUSES.APPROVED) {
      throw new ForbiddenError('Matching is only available for open, approved jobs.');
    }
  }
  if (requester.role === ROLES.RECRUITER) {
    if (String(job.recruiterId) !== String(requester.id)) {
      throw new ForbiddenError('You can only run matching for your own job postings.');
    }
    if (!targetStudentId) {
      throw new UnprocessableEntityError('studentId is required when recruiter requests job match.');
    }
    const application = await Application.findOne({
      jobId: job._id,
      studentId: targetStudentId,
      isDeleted: false,
    })
      .select('resumeId')
      .lean();
    if (!application) {
      throw new ForbiddenError('Recruiter can only match applicants for this job.');
    }
    if (
      resumeId &&
      application.resumeId &&
      String(resumeId) !== String(application.resumeId)
    ) {
      throw new ForbiddenError('Recruiter can only match the resume submitted with this application.');
    }
    studentId = targetStudentId;
  }

  const studentProfile = await StudentProfile.findOne({ userId: studentId, isDeleted: false });
  if (!studentProfile) {
    throw new NotFoundError('Student profile not found.');
  }

  const resume = resumeId
    ? await Resume.findOne({ _id: resumeId, studentId, isDeleted: false })
    : (await Resume.findOne({ studentId, isPrimary: true, isDeleted: false })) ||
      (await Resume.findOne({ studentId, isDeleted: false }).sort({ version: -1 }));

  const eligibility = evaluateEligibility(studentProfile, job);

  if (!eligibility.isEligible) {
    const ranking = {
      overallScore: null,
      breakdown: {
        skillRelevance: null,
        projectRelevance: null,
        experienceRelevance: null,
        educationRelevance: null,
      },
      matchedSkills: [],
      missingRequiredSkills: eligibility.gateChecks?.requiredSkills?.missing || [],
      explanation: 'Candidate does not meet mandatory eligibility criteria; AI ranking score skipped.',
      scoringStatus: 'skipped_ineligible',
      computedAt: new Date(),
    };

    await JobMatch.findOneAndUpdate(
      { jobId: job._id, studentId },
      {
        studentId,
        jobId: job._id,
        resumeId: resume?._id || null,
        eligibility,
        ranking,
        isStale: false,
      },
      { upsert: true, new: true }
    );
    await persistMatchSnapshot(job._id, studentId, eligibility, ranking);

    return { eligibility, ranking };
  }

  const aiModule = await loadAiModule();
  if (!aiModule || typeof aiModule.matchJob !== 'function') {
    const ranking = {
      overallScore: null,
      breakdown: {
        skillRelevance: null,
        projectRelevance: null,
        experienceRelevance: null,
        educationRelevance: null,
      },
      matchedSkills: [],
      missingRequiredSkills: [],
      explanation: 'AI ranking service is currently unavailable; deterministic eligibility passed.',
      scoringStatus: 'ai_unavailable',
      computedAt: new Date(),
    };

    await JobMatch.findOneAndUpdate(
      { jobId: job._id, studentId },
      {
        studentId,
        jobId: job._id,
        resumeId: resume?._id || null,
        eligibility,
        ranking,
        isStale: false,
      },
      { upsert: true, new: true }
    );
    await persistMatchSnapshot(job._id, studentId, eligibility, ranking);

    return { eligibility, ranking };
  }

  const sanitizedStudent = stripProtectedAttributes(studentProfile.toObject());
  const sanitizedJob = stripProtectedAttributes(job.toObject());
  let ranking;
  try {
    const aiRanking = await aiModule.matchJob({
      studentProfile: sanitizedStudent,
      resumeText: resume?.extractedText || '',
      job: sanitizedJob,
      eligibility,
    });
    ranking = {
      ...aiRanking,
      scoringStatus: 'completed',
    };
  } catch {
    ranking = {
      overallScore: null,
      skillMatchScore: null,
      experienceMatchScore: null,
      academicMatchScore: null,
      matchedSkills: [],
      missingSkills: [],
      explanation: null,
      scoringStatus: 'ai_unavailable',
    };
  }

  await JobMatch.findOneAndUpdate(
    { jobId: job._id, studentId },
    {
      studentId,
      jobId: job._id,
      resumeId: resume?._id || null,
      eligibility,
      ranking: {
        ...ranking,
        computedAt: new Date(),
      },
      isStale: false,
    },
    { upsert: true, new: true }
  );
  await persistMatchSnapshot(job._id, studentId, eligibility, ranking);

  return {
    eligibility,
    ranking,
  };
}

export async function getJobRecommendations(studentId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { studentId };

  if (query.eligibleOnly === true || query.eligibleOnly === 'true') {
    filter['eligibility.isEligible'] = true;
  }

  const [items, total] = await Promise.all([
    JobMatch.find(filter)
      .sort({ 'eligibility.isEligible': -1, 'ranking.overallScore': -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('jobId', 'title companyName location jobType workMode packageLpa deadline status')
      .lean(),
    JobMatch.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function analyzeSkillGap(studentId, { jobId, resumeId }) {
  const job = await Job.findOne({ _id: jobId, isDeleted: false });
  if (!job) {
    throw new NotFoundError('Job not found.');
  }
  if (job.status !== JOB_STATUSES.OPEN || job.moderationStatus !== MODERATION_STATUSES.APPROVED) {
    throw new ForbiddenError('Skill-gap analysis is only available for open, approved jobs.');
  }

  const studentProfile = await StudentProfile.findOne({ userId: studentId, isDeleted: false });
  if (!studentProfile) {
    throw new NotFoundError('Student profile not found.');
  }

  const resume = resumeId
    ? await Resume.findOne({ _id: resumeId, studentId, isDeleted: false })
    : (await Resume.findOne({ studentId, isPrimary: true, isDeleted: false })) ||
      (await Resume.findOne({ studentId, isDeleted: false }).sort({ version: -1 }));

  const aiModule = await loadAiModule();
  if (!aiModule || typeof aiModule.analyzeSkillGap !== 'function') {
    throw new AiUnavailableError('AI skill-gap analysis service is currently unavailable.');
  }

  const sanitizedStudent = stripProtectedAttributes(studentProfile.toObject());
  const sanitizedJob = stripProtectedAttributes(job.toObject());

  try {
    return await aiModule.analyzeSkillGap({
      studentProfile: sanitizedStudent,
      resumeText: resume?.extractedText || '',
      job: sanitizedJob,
      resumeId: resume?._id?.toString() ?? null,
    });
  } catch (err) {
    throw mapAiServiceError(err);
  }
}
