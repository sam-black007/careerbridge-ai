import { z } from 'zod';
import { DEGREES } from '../models/StudentProfile.model.js';
import { objectIdSchema } from './common.validator.js';

const optionalHttpsUrl = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'Must be a valid URL')
  .nullable()
  .optional();

export const upsertStudentProfileSchema = z.object({
  rollNumber: z.string().trim().max(40).nullable().optional(),
  degree: z.enum(DEGREES),
  branch: z.string().trim().min(1).max(80),
  graduationYear: z.coerce.number().int().min(2020).max(2035),
  cgpa: z.coerce.number().min(0).max(10),
  activeBacklogs: z.coerce.number().int().min(0).max(50).default(0),
  skills: z.array(z.string().trim().min(1).max(50)).max(100).default([]),
  preferredLocations: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  workAuthorization: z.string().trim().max(80).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  linkedinUrl: optionalHttpsUrl,
  githubUrl: optionalHttpsUrl,
  portfolioUrl: optionalHttpsUrl,
});

export const resumeIdParamsSchema = z.object({
  resumeId: objectIdSchema,
});

export const studentIdParamsSchema = z.object({
  studentId: objectIdSchema,
});
