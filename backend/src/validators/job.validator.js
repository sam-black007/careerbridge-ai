import { z } from 'zod';
import { DEGREES } from '../models/StudentProfile.model.js';
import { objectIdSchema, paginationQuerySchema } from './common.validator.js';

const eligibilitySchema = z.object({
  minCgpa: z.coerce.number().min(0).max(10).default(0),
  allowedBranches: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
  allowedDegrees: z.array(z.enum(DEGREES)).default([]),
  maxBacklogs: z.coerce.number().int().min(0).nullable().optional(),
  graduationYears: z.array(z.coerce.number().int().min(2020).max(2035)).default([]),
  requiredSkills: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
  workAuthorizationRequired: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
});

export const createJobSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(20).max(10000),
  location: z.string().trim().min(1).max(150),
  workMode: z.enum(['onsite', 'remote', 'hybrid']),
  jobType: z.enum(['full_time', 'internship', 'part_time', 'contract']),
  packageLpa: z.coerce.number().min(0).nullable().optional(),
  openingsCount: z.coerce.number().int().min(1).default(1),
  deadline: z.coerce.date(),
  eligibility: eligibilitySchema.default({}),
  preferredSkills: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
  status: z.enum(['draft', 'open']).optional(),
});

export const updateJobSchema = createJobSchema.partial();

export const updateJobStatusSchema = z.object({
  status: z.enum(['open', 'closed', 'draft', 'paused', 'filled']),
});

export const jobIdParamsSchema = z.object({
  jobId: objectIdSchema,
});

export const listJobsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(200).optional(),
  branch: z.string().trim().max(100).optional(),
  jobType: z.enum(['full_time', 'internship', 'part_time', 'contract']).optional(),
  status: z.enum(['draft', 'open', 'paused', 'closed', 'filled']).optional(),
  eligibleOnly: z.enum(['true', 'false']).optional(),
  mine: z.enum(['true', 'false']).optional(),
});
