import { Router } from 'express';
import { ROLES } from '../../../shared/constants.js';
import * as recruiterController from '../controllers/recruiter.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { upsertRecruiterProfileSchema } from '../validators/recruiter.validator.js';

const router = Router();

router.use(authenticate, authorize(ROLES.RECRUITER));

router.get('/profile', recruiterController.getOwnProfile);
router.put(
  '/profile',
  validate({ body: upsertRecruiterProfileSchema }),
  recruiterController.upsertOwnProfile
);

export default router;
