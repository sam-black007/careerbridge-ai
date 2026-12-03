import * as aiOrchestrationService from '../services/aiOrchestration.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';

export const analyzeResume = asyncHandler(async (req, res) => {
  const result = await aiOrchestrationService.analyzeResume(req.user.id, req.params.resumeId);
  return sendSuccess(res, result);
});

export const listResumeAnalyses = asyncHandler(async (req, res) => {
  const { items, pagination } = await aiOrchestrationService.listResumeAnalyses(
    req.user.id,
    req.query
  );
  return sendPaginated(res, items, pagination);
});

export const getResumeAnalysisById = asyncHandler(async (req, res) => {
  const analysis = await aiOrchestrationService.getResumeAnalysisById(
    req.user,
    req.params.analysisId
  );
  return sendSuccess(res, analysis);
});

export const matchJob = asyncHandler(async (req, res) => {
  const result = await aiOrchestrationService.matchJob(req.user, req.params.jobId, req.body);
  return sendSuccess(res, result);
});

export const getRecommendations = asyncHandler(async (req, res) => {
  const { items, pagination } = await aiOrchestrationService.getJobRecommendations(
    req.user.id,
    req.query
  );
  return sendPaginated(res, items, pagination);
});

export const analyzeSkillGap = asyncHandler(async (req, res) => {
  const result = await aiOrchestrationService.analyzeSkillGap(req.user.id, req.body);
  return sendSuccess(res, result);
});
