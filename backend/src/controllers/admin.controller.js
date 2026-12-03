import * as adminService from '../services/admin.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';

function getRequestMeta(req) {
  return {
    ipAddress: req.ip || null,
    userAgent: req.headers['user-agent'] || null,
    requestId: req.id || null,
  };
}

export const getOverview = asyncHandler(async (_req, res) => {
  const overview = await adminService.getOverview();
  return sendSuccess(res, overview);
});

export const listUsers = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listUsers(req.query);
  return sendPaginated(res, items, pagination);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus(
    req.user.id,
    req.params.userId,
    req.body,
    getRequestMeta(req)
  );
  return sendSuccess(res, user);
});

export const listJobs = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listAdminJobs(req.query);
  return sendPaginated(res, items, pagination);
});

export const moderateJob = asyncHandler(async (req, res) => {
  const job = await adminService.moderateJob(
    req.user.id,
    req.params.jobId,
    req.body,
    getRequestMeta(req)
  );
  return sendSuccess(res, job);
});

export const listApplications = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listAdminApplications(req.query);
  return sendPaginated(res, items, pagination);
});

export const getPlacementAnalytics = asyncHandler(async (req, res) => {
  const analytics = await adminService.getPlacementAnalytics(req.query);
  return sendSuccess(res, analytics);
});
