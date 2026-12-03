import * as notificationService from '../services/notification.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { items, pagination } = await notificationService.listNotifications(
    req.user.id,
    req.query
  );
  return sendPaginated(res, items, pagination);
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationRead(
    req.user.id,
    req.params.notificationId
  );
  return sendSuccess(res, notification);
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsRead(req.user.id);
  return sendSuccess(res, result);
});
