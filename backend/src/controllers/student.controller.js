import * as studentService from '../services/student.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';

export const getOwnProfile = asyncHandler(async (req, res) => {
  const profile = await studentService.getOwnProfile(req.user.id);
  return sendSuccess(res, profile);
});

export const upsertOwnProfile = asyncHandler(async (req, res) => {
  const profile = await studentService.upsertOwnProfile(req.user.id, req.body);
  return sendSuccess(res, profile);
});

export const uploadResume = asyncHandler(async (req, res) => {
  const setAsPrimary = req.body?.setAsPrimary === 'true' || req.body?.setAsPrimary === true;
  const title = req.body?.title || req.body?.label || 'Resume';
  const result = await studentService.uploadResume(req.user.id, req.file, {
    setAsPrimary,
    title,
  });
  return sendSuccess(res, result, 201);
});

export const listResumes = asyncHandler(async (req, res) => {
  const { items, pagination } = await studentService.listResumes(req.user.id, req.query);
  return sendPaginated(res, items, pagination);
});

export const getResumeById = asyncHandler(async (req, res) => {
  const resume = await studentService.getResumeById(req.user.id, req.params.resumeId);
  return sendSuccess(res, resume);
});

export const deleteResume = asyncHandler(async (req, res) => {
  const result = await studentService.deleteResume(req.user.id, req.params.resumeId);
  return sendSuccess(res, result);
});

export const getStudentById = asyncHandler(async (req, res) => {
  const profile = await studentService.getStudentById(req.user, req.params.studentId);
  return sendSuccess(res, profile);
});
