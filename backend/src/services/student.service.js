import { createHash, randomUUID } from 'node:crypto';
import { ROLES } from '../../../shared/constants.js';
import { Application } from '../models/Application.model.js';
import { JobMatch } from '../models/JobMatch.model.js';
import { Resume } from '../models/Resume.model.js';
import { StudentProfile } from '../models/StudentProfile.model.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { extractTextFromPdfBuffer } from './pdfExtractor.service.js';

export async function getOwnProfile(userId) {
  const profile = await StudentProfile.findOne({ userId, isDeleted: false });
  if (!profile) {
    throw new NotFoundError('Student profile not found.');
  }
  return profile;
}

export async function upsertOwnProfile(userId, payload) {
  let profile = await StudentProfile.findOne({ userId, isDeleted: false });

  if (!profile) {
    profile = new StudentProfile({ userId, ...payload });
  } else {
    Object.assign(profile, payload);
  }

  await profile.save();
  await JobMatch.updateMany({ studentId: userId }, { $set: { isStale: true } });

  return profile;
}

export async function uploadResume(userId, file, { setAsPrimary = false, title = 'Resume' } = {}) {
  const extractedText = await extractTextFromPdfBuffer(file.buffer);
  const checksumSha256 = createHash('sha256').update(file.buffer).digest('hex');
  const storageKey = `resumes/${userId}/${randomUUID()}.pdf`;

  const [latestResume, existingPrimary] = await Promise.all([
    Resume.findOne({ studentId: userId }).sort({ version: -1 }).select('version').lean(),
    Resume.findOne({ studentId: userId, isPrimary: true, isDeleted: false }).select('_id').lean(),
  ]);

  const nextVersion = latestResume ? latestResume.version + 1 : 1;
  const shouldBePrimary = Boolean(setAsPrimary) || !existingPrimary;

  if (shouldBePrimary && existingPrimary) {
    await Resume.updateMany(
      { studentId: userId, isPrimary: true, isDeleted: false },
      { $set: { isPrimary: false } }
    );
  }

  const resume = await Resume.create({
    studentId: userId,
    version: nextVersion,
    title: title || 'Resume',
    fileName: file.sanitizedName || file.originalname,
    mimeType: 'application/pdf',
    fileSizeBytes: file.size,
    storageKey,
    checksumSha256,
    extractedText,
    parseStatus: 'extracted',
    isActive: true,
    isPrimary: shouldBePrimary,
  });

  if (shouldBePrimary) {
    await JobMatch.updateMany({ studentId: userId }, { $set: { isStale: true } });
  }

  return {
    resume,
    parseStatus: resume.parseStatus,
  };
}

export async function listResumes(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { studentId: userId, isDeleted: false };

  const [items, total] = await Promise.all([
    Resume.find(filter).sort({ version: -1 }).skip(skip).limit(limit).lean(),
    Resume.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getResumeById(userId, resumeId) {
  const resume = await Resume.findOne({ _id: resumeId, isDeleted: false });
  if (!resume) {
    throw new NotFoundError('Resume not found.');
  }

  if (String(resume.studentId) !== String(userId)) {
    throw new ForbiddenError('You do not have permission to access this resume.');
  }

  return resume;
}

export async function deleteResume(userId, resumeId) {
  const resume = await Resume.findOne({ _id: resumeId, isDeleted: false });
  if (!resume) {
    throw new NotFoundError('Resume not found.');
  }

  if (String(resume.studentId) !== String(userId)) {
    throw new ForbiddenError('You do not have permission to delete this resume.');
  }

  resume.isDeleted = true;
  resume.isActive = false;
  resume.isPrimary = false;
  resume.deletedAt = new Date();
  resume.deletedBy = userId;
  await resume.save();

  return { deleted: true };
}

export async function getStudentById(requester, studentId) {
  if (requester.role === ROLES.STUDENT && String(requester.id) !== String(studentId)) {
    throw new ForbiddenError('Students can only view their own profile.');
  }

  if (requester.role === ROLES.RECRUITER) {
    const hasApplied = await Application.exists({
      studentId,
      recruiterId: requester.id,
      isDeleted: false,
    });
    if (!hasApplied) {
      throw new ForbiddenError(
        'Recruiters can only view profiles of students who applied to their jobs.'
      );
    }
  }

  const profile = await StudentProfile.findOne({ userId: studentId, isDeleted: false });
  if (!profile) {
    throw new NotFoundError('Student profile not found.');
  }

  return profile;
}
