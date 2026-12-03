import * as jobService from '../services/job.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';

export const createJob = asyncHandler(async (req, res) => {
  const job = await jobService.createJob(req.user.id, req.body);
  return sendSuccess(res, job, 201);
});

export const listJobs = asyncHandler(async (req, res) => {
  const { items, pagination } = await jobService.listJobs(req.user, req.query);
  return sendPaginated(res, items, pagination);
});

export const getJobById = asyncHandler(async (req, res) => {
  const job = await jobService.getJobById(req.user, req.params.jobId);
  return sendSuccess(res, job);
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await jobService.updateJob(req.user.id, req.params.jobId, req.body);
  return sendSuccess(res, job);
});

export const updateJobStatus = asyncHandler(async (req, res) => {
  const job = await jobService.updateJobStatus(req.user.id, req.params.jobId, req.body.status);
  return sendSuccess(res, job);
});

export const deleteJob = asyncHandler(async (req, res) => {
  const result = await jobService.deleteJob(req.user.id, req.params.jobId);
  return sendSuccess(res, result);
});
