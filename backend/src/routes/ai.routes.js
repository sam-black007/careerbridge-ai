import { Router } from 'express';
import { ROLES } from '../../../shared/constants.js';
import * as aiController from '../controllers/ai.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  analysisIdParamsSchema,
  matchJobBodySchema,
  recommendationsQuerySchema,
  skillGapBodySchema,
} from '../validators/ai.validator.js';
import { paginationQuerySchema } from '../validators/common.validator.js';
import { jobIdParamsSchema } from '../validators/job.validator.js';
import { resumeIdParamsSchema } from '../validators/student.validator.js';

const router = Router();

router.use(authenticate);

router.post(
  '/resumes/:resumeId/analyze',
  authorize(ROLES.STUDENT),
  aiRateLimiter,
  validate({ params: resumeIdParamsSchema }),
  aiController.analyzeResume
);

router.get(
  '/resumes/analyses',
  authorize(ROLES.STUDENT),
  validate({ query: paginationQuerySchema }),
  aiController.listResumeAnalyses
);

router.get(
  '/resumes/analyses/:analysisId',
  authorize(ROLES.STUDENT, ROLES.ADMIN),
  validate({ params: analysisIdParamsSchema }),
  aiController.getResumeAnalysisById
);

router.post(
  '/jobs/:jobId/match',
  authorize(ROLES.STUDENT, ROLES.RECRUITER),
  aiRateLimiter,
  validate({ params: jobIdParamsSchema, body: matchJobBodySchema }),
  aiController.matchJob
);

router.get(
  '/jobs/recommendations',
  authorize(ROLES.STUDENT),
  validate({ query: recommendationsQuerySchema }),
  aiController.getRecommendations
);

router.post(
  '/skill-gap',
  authorize(ROLES.STUDENT),
  aiRateLimiter,
  validate({ body: skillGapBodySchema }),
  aiController.analyzeSkillGap
);

export default router;
