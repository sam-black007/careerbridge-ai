import { z } from 'zod';

/**
 * Zod schemas matching docs/contracts/AI_OUTPUT_CONTRACT.md.
 */

export const ResumeEducationItemSchema = z.object({
  institution: z.string().nullable(),
  degree: z.string().nullable(),
  fieldOfStudy: z.string().nullable(),
  startYear: z.number().int().nullable(),
  endYear: z.number().int().nullable(),
  cgpa: z.number().min(0).max(10).nullable(),
});

export const ResumeExperienceItemSchema = z.object({
  title: z.string().nullable(),
  organization: z.string().nullable(),
  duration: z.string().nullable(),
  highlights: z.array(z.string()).default([]),
});

export const ResumeProjectItemSchema = z.object({
  name: z.string().nullable(),
  technologies: z.array(z.string()).default([]),
  description: z.string().nullable(),
});

export const ResumeAnalysisResultSchema = z.object({
  summary: z.string().nullable(),
  skills: z.object({
    technical: z.array(z.string()).default([]),
    tools: z.array(z.string()).default([]),
    soft: z.array(z.string()).default([]),
  }),
  education: z.array(ResumeEducationItemSchema).default([]),
  experience: z.array(ResumeExperienceItemSchema).default([]),
  projects: z.array(ResumeProjectItemSchema).default([]),
  certifications: z.array(z.string()).default([]),
  missingSections: z.array(z.string()).default([]),
  analysisStatus: z.enum(['completed', 'failed']).default('completed'),
});

export const GateCheckCgpaSchema = z.object({
  passed: z.boolean(),
  required: z.number().nullable(),
  actual: z.number().nullable(),
});

export const GateCheckBranchSchema = z.object({
  passed: z.boolean(),
  allowed: z.array(z.string()),
  actual: z.string().nullable(),
});

export const GateCheckDegreeSchema = z.object({
  passed: z.boolean(),
  allowed: z.array(z.string()),
  actual: z.string().nullable(),
});

export const GateCheckBacklogsSchema = z.object({
  passed: z.boolean(),
  maxAllowed: z.number().nullable(),
  actual: z.number().nullable(),
});

export const GateCheckGraduationYearSchema = z.object({
  passed: z.boolean(),
  allowed: z.array(z.number().int()),
  actual: z.number().int().nullable(),
});

export const GateCheckRequiredSkillsSchema = z.object({
  passed: z.boolean(),
  required: z.array(z.string()),
  missing: z.array(z.string()),
});

export const GateCheckWorkAuthorizationSchema = z.object({
  passed: z.boolean(),
  required: z.boolean().optional(),
  actual: z.boolean().nullable().optional(),
});

export const JobMatchResultSchema = z.object({
  eligibility: z.object({
    isEligible: z.boolean(),
    ineligibilityReasons: z.array(z.string()),
    gateChecks: z.object({
      cgpa: GateCheckCgpaSchema,
      branch: GateCheckBranchSchema,
      degree: GateCheckDegreeSchema.optional(),
      backlogs: GateCheckBacklogsSchema,
      graduationYear: GateCheckGraduationYearSchema,
      requiredSkills: GateCheckRequiredSkillsSchema.optional(),
      workAuthorization: GateCheckWorkAuthorizationSchema,
    }),
  }),
  ranking: z.object({
    overallScore: z.number().min(0).max(100).nullable(),
    breakdown: z.object({
      skillRelevance: z.number().min(0).max(100).nullable(),
      projectRelevance: z.number().min(0).max(100).nullable(),
      experienceRelevance: z.number().min(0).max(100).nullable(),
      educationRelevance: z.number().min(0).max(100).nullable(),
    }),
    matchedSkills: z.array(z.string()),
    missingRequiredSkills: z.array(z.string()),
    explanation: z.string(),
    scoringStatus: z.enum(['completed', 'skipped_ineligible', 'ai_unavailable']),
  }),
});

/**
 * Internal schema for the AI Layer 2 scoring response before overallScore
 * is computed deterministically in code.
 */
export const JobMatchAIScoringSchema = z.object({
  breakdown: z.object({
    skillRelevance: z.number().min(0).max(100),
    projectRelevance: z.number().min(0).max(100),
    experienceRelevance: z.number().min(0).max(100),
    educationRelevance: z.number().min(0).max(100),
  }),
  matchedSkills: z.array(z.string()).default([]),
  missingRequiredSkills: z.array(z.string()).default([]),
  explanation: z.string().min(1),
});

export const SkillRecommendationSchema = z.object({
  skill: z.string().min(1),
  priority: z.enum(['high', 'medium', 'low']),
  reason: z.string().min(1),
  actionableStep: z.string().min(1),
});

export const SkillGapRecommendationsAISchema = z.object({
  recommendations: z.array(SkillRecommendationSchema),
});

export const SkillGapAnalysisResultSchema = z.object({
  jobId: z.string(),
  resumeId: z.string().nullable().optional(),
  matchedSkills: z.array(z.string()),
  missingRequiredSkills: z.array(z.string()),
  missingPreferredSkills: z.array(z.string()),
  recommendations: z.array(SkillRecommendationSchema),
  status: z.enum(['completed', 'ai_unavailable', 'fallback']),
});
