import { APPLICATION_STATUSES, JOB_STATUSES, ROLES } from '../../../shared/constants.js';
import { Application } from '../models/Application.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { Job } from '../models/Job.model.js';
import { StudentProfile } from '../models/StudentProfile.model.js';
import { User } from '../models/User.model.js';
import { NotFoundError } from '../utils/errors.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { createNotification } from './notification.service.js';

export async function getOverview() {
  const [totalStudents, totalRecruiters, openJobs, totalApplications, placedCount] =
    await Promise.all([
      User.countDocuments({ role: ROLES.STUDENT, isDeleted: false }),
      User.countDocuments({ role: ROLES.RECRUITER, isDeleted: false }),
      Job.countDocuments({ status: JOB_STATUSES.OPEN, isDeleted: false }),
      Application.countDocuments({ isDeleted: false }),
      StudentProfile.countDocuments({ placementStatus: 'placed', isDeleted: false }),
    ]);

  return {
    totalStudents,
    totalRecruiters,
    openJobs,
    totalApplications,
    placedCount,
  };
}

export async function listUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };

  if (query.role) {
    filter.role = query.role;
  }
  if (query.isActive !== undefined && query.isActive !== '') {
    filter.isActive = query.isActive === true || query.isActive === 'true';
  }
  if (query.search) {
    const regex = new RegExp(
      String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [{ fullName: regex }, { email: regex }];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function updateUserStatus(adminId, userId, { isActive, reason = null }, meta = {}) {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) {
    throw new NotFoundError('User not found.');
  }

  const previous = { isActive: user.isActive, status: user.status };
  user.isActive = isActive;
  user.status = isActive ? 'active' : 'suspended';
  if (!isActive) {
    user.tokenVersion += 1;
  }
  await user.save();

  await AuditLog.create({
    actorId: adminId,
    actorRole: ROLES.ADMIN,
    action: isActive ? 'user.activated' : 'user.suspended',
    targetType: 'User',
    targetId: user._id,
    changes: {
      before: previous,
      after: { isActive: user.isActive, status: user.status, reason },
    },
    metadata: meta,
  });

  return user;
}

export async function listAdminJobs(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };

  if (query.moderationStatus) {
    filter.moderationStatus = query.moderationStatus;
  }
  if (query.status) {
    filter.status = query.status;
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

export async function moderateJob(
  adminId,
  jobId,
  { moderationStatus, reason = null },
  meta = {}
) {
  const job = await Job.findOne({ _id: jobId, isDeleted: false });
  if (!job) {
    throw new NotFoundError('Job not found.');
  }

  const previousModeration = job.moderationStatus;
  job.moderationStatus = moderationStatus;
  job.moderatedBy = adminId;
  job.moderatedAt = new Date();
  job.moderationNotes = reason;

  if (moderationStatus === 'removed') {
    job.status = JOB_STATUSES.CLOSED;
  }

  await job.save();

  await Promise.all([
    createNotification({
      recipientId: job.recruiterId,
      type: 'job_moderated',
      title: 'Job Moderation Update',
      message: `Your job '${job.title}' moderation status is now '${moderationStatus}'.`,
      entityType: 'Job',
      entityId: job._id,
    }),
    AuditLog.create({
      actorId: adminId,
      actorRole: ROLES.ADMIN,
      action: 'job.moderated',
      targetType: 'Job',
      targetId: job._id,
      changes: {
        before: { moderationStatus: previousModeration },
        after: { moderationStatus, reason },
      },
      metadata: meta,
    }),
  ]);

  return job;
}

export async function listAdminApplications(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };

  if (query.status) {
    filter.status = query.status;
  }
  if (query.jobId) {
    filter.jobId = query.jobId;
  }

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('jobId', 'title companyName')
      .lean(),
    Application.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getPlacementAnalytics(query = {}) {
  const profileFilter = { isDeleted: false };
  if (query.graduationYear) {
    profileFilter.graduationYear = Number(query.graduationYear);
  }
  if (query.branch) {
    profileFilter.branch = query.branch;
  }

  const [profiles, statusAgg] = await Promise.all([
    StudentProfile.find(profileFilter).select('branch placementStatus skills').lean(),
    Application.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const totalStudents = profiles.length;
  const placedStudents = profiles.filter((p) => p.placementStatus === 'placed').length;
  const placementRate = totalStudents > 0 ? Number(((placedStudents / totalStudents) * 100).toFixed(2)) : 0;

  const byBranchMap = new Map();
  const skillCountMap = new Map();

  for (const profile of profiles) {
    const branch = profile.branch || 'Unknown';
    const current = byBranchMap.get(branch) || { branch, total: 0, placed: 0 };
    current.total += 1;
    if (profile.placementStatus === 'placed') {
      current.placed += 1;
    }
    byBranchMap.set(branch, current);

    for (const skill of profile.skills || []) {
      skillCountMap.set(skill, (skillCountMap.get(skill) || 0) + 1);
    }
  }

  const byStatus = Object.values(APPLICATION_STATUSES).reduce((acc, s) => {
    acc[s] = 0;
    return acc;
  }, {});
  for (const row of statusAgg) {
    byStatus[row._id] = row.count;
  }

  const topSkills = [...skillCountMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([skill, count]) => ({ skill, count }));

  return {
    placementRate,
    byBranch: [...byBranchMap.values()],
    byStatus,
    topSkills,
  };
}
