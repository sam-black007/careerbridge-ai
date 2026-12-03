import { Router } from 'express';
import { sendSuccess } from '../utils/response.js';
import adminRoutes from './admin.routes.js';
import aiRoutes from './ai.routes.js';
import applicationRoutes from './application.routes.js';
import authRoutes from './auth.routes.js';
import jobRoutes from './job.routes.js';
import notificationRoutes from './notification.routes.js';
import recruiterRoutes from './recruiter.routes.js';
import studentRoutes from './student.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  return sendSuccess(res, {
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/recruiters', recruiterRoutes);
router.use('/jobs', jobRoutes);
router.use('/applications', applicationRoutes);
router.use('/ai', aiRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);

export default router;
