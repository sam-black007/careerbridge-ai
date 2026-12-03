import { JOB_STATUSES, MODERATION_STATUSES, ROLES } from '../../../shared/constants.js';
import { Job } from '../models/Job.model.js';
import { JobMatch } from '../models/JobMatch.model.js';
import { RecruiterProfile } from '../models/RecruiterProfile.model.js';
import { StudentProfile } from '../models/StudentProfile.model.js';
import {
  ForbiddenError,
  NotFoundError,
  UnprocessableEntityError,
} from '../utils/errors.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export function evaluateEligibility(studentProfile, job) {
  const elig = job.eligibility || {};
  const reasons = [];

  const minCgpa = elig.minCgpa ?? 0;
  const cgpaPassed = studentProfile.cgpa >= minCgpa;
  if (!cgpaPassed) {
    reasons.push(`CGPA ${studentProfile.cgpa.toFixed(2)} is below minimum required ${minCgpa.toFixed(2)}`);
  }

  const allowedBranches = (elig.allowedBranches || []).map((b) => b.trim().toLowerCase());
  const studentBranch = (studentProfile.branch || '').trim().toLowerCase();
  const branchPassed = allowedBranches.length === 0 || allowedBranches.includes(studentBranch);
  if (!branchPassed) {
    reasons.push(`Branch '${studentProfile.branch}' is not in allowed branches`);
  }

  const allowedDegrees = elig.allowedDegrees || [];
  const degreePassed = allowedDegrees.length === 0 || allowedDegrees.includes(studentProfile.degree);
  if (!degreePassed) {
    reasons.push(`Degree '${studentProfile.degree}' is not in allowed degrees`);
  }

  const maxBacklogs = elig.maxBacklogs;
  const backlogsPassed = maxBacklogs === null || maxBacklogs === undefined || studentProfile.activeBacklogs <= maxBacklogs;
  if (!backlogsPassed) {
    reasons.push(`Active backlogs (${studentProfile.activeBacklogs}) exceed maximum allowed (${maxBacklogs})`);
  }

  const gradYears = elig.graduationYears || [];
  const gradYearPassed = gradYears.length === 0 || gradYears.includes(studentProfile.graduationYear);
  if (!gradYearPassed) {
    reasons.push(`Graduation year ${studentProfile.graduationYear} is not in allowed years`);
  }

  const studentSkills = new Set((studentProfile.skills || []).map((s) => s.trim().toLowerCase()));
  const requiredSkills = (elig.requiredSkills || []).map((s) => s.trim().toLowerCase());
  const missingRequiredSkills = requiredSkills.filter((s) => !studentSkills.has(s));
  const skillsPassed = missingRequiredSkills.length === 0;
  if (!skillsPassed) {
    reasons.push(`Missing required skills: ${missingRequiredSkills.join(', ')}`);
  }

  const workAuthReq = (elig.workAuthorizationRequired || []).map((w) => w.trim().toLowerCase());
  const studentWorkAuth = (studentProfile.workAuthorization || '').trim().toLowerCase();
  const workAuthPassed = workAuthReq.length === 0 || (studentWorkAuth && workAuthReq.includes(studentWorkAuth));
  if (!workAuthPassed) {
    reasons.push('Work authorization does not meet job requirements');
  }

  return {
    isEligible: reasons.length === 0,
    ineligibilityReasons: reasons,
    gateChecks: {
      cgpa: { passed: cgpaPassed, required: minCgpa, actual: studentProfile.cgpa },
      branch: { passed: branchPassed, allowed: elig.allowedBranches || [], actual: studentProfile.branch },
      degree: { passed: degreePassed, allowed: allowedDegrees, actual: studentProfile.degree },
      backlogs: { passed: backlogsPassed, maxAllowed: maxBacklogs ?? null, actual: studentProfile.activeBacklogs },
      graduationYear: { passed: gradYearPassed, allowed: gradYears, actual: studentProfile.graduationYear },
      requiredSkills: { passed: skillsPassed, missing: missingRequiredSkills },
      workAuthorization: { passed: workAuthPassed },
    },
    checkedAt: new Date(),
  };
}

export async function createJob(recruiterId, payload) {
  const recruiterProfile = await RecruiterProfile.findOne({
    userId: recruiterId,
    isDeleted: false,
  });

  if (!recruiterProfile) {
    throw new UnprocessableEntityError(
      'Please complete your recruiter profile before creating a job posting.'
    );
  }

  if (
    payload.status === JOB_STATUSES.OPEN &&
    recruiterProfile.verificationStatus !== 'verified'
  ) {
    throw new ForbiddenError('Unverified recruiters cannot publish open jobs.');
  }

  const job = await Job.create({
    ...payload,
    recruiterId,
    companyName: recruiterProfile.companyName,
    status: payload.status || JOB_STATUSES.DRAFT,
    moderationStatus: MODERATION_STATUSES.PENDING_REVIEW,
  });

  return job;
}

export async function listJobs(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };

  if (user.role === ROLES.STUDENT) {
    filter.status = JOB_STATUSES.OPEN;
    filter.moderationStatus = MODERATION_STATUSES.APPROVED;
  } else if (user.role === ROLES.RECRUITER) {
    if (query.mine === 'true' || query.mine === true) {
      filter.recruiterId = user.id;
    } else {
      filter.$or = [
        { recruiterId: user.id },
        { status: JOB_STATUSES.OPEN, moderationStatus: MODERATION_STATUSES.APPROVED },
      ];
    }
    if (query.status) {
      filter.status = query.status;
    }
  } else if (user.role === ROLES.ADMIN) {
    if (query.status) {
      filter.status = query.status;
    }
  }

  if (query.jobType) {
    filter.jobType = query.jobType;
  }

  const branchText = query.branch ? String(query.branch).trim().toLowerCase() : '';

  if (query.search) {
    const regex = new RegExp(String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [{ title: regex }, { companyName: regex }, { description: regex }, { location: regex }],
    });
  }

  const eligibleOnly = query.eligibleOnly === true || query.eligibleOnly === 'true';

  if ((user.role === ROLES.STUDENT && eligibleOnly) || branchText) {
    let allJobs = await Job.find(filter).sort({ createdAt: -1 }).lean();

    if (branchText) {
      allJobs = allJobs.filter((job) => {
        const branches = (job.eligibility?.allowedBranches || []).map((b) =>
          String(b).trim().toLowerCase()
        );
        return branches.length === 0 || branches.includes(branchText);
      });
    }

    if (user.role === ROLES.STUDENT && eligibleOnly) {
      const studentProfile = await StudentProfile.findOne({ userId: user.id, isDeleted: false });
      if (!studentProfile) {
        return { items: [], pagination: buildPaginationMeta(page, limit, 0) };
      }
      allJobs = allJobs.filter((job) => evaluateEligibility(studentProfile, job).isEligible);
    }

    const total = allJobs.length;
    const items = allJobs.slice(skip, skip + limit);

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
    };
  }

  const [items, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Job.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getJobById(user, jobId) {
  const job = await Job.findOne({ _id: jobId, isDeleted: false });
  if (!job) {
    throw new NotFoundError('Job not found.');
  }

  if (user.role === ROLES.STUDENT) {
    if (
      job.status !== JOB_STATUSES.OPEN ||
      job.moderationStatus !== MODERATION_STATUSES.APPROVED
    ) {
      throw new ForbiddenError('This job is not available.');
    }
  } else if (user.role === ROLES.RECRUITER && String(job.recruiterId) !== String(user.id)) {
    if (
      job.status !== JOB_STATUSES.OPEN ||
      job.moderationStatus !== MODERATION_STATUSES.APPROVED
    ) {
      throw new ForbiddenError('You do not have permission to view this job.');
    }
  }

  return job;
}

export async function updateJob(recruiterId, jobId, payload) {
  const job = await Job.findOne({ _id: jobId, isDeleted: false });
  if (!job) {
    throw new NotFoundError('Job not found.');
  }

  if (String(job.recruiterId) !== String(recruiterId)) {
    throw new ForbiddenError('You do not have permission to update this job.');
  }

  const forbidden = ['moderationStatus', 'moderatedBy', 'moderatedAt', 'moderationNotes', 'recruiterId'];
  for (const key of forbidden) {
    delete payload[key];
  }

  if (payload.status === JOB_STATUSES.OPEN && job.moderationStatus !== MODERATION_STATUSES.APPROVED) {
    const recruiterProfile = await RecruiterProfile.findOne({ userId: recruiterId, isDeleted: false });
    if (!recruiterProfile || recruiterProfile.verificationStatus !== 'verified') {
      throw new ForbiddenError('Unverified recruiters cannot publish open jobs.');
    }
  }

  Object.assign(job, payload);
  await job.save();
  await JobMatch.updateMany({ jobId: job._id }, { $set: { isStale: true } });

  return job;
}

export async function updateJobStatus(recruiterId, jobId, status) {
  const job = await Job.findOne({ _id: jobId, isDeleted: false });
  if (!job) {
    throw new NotFoundError('Job not found.');
  }

  if (String(job.recruiterId) !== String(recruiterId)) {
    throw new ForbiddenError('You do not have permission to update this job status.');
  }

  if (status === JOB_STATUSES.OPEN) {
    const recruiterProfile = await RecruiterProfile.findOne({ userId: recruiterId, isDeleted: false });
    if (!recruiterProfile || recruiterProfile.verificationStatus !== 'verified') {
      throw new ForbiddenError('Unverified recruiters cannot publish open jobs.');
    }
    if (job.moderationStatus === MODERATION_STATUSES.REMOVED || job.moderationStatus === MODERATION_STATUSES.FLAGGED) {
      throw new ForbiddenError('Job cannot be opened while flagged or removed by moderation.');
    }
  }

  job.status = status;
  await job.save();
  return job;
}

export async function deleteJob(recruiterId, jobId) {
  const job = await Job.findOne({ _id: jobId, isDeleted: false });
  if (!job) {
    throw new NotFoundError('Job not found.');
  }

  if (String(job.recruiterId) !== String(recruiterId)) {
    throw new ForbiddenError('You do not have permission to delete this job.');
  }

  job.status = JOB_STATUSES.CLOSED;
  job.isDeleted = true;
  job.deletedAt = new Date();
  job.deletedBy = recruiterId;
  await job.save();

  return { deleted: true };
}
