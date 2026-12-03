import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.validator.js';

export const analysisIdParamsSchema = z.object({
  analysisId: objectIdSchema,
});

export const matchJobBodySchema = z.object({
  studentId: objectIdSchema.optional(),
  resumeId: objectIdSchema.optional(),
});

export const recommendationsQuerySchema = paginationQuerySchema.extend({
  eligibleOnly: z.enum(['true', 'false']).optional(),
});

export const skillGapBodySchema = z.object({
  jobId: objectIdSchema,
  resumeId: objectIdSchema.optional(),
});
