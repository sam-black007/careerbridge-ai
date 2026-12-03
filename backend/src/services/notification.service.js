import { Notification } from '../models/Notification.model.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export async function createNotification({
  recipientId,
  type,
  title,
  message,
  entityType = null,
  entityId = null,
  expiresAt = null,
}) {
  return Notification.create({
    recipientId,
    type,
    title,
    message,
    entityType,
    entityId,
    expiresAt,
  });
}

export async function listNotifications(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { recipientId: userId };

  if (query.unreadOnly === true || query.unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function markNotificationRead(userId, notificationId) {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw new NotFoundError('Notification not found.');
  }

  if (String(notification.recipientId) !== String(userId)) {
    throw new ForbiddenError('You do not have permission to modify this notification.');
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  return notification;
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    { recipientId: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return { modifiedCount: result.modifiedCount ?? 0 };
}
