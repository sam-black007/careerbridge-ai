import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.validator.js';

export const notificationIdParamsSchema = z.object({
  notificationId: objectIdSchema,
});

export const listNotificationsQuerySchema = paginationQuerySchema.extend({
  unreadOnly: z.enum(['true', 'false']).optional(),
});
