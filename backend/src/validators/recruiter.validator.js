import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'Must be a valid URL')
  .nullable()
  .optional();

export const upsertRecruiterProfileSchema = z.object({
  companyName: z.string().trim().min(2).max(150),
  companyWebsite: optionalUrl,
  industry: z.string().trim().max(80).nullable().optional(),
  companySize: z.enum(['1-10', '11-50', '51-200', '201-1000', '1000+']).nullable().optional(),
  designation: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).nullable().optional(),
  workEmail: z.string().trim().email().nullable().optional(),
  headquartersLocation: z.string().trim().max(120).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
});
