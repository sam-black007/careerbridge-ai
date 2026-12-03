import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.validator.js';

export const applyJobSchema = z.object({
  jobId: objectIdSchema,
  resumeId: objectIdSchema.optional(),
  coverNote: z.string().trim().max(2000).nullable().optional(),
});

export const applicationIdParamsSchema = z.object({
  applicationId: objectIdSchema,
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(['shortlisted', 'interview', 'offered', 'rejected']),
  note: z.string().trim().max(1000).nullable().optional(),
});

export const withdrawApplicationSchema = z.object({
  note: z.string().trim().max(1000).nullable().optional(),
});

export const listApplicationsQuerySchema = paginationQuerySchema.extend({
  jobId: objectIdSchema.optional(),
  status: z
    .enum(['applied', 'shortlisted', 'interview', 'offered', 'rejected', 'withdrawn'])
    .optional(),
});
