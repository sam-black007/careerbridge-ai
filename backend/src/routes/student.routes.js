import { Router } from 'express';
import { ROLES } from '../../../shared/constants.js';
import * as studentController from '../controllers/student.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadResumeMulter, validatePdfMagicBytes } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { paginationQuerySchema } from '../validators/common.validator.js';
import {
  resumeIdParamsSchema,
  studentIdParamsSchema,
  upsertStudentProfileSchema,
} from '../validators/student.validator.js';

const router = Router();

router.use(authenticate);

router.get('/profile', authorize(ROLES.STUDENT), studentController.getOwnProfile);
router.put(
  '/profile',
  authorize(ROLES.STUDENT),
  validate({ body: upsertStudentProfileSchema }),
  studentController.upsertOwnProfile
);

router.post(
  '/resume',
  authorize(ROLES.STUDENT),
  uploadResumeMulter,
  validatePdfMagicBytes,
  studentController.uploadResume
);

router.get(
  '/resumes',
  authorize(ROLES.STUDENT),
  validate({ query: paginationQuerySchema }),
  studentController.listResumes
);

router.get(
  '/resumes/:resumeId',
  authorize(ROLES.STUDENT),
  validate({ params: resumeIdParamsSchema }),
  studentController.getResumeById
);

router.delete(
  '/resumes/:resumeId',
  authorize(ROLES.STUDENT),
  validate({ params: resumeIdParamsSchema }),
  studentController.deleteResume
);

router.get(
  '/:studentId',
  authorize(ROLES.STUDENT, ROLES.RECRUITER, ROLES.ADMIN),
  validate({ params: studentIdParamsSchema }),
  studentController.getStudentById
);

export default router;
