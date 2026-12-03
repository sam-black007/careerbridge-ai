import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.validator.js';

export const userIdParamsSchema = z.object({
  userId: objectIdSchema,
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().max(500).nullable().optional(),
});

export const moderateJobSchema = z.object({
  moderationStatus: z.enum(['approved', 'flagged', 'removed']),
  reason: z.string().trim().max(1000).nullable().optional(),
});

export const listUsersQuerySchema = paginationQuerySchema.extend({
  role: z.enum(['student', 'recruiter', 'admin']).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(200).optional(),
});

export const listAdminJobsQuerySchema = paginationQuerySchema.extend({
  moderationStatus: z.enum(['pending_review', 'approved', 'flagged', 'removed']).optional(),
  status: z.enum(['draft', 'open', 'paused', 'closed', 'filled']).optional(),
});

export const analyticsQuerySchema = z.object({
  graduationYear: z.coerce.number().int().min(2020).max(2035).optional(),
  branch: z.string().trim().max(100).optional(),
});
