import { Router } from 'express';
import { ROLES } from '../../../shared/constants.js';
import * as applicationController from '../controllers/application.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  applicationIdParamsSchema,
  applyJobSchema,
  listApplicationsQuerySchema,
  updateApplicationStatusSchema,
  withdrawApplicationSchema,
} from '../validators/application.validator.js';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.STUDENT),
  validate({ body: applyJobSchema }),
  applicationController.applyToJob
);

router.get(
  '/',
  authorize(ROLES.STUDENT, ROLES.RECRUITER, ROLES.ADMIN),
  validate({ query: listApplicationsQuerySchema }),
  applicationController.listApplications
);

router.get(
  '/:applicationId',
  authorize(ROLES.STUDENT, ROLES.RECRUITER, ROLES.ADMIN),
  validate({ params: applicationIdParamsSchema }),
  applicationController.getApplicationById
);

router.patch(
  '/:applicationId/status',
  authorize(ROLES.RECRUITER),
  validate({ params: applicationIdParamsSchema, body: updateApplicationStatusSchema }),
  applicationController.updateApplicationStatus
);

router.patch(
  '/:applicationId/withdraw',
  authorize(ROLES.STUDENT),
  validate({ params: applicationIdParamsSchema, body: withdrawApplicationSchema }),
  applicationController.withdrawApplication
);

router.get(
  '/:applicationId/progress',
  authorize(ROLES.STUDENT, ROLES.RECRUITER, ROLES.ADMIN),
  validate({ params: applicationIdParamsSchema }),
  applicationController.getApplicationProgress
);

export default router;
