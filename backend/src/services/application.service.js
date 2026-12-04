import {
  APPLICATION_STATUSES,
  APPLICATION_TRANSITIONS,
  JOB_STATUSES,
  MODERATION_STATUSES,
  ROLES,
} from '../../../shared/constants.js';
import { Application } from '../models/Application.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { Job } from '../models/Job.model.js';
import { JobMatch } from '../models/JobMatch.model.js';
import { Resume } from '../models/Resume.model.js';
import { StudentProfile } from '../models/StudentProfile.model.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnprocessableEntityError,
} from '../utils/errors.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { evaluateEligibility } from './job.service.js';
import { createNotification } from './notification.service.js';

function sanitizeApplicationForRole(appDoc, role) {
  const obj = typeof appDoc.toObject === 'function' ? appDoc.toObject() : { ...appDoc };
  if (role === ROLES.STUDENT) {
    delete obj.recruiterNotes;
  }
  return obj;
}

/**
 * Recruiters/admins need candidate identity (name, degree, branch) in the applicant
 * list; the Application only stores studentId, so resolve it from User + StudentProfile.
 */
async function attachStudentDetails(items) {
  const userIds = items
    .map((item) => (item.studentId && typeof item.studentId === 'object' ? item.studentId._id : item.studentId))
    .filter(Boolean)
    .map((id) => String(id));

  const profiles = userIds.length
    ? await StudentProfile.find({ userId: { $in: userIds }, isDeleted: false }).lean()
    : [];
  const profileByUser = new Map(profiles.map((profile) => [String(profile.userId), profile]));

  return items.map((item) => {
    const user = item.studentId && typeof item.studentId === 'object' ? item.studentId : null;
    const userId = String(user?._id ?? item.studentId);
    const profile = profileByUser.get(userId);

    return {
      ...item,
      student: {
        id: userId,
        fullName: user?.fullName ?? null,
        degree: profile?.degree ?? null,
        branch: profile?.branch ?? null,
        graduationYear: profile?.graduationYear ?? null,
        cgpa: profile?.cgpa ?? null,
      },
    };
  });
}

export async function applyToJob(studentId, { jobId, resumeId, coverNote = null }) {
  const job = await Job.findOne({ _id: jobId, isDeleted: false });
  if (!job) {
    throw new NotFoundError('Job not found.');
  }

  if (
    job.status !== JOB_STATUSES.OPEN ||
    job.moderationStatus !== MODERATION_STATUSES.APPROVED
  ) {
    throw new UnprocessableEntityError('This job is not open for applications.');
  }

  if (job.deadline && new Date(job.deadline) <= new Date()) {
    throw new UnprocessableEntityError('The application deadline for this job has passed.');
  }

  const studentProfile = await StudentProfile.findOne({ userId: studentId, isDeleted: false });
  if (!studentProfile) {
    throw new UnprocessableEntityError('Please complete your student profile before applying.');
  }

  const eligibility = evaluateEligibility(studentProfile, job);
  if (!eligibility.isEligible) {
    throw new UnprocessableEntityError(
      'You do not meet the mandatory eligibility criteria for this job.',
      eligibility.ineligibilityReasons.map((reason) => ({ field: 'eligibility', message: reason }))
    );
  }

  let resume;
  if (resumeId) {
    resume = await Resume.findOne({ _id: resumeId, isDeleted: false });
    if (!resume) {
      throw new NotFoundError('Resume not found.');
    }
    if (String(resume.studentId) !== String(studentId)) {
      throw new ForbiddenError('You cannot apply with another student’s resume.');
    }
  } else {
    resume =
      (await Resume.findOne({ studentId, isPrimary: true, isDeleted: false })) ||
      (await Resume.findOne({ studentId, isDeleted: false }).sort({ version: -1 }));
    if (!resume) {
      throw new UnprocessableEntityError('Please upload a resume before applying to jobs.');
    }
  }

  const existingApp = await Application.findOne({ jobId, studentId });
  if (existingApp) {
    throw new ConflictError('You have already applied to this job.');
  }

  const cachedMatch = await JobMatch.findOne({ jobId, studentId }).lean();

  const application = await Application.create({
    jobId,
    studentId,
    recruiterId: job.recruiterId,
    resumeId: resume._id,
    resumeVersion: resume.version,
    coverNote,
    status: APPLICATION_STATUSES.APPLIED,
    eligibilitySnapshot: {
      isEligible: eligibility.isEligible,
      checkedAt: eligibility.checkedAt,
    },
    matchScoreSnapshot: cachedMatch?.ranking?.overallScore ?? null,
    statusHistory: [
      {
        status: APPLICATION_STATUSES.APPLIED,
        changedBy: studentId,
        changedAt: new Date(),
        note: 'Application submitted',
      },
    ],
  });

  await Job.updateOne({ _id: job._id }, { $inc: { applicationCount: 1 } });

  await createNotification({
    recipientId: job.recruiterId,
    type: 'application_submitted',
    title: 'New Job Application',
    message: `A student applied for ${job.title}.`,
    entityType: 'Application',
    entityId: application._id,
  });

  return sanitizeApplicationForRole(application, ROLES.STUDENT);
}

export async function listApplications(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };

  if (user.role === ROLES.STUDENT) {
    filter.studentId = user.id;
  } else if (user.role === ROLES.RECRUITER) {
    filter.recruiterId = user.id;
  }

  if (query.jobId) {
    filter.jobId = query.jobId;
  }
  if (query.status) {
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('jobId', 'title companyName location jobType status')
      .lean(),
    Application.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => sanitizeApplicationForRole(item, user.role)),
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getApplicationById(user, applicationId) {
  const app = await Application.findOne({ _id: applicationId, isDeleted: false }).populate(
    'jobId',
    'title companyName location jobType status'
  );
  if (!app) {
    throw new NotFoundError('Application not found.');
  }

  if (
    user.role === ROLES.STUDENT &&
    String(app.studentId) !== String(user.id)
  ) {
    throw new ForbiddenError('You do not have permission to view this application.');
  }

  if (
    user.role === ROLES.RECRUITER &&
    String(app.recruiterId) !== String(user.id)
  ) {
    throw new ForbiddenError('You do not have permission to view this application.');
  }

  return sanitizeApplicationForRole(app, user.role);
}

export async function updateApplicationStatus(
  recruiterId,
  applicationId,
  { status, note = null },
  meta = {}
) {
  const app = await Application.findOne({ _id: applicationId, isDeleted: false });
  if (!app) {
    throw new NotFoundError('Application not found.');
  }

  if (String(app.recruiterId) !== String(recruiterId)) {
    throw new ForbiddenError('You do not have permission to update this application.');
  }

  const allowed = APPLICATION_TRANSITIONS[app.status] || [];
  if (status === APPLICATION_STATUSES.WITHDRAWN || !allowed.includes(status)) {
    throw new ConflictError(
      `Invalid status transition from '${app.status}' to '${status}'.`
    );
  }

  const previousStatus = app.status;
  app.status = status;
  app.statusHistory.push({
    status,
    changedBy: recruiterId,
    changedAt: new Date(),
    note,
  });
  await app.save();

  await Promise.all([
    createNotification({
      recipientId: app.studentId,
      type: 'application_status_changed',
      title: 'Application Status Updated',
      message: `Your application status changed from ${previousStatus} to ${status}.`,
      entityType: 'Application',
      entityId: app._id,
    }),
    AuditLog.create({
      actorId: recruiterId,
      actorRole: ROLES.RECRUITER,
      action: 'application.status_changed',
      targetType: 'Application',
      targetId: app._id,
      changes: { before: { status: previousStatus }, after: { status } },
      metadata: meta,
    }),
  ]);

  return app;
}

export async function withdrawApplication(
  studentId,
  applicationId,
  { note = null } = {},
  meta = {}
) {
  const app = await Application.findOne({ _id: applicationId, isDeleted: false });
  if (!app) {
    throw new NotFoundError('Application not found.');
  }

  if (String(app.studentId) !== String(studentId)) {
    throw new ForbiddenError('You do not have permission to withdraw this application.');
  }

  const allowed = APPLICATION_TRANSITIONS[app.status] || [];
  if (!allowed.includes(APPLICATION_STATUSES.WITHDRAWN)) {
    throw new ConflictError(
      `Application in status '${app.status}' cannot be withdrawn.`
    );
  }

  const previousStatus = app.status;
  app.status = APPLICATION_STATUSES.WITHDRAWN;
  app.statusHistory.push({
    status: APPLICATION_STATUSES.WITHDRAWN,
    changedBy: studentId,
    changedAt: new Date(),
    note: note || 'Withdrawn by student',
  });
  await app.save();

  await Promise.all([
    createNotification({
      recipientId: app.recruiterId,
      type: 'application_status_changed',
      title: 'Application Withdrawn',
      message: 'A student has withdrawn their application.',
      entityType: 'Application',
      entityId: app._id,
    }),
    AuditLog.create({
      actorId: studentId,
      actorRole: ROLES.STUDENT,
      action: 'application.withdrawn',
      targetType: 'Application',
      targetId: app._id,
      changes: { before: { status: previousStatus }, after: { status: APPLICATION_STATUSES.WITHDRAWN } },
      metadata: meta,
    }),
  ]);

  return sanitizeApplicationForRole(app, ROLES.STUDENT);
}

export async function getApplicationProgress(user, applicationId) {
  const app = await getApplicationById(user, applicationId);
  return {
    status: app.status,
    statusHistory: app.statusHistory,
  };
}
