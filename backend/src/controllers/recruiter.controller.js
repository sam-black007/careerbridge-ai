import * as recruiterService from '../services/recruiter.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getOwnProfile = asyncHandler(async (req, res) => {
  const profile = await recruiterService.getOwnProfile(req.user.id);
  return sendSuccess(res, profile);
});

export const upsertOwnProfile = asyncHandler(async (req, res) => {
  const profile = await recruiterService.upsertOwnProfile(req.user.id, req.body);
  return sendSuccess(res, profile);
});
