import { Router } from 'express';
import { ROLES } from '../../../shared/constants.js';
import * as jobController from '../controllers/job.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createJobSchema,
  jobIdParamsSchema,
  listJobsQuerySchema,
  updateJobSchema,
  updateJobStatusSchema,
} from '../validators/job.validator.js';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.RECRUITER),
  validate({ body: createJobSchema }),
  jobController.createJob
);

router.get('/', validate({ query: listJobsQuerySchema }), jobController.listJobs);

router.get('/:jobId', validate({ params: jobIdParamsSchema }), jobController.getJobById);

router.put(
  '/:jobId',
  authorize(ROLES.RECRUITER),
  validate({ params: jobIdParamsSchema, body: updateJobSchema }),
  jobController.updateJob
);

router.patch(
  '/:jobId/status',
  authorize(ROLES.RECRUITER),
  validate({ params: jobIdParamsSchema, body: updateJobStatusSchema }),
  jobController.updateJobStatus
);

router.delete(
  '/:jobId',
  authorize(ROLES.RECRUITER),
  validate({ params: jobIdParamsSchema }),
  jobController.deleteJob
);

export default router;
