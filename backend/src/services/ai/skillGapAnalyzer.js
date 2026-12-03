import { AIServiceError } from './errors.js';
import {
  SKILL_GAP_SYSTEM_PROMPT,
  buildSkillGapPrompt,
} from './prompts.js';
import {
  SkillGapAnalysisResultSchema,
  SkillGapRecommendationsAISchema,
} from './schemas.js';

const SKILL_ALIASES = new Map([
  ['js', 'javascript'],
  ['ts', 'typescript'],
  ['reactjs', 'react'],
  ['react.js', 'react'],
  ['nodejs', 'node.js'],
  ['node', 'node.js'],
  ['expressjs', 'express'],
  ['express.js', 'express'],
  ['mongo', 'mongodb'],
  ['postgres', 'postgresql'],
  ['py', 'python'],
  ['c++', 'cpp'],
  ['k8s', 'kubernetes'],
  ['tailwindcss', 'tailwind css'],
]);

/**
 * Canonicalizes a skill string for deterministic matching.
 * @param {string} skill
 * @returns {string}
 */
export function canonicalizeSkill(skill) {
  if (typeof skill !== 'string') {
    return '';
  }
  const cleaned = skill.trim().toLowerCase().replace(/\s+/g, ' ');
  return SKILL_ALIASES.get(cleaned) ?? cleaned;
}

/**
 * Flattens student skills from either an array or a categorized object.
 * @param {string[] | { technical?: string[], tools?: string[], soft?: string[] } | null | undefined} studentSkills
 * @returns {string[]}
 */
export function flattenSkills(studentSkills) {
  if (!studentSkills) {
    return [];
  }
  if (Array.isArray(studentSkills)) {
    return studentSkills.filter((s) => typeof s === 'string' && s.trim().length > 0);
  }
  if (typeof studentSkills === 'object') {
    return [
      ...(Array.isArray(studentSkills.technical) ? studentSkills.technical : []),
      ...(Array.isArray(studentSkills.tools) ? studentSkills.tools : []),
      ...(Array.isArray(studentSkills.soft) ? studentSkills.soft : []),
    ].filter((s) => typeof s === 'string' && s.trim().length > 0);
  }
  return [];
}

/**
 * Deterministically computes matched, missing required, and missing preferred skills.
 * @param {string[] | { technical?: string[], tools?: string[], soft?: string[] }} studentSkills
 * @param {{ requiredSkills?: string[], preferredSkills?: string[] }} job
 */
export function diffSkills(studentSkills, job = {}) {
  const flatCandidate = flattenSkills(studentSkills);
  const candidateCanonicalSet = new Set(
    flatCandidate.map(canonicalizeSkill).filter(Boolean)
  );

  const requiredSkills = Array.isArray(job.requiredSkills) ? job.requiredSkills : [];
  const preferredSkills = Array.isArray(job.preferredSkills) ? job.preferredSkills : [];

  const matchedSkills = [];
  const seenMatched = new Set();
  const missingRequiredSkills = [];
  const missingPreferredSkills = [];

  for (const skill of requiredSkills) {
    const canon = canonicalizeSkill(skill);
    if (!canon) continue;
    if (candidateCanonicalSet.has(canon)) {
      if (!seenMatched.has(canon)) {
        seenMatched.add(canon);
        matchedSkills.push(skill);
      }
    } else {
      missingRequiredSkills.push(skill);
    }
  }

  for (const skill of preferredSkills) {
    const canon = canonicalizeSkill(skill);
    if (!canon) continue;
    if (candidateCanonicalSet.has(canon)) {
      if (!seenMatched.has(canon)) {
        seenMatched.add(canon);
        matchedSkills.push(skill);
      }
    } else {
      missingPreferredSkills.push(skill);
    }
  }

  return {
    matchedSkills,
    missingRequiredSkills,
    missingPreferredSkills,
  };
}

function buildFallbackRecommendations(missingRequiredSkills, missingPreferredSkills) {
  const requiredRecs = missingRequiredSkills.map((skill) => ({
    skill,
    priority: 'high',
    reason: 'Listed as a mandatory requirement for the role.',
    actionableStep: `Complete a focused hands-on module or build a small feature demonstrating ${skill}.`,
  }));

  const preferredRecs = missingPreferredSkills.map((skill) => ({
    skill,
    priority: 'medium',
    reason: 'Listed as a preferred skill that strengthens your application.',
    actionableStep: `Review core ${skill} concepts and apply them in a sample project.`,
  }));

  return [...requiredRecs, ...preferredRecs];
}

/**
 * Performs deterministic skill-gap diffing plus AI (or fallback) learning recommendations.
 *
 * @param {{ studentSkills: string[] | object, job: object, resumeId?: string | null }} input
 * @param {{ generateStructuredJSON: Function, isAvailable?: () => boolean } | null} [provider]
 * @returns {Promise<import('zod').infer<typeof SkillGapAnalysisResultSchema>>}
 */
export async function analyzeSkillGap({ studentSkills, job, resumeId = null }, provider = null) {
  const jobId = String(job?._id ?? job?.id ?? job?.jobId ?? 'unknown');
  const { matchedSkills, missingRequiredSkills, missingPreferredSkills } = diffSkills(
    studentSkills,
    job
  );

  const hasMissing =
    missingRequiredSkills.length > 0 || missingPreferredSkills.length > 0;

  if (!hasMissing) {
    return SkillGapAnalysisResultSchema.parse({
      jobId,
      resumeId,
      matchedSkills,
      missingRequiredSkills,
      missingPreferredSkills,
      recommendations: [],
      status: 'completed',
    });
  }

  if (!provider || (typeof provider.isAvailable === 'function' && !provider.isAvailable())) {
    return SkillGapAnalysisResultSchema.parse({
      jobId,
      resumeId,
      matchedSkills,
      missingRequiredSkills,
      missingPreferredSkills,
      recommendations: buildFallbackRecommendations(
        missingRequiredSkills,
        missingPreferredSkills
      ),
      status: provider ? 'ai_unavailable' : 'fallback',
    });
  }

  try {
    const aiResult = await provider.generateStructuredJSON(
      SKILL_GAP_SYSTEM_PROMPT,
      buildSkillGapPrompt({
        matchedSkills,
        missingRequiredSkills,
        missingPreferredSkills,
        job,
      }),
      SkillGapRecommendationsAISchema
    );

    return SkillGapAnalysisResultSchema.parse({
      jobId,
      resumeId,
      matchedSkills,
      missingRequiredSkills,
      missingPreferredSkills,
      recommendations: aiResult.recommendations,
      status: 'completed',
    });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return SkillGapAnalysisResultSchema.parse({
        jobId,
        resumeId,
        matchedSkills,
        missingRequiredSkills,
        missingPreferredSkills,
        recommendations: buildFallbackRecommendations(
          missingRequiredSkills,
          missingPreferredSkills
        ),
        status: 'ai_unavailable',
      });
    }
    throw err;
  }
}

export const skillGap = {
  analyzeSkillGap,
  diffSkills,
  canonicalizeSkill,
  flattenSkills,
};
