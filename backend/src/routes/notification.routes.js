import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  listNotificationsQuerySchema,
  notificationIdParamsSchema,
} from '../validators/notification.validator.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: listNotificationsQuerySchema }),
  notificationController.listNotifications
);
router.patch('/read-all', notificationController.markAllAsRead);
router.patch(
  '/:notificationId/read',
  validate({ params: notificationIdParamsSchema }),
  notificationController.markAsRead
);

export default router;
