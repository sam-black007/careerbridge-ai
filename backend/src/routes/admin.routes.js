import { Router } from 'express';
import { ROLES } from '../../../shared/constants.js';
import * as adminController from '../controllers/admin.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  analyticsQuerySchema,
  listAdminJobsQuerySchema,
  listUsersQuerySchema,
  moderateJobSchema,
  updateUserStatusSchema,
  userIdParamsSchema,
} from '../validators/admin.validator.js';
import { listApplicationsQuerySchema } from '../validators/application.validator.js';
import { jobIdParamsSchema } from '../validators/job.validator.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/overview', adminController.getOverview);
router.get('/users', validate({ query: listUsersQuerySchema }), adminController.listUsers);
router.patch(
  '/users/:userId/status',
  validate({ params: userIdParamsSchema, body: updateUserStatusSchema }),
  adminController.updateUserStatus
);
router.get('/jobs', validate({ query: listAdminJobsQuerySchema }), adminController.listJobs);
router.patch(
  '/jobs/:jobId/moderate',
  validate({ params: jobIdParamsSchema, body: moderateJobSchema }),
  adminController.moderateJob
);
router.get(
  '/applications',
  validate({ query: listApplicationsQuerySchema }),
  adminController.listApplications
);
router.get(
  '/analytics/placements',
  validate({ query: analyticsQuerySchema }),
  adminController.getPlacementAnalytics
);

export default router;
