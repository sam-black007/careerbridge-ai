import * as applicationService from '../services/application.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';

function getRequestMeta(req) {
  return {
    ipAddress: req.ip || null,
    userAgent: req.headers['user-agent'] || null,
    requestId: req.id || null,
  };
}

export const applyToJob = asyncHandler(async (req, res) => {
  const application = await applicationService.applyToJob(req.user.id, req.body);
  return sendSuccess(res, application, 201);
});

export const listApplications = asyncHandler(async (req, res) => {
  const { items, pagination } = await applicationService.listApplications(req.user, req.query);
  return sendPaginated(res, items, pagination);
});

export const getApplicationById = asyncHandler(async (req, res) => {
  const application = await applicationService.getApplicationById(
    req.user,
    req.params.applicationId
  );
  return sendSuccess(res, application);
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplicationStatus(
    req.user.id,
    req.params.applicationId,
    req.body,
    getRequestMeta(req)
  );
  return sendSuccess(res, application);
});

export const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await applicationService.withdrawApplication(
    req.user.id,
    req.params.applicationId,
    req.body,
    getRequestMeta(req)
  );
  return sendSuccess(res, application);
});

export const getApplicationProgress = asyncHandler(async (req, res) => {
  const progress = await applicationService.getApplicationProgress(
    req.user,
    req.params.applicationId
  );
  return sendSuccess(res, progress);
});
