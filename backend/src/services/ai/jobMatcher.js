import { AIServiceError } from './errors.js';
import {
  JOB_MATCH_SYSTEM_PROMPT,
  buildJobMatchPrompt,
  sanitizeProfileForAI,
} from './prompts.js';
import {
  JobMatchAIScoringSchema,
  JobMatchResultSchema,
} from './schemas.js';
import { canonicalizeSkill, diffSkills, flattenSkills } from './skillGapAnalyzer.js';

export const SCORING_WEIGHTS = Object.freeze({
  skillRelevance: 0.45,
  projectRelevance: 0.25,
  experienceRelevance: 0.20,
  educationRelevance: 0.10,
});

function normalizeToken(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

/**
 * Computes weighted 0-100 overall score deterministically from breakdown dimensions.
 * @param {{ skillRelevance: number, projectRelevance: number, experienceRelevance: number, educationRelevance: number }} breakdown
 * @returns {number}
 */
export function computeWeightedScore(breakdown) {
  const raw =
    SCORING_WEIGHTS.skillRelevance * breakdown.skillRelevance +
    SCORING_WEIGHTS.projectRelevance * breakdown.projectRelevance +
    SCORING_WEIGHTS.experienceRelevance * breakdown.experienceRelevance +
    SCORING_WEIGHTS.educationRelevance * breakdown.educationRelevance;

  return Math.max(0, Math.min(100, Math.round(raw)));
}

/**
 * Layer 1 deterministic eligibility gate.
 * Evaluates minCgpa, allowedBranches, allowedDegrees, maxBacklogs,
 * graduationYears, requiredSkills, and workAuthorizationRequired.
 *
 * @param {object} studentProfile
 * @param {object | null | undefined} resumeAnalysis
 * @param {object} job
 */
export function evaluateLayer1Eligibility(studentProfile = {}, resumeAnalysis = null, job = {}) {
  const ineligibilityReasons = [];

  // 1. minCgpa
  const actualCgpa =
    studentProfile.cgpa !== undefined && studentProfile.cgpa !== null
      ? Number(studentProfile.cgpa)
      : null;
  const requiredCgpa =
    job.minCgpa !== undefined && job.minCgpa !== null ? Number(job.minCgpa) : null;
  let cgpaPassed = true;
  if (requiredCgpa !== null) {
    if (actualCgpa === null || Number.isNaN(actualCgpa)) {
      cgpaPassed = false;
      ineligibilityReasons.push(`CGPA not provided (minimum required ${requiredCgpa.toFixed(2)})`);
    } else if (actualCgpa < requiredCgpa) {
      cgpaPassed = false;
      ineligibilityReasons.push(
        `CGPA ${actualCgpa.toFixed(2)} is below minimum required ${requiredCgpa.toFixed(2)}`
      );
    }
  }

  // 2. allowedBranches
  const allowedBranches = Array.isArray(job.allowedBranches) ? job.allowedBranches : [];
  const actualBranch = studentProfile.branch ?? null;
  let branchPassed = true;
  if (allowedBranches.length > 0) {
    const normalizedAllowed = allowedBranches.map(normalizeToken);
    if (!actualBranch || !normalizedAllowed.includes(normalizeToken(actualBranch))) {
      branchPassed = false;
      ineligibilityReasons.push(
        actualBranch
          ? `Branch '${actualBranch}' is not in allowed branches`
          : 'Branch not provided'
      );
    }
  }

  // 3. allowedDegrees
  const allowedDegrees = Array.isArray(job.allowedDegrees) ? job.allowedDegrees : [];
  const actualDegree = studentProfile.degree ?? null;
  let degreePassed = true;
  if (allowedDegrees.length > 0) {
    const normalizedAllowedDegrees = allowedDegrees.map(normalizeToken);
    if (!actualDegree || !normalizedAllowedDegrees.includes(normalizeToken(actualDegree))) {
      degreePassed = false;
      ineligibilityReasons.push(
        actualDegree
          ? `Degree '${actualDegree}' is not in allowed degrees`
          : 'Degree not provided'
      );
    }
  }

  // 4. maxBacklogs
  const maxBacklogs =
    job.maxBacklogs !== undefined && job.maxBacklogs !== null
      ? Number(job.maxBacklogs)
      : null;
  const rawBacklogs = studentProfile.activeBacklogs ?? studentProfile.backlogs;
  const actualBacklogs =
    rawBacklogs !== undefined && rawBacklogs !== null ? Number(rawBacklogs) : null;
  let backlogsPassed = true;
  if (maxBacklogs !== null) {
    if (actualBacklogs === null || Number.isNaN(actualBacklogs)) {
      backlogsPassed = false;
      ineligibilityReasons.push(`Active backlogs not provided (maximum allowed ${maxBacklogs})`);
    } else if (actualBacklogs > maxBacklogs) {
      backlogsPassed = false;
      ineligibilityReasons.push(
        `Active backlogs (${actualBacklogs}) exceed maximum allowed (${maxBacklogs})`
      );
    }
  }

  // 5. graduationYears
  const rawGradYears = Array.isArray(job.graduationYears)
    ? job.graduationYears
    : Array.isArray(job.eligibleGraduationYears)
      ? job.eligibleGraduationYears
      : [];
  const allowedGradYears = rawGradYears.map(Number).filter((n) => !Number.isNaN(n));
  const actualGradYear =
    studentProfile.graduationYear !== undefined && studentProfile.graduationYear !== null
      ? Number(studentProfile.graduationYear)
      : null;
  let gradYearPassed = true;
  if (allowedGradYears.length > 0) {
    if (actualGradYear === null || !allowedGradYears.includes(actualGradYear)) {
      gradYearPassed = false;
      ineligibilityReasons.push(
        actualGradYear !== null
          ? `Graduation year ${actualGradYear} is not eligible`
          : 'Graduation year not provided'
      );
    }
  }

  // 6. requiredSkills
  const combinedSkills = [
    ...flattenSkills(studentProfile.skills),
    ...flattenSkills(resumeAnalysis?.skills),
  ];
  const { matchedSkills, missingRequiredSkills } = diffSkills(combinedSkills, job);
  const requiredSkillsList = Array.isArray(job.requiredSkills) ? job.requiredSkills : [];
  const requiredSkillsPassed = missingRequiredSkills.length === 0;
  if (!requiredSkillsPassed) {
    ineligibilityReasons.push(
      `Missing required skills: ${missingRequiredSkills.join(', ')}`
    );
  }

  // 7. workAuthorizationRequired
  const workAuthRequired = Boolean(job.workAuthorizationRequired);
  const actualWorkAuth =
    studentProfile.workAuthorization !== undefined
      ? Boolean(studentProfile.workAuthorization)
      : studentProfile.isWorkAuthorized !== undefined
        ? Boolean(studentProfile.isWorkAuthorized)
        : null;
  let workAuthPassed = true;
  if (workAuthRequired && actualWorkAuth !== true) {
    workAuthPassed = false;
    ineligibilityReasons.push('Required work authorization is missing');
  }

  const isEligible = ineligibilityReasons.length === 0;

  return {
    eligibility: {
      isEligible,
      ineligibilityReasons,
      gateChecks: {
        cgpa: { passed: cgpaPassed, required: requiredCgpa, actual: actualCgpa },
        branch: { passed: branchPassed, allowed: allowedBranches, actual: actualBranch },
        degree: { passed: degreePassed, allowed: allowedDegrees, actual: actualDegree },
        backlogs: { passed: backlogsPassed, maxAllowed: maxBacklogs, actual: actualBacklogs },
        graduationYear: {
          passed: gradYearPassed,
          allowed: allowedGradYears,
          actual: actualGradYear,
        },
        requiredSkills: {
          passed: requiredSkillsPassed,
          required: requiredSkillsList,
          missing: missingRequiredSkills,
        },
        workAuthorization: {
          passed: workAuthPassed,
          required: workAuthRequired,
          actual: actualWorkAuth,
        },
      },
    },
    matchedSkills,
    missingRequiredSkills,
  };
}

/**
 * Grounds AI-reported matchedSkills against deterministic candidate + job matched skills,
 * preventing prompt injections from fabricating arbitrary skills.
 * Falls back to deterministic matchedSkills if no AI skill is verified.
 *
 * @param {string[]} aiMatchedSkills
 * @param {string[]} deterministicMatchedSkills
 * @returns {string[]}
 */
function groundMatchedSkills(aiMatchedSkills, deterministicMatchedSkills) {
  if (!Array.isArray(aiMatchedSkills) || aiMatchedSkills.length === 0) {
    return deterministicMatchedSkills;
  }

  const allowedCanonical = new Set(
    deterministicMatchedSkills.map(canonicalizeSkill).filter(Boolean)
  );
  if (allowedCanonical.size === 0) {
    return deterministicMatchedSkills;
  }

  const seen = new Set();
  const verified = [];
  for (const skill of aiMatchedSkills) {
    const canon = canonicalizeSkill(skill);
    if (!canon || !allowedCanonical.has(canon) || seen.has(canon)) {
      continue;
    }
    seen.add(canon);
    verified.push(skill.trim());
  }

  return verified.length > 0 ? verified : deterministicMatchedSkills;
}

function buildDegradedRanking({ matchedSkills, missingRequiredSkills, scoringStatus, explanation }) {
  return {
    overallScore: null,
    breakdown: {
      skillRelevance: null,
      projectRelevance: null,
      experienceRelevance: null,
      educationRelevance: null,
    },
    matchedSkills,
    missingRequiredSkills,
    explanation,
    scoringStatus,
  };
}

/**
 * Evaluates a candidate against a job using Layer 1 deterministic eligibility
 * followed by Layer 2 AI weighted scoring (when eligible and AI is available).
 *
 * @param {{ studentProfile: object, resumeAnalysis?: object | null, job: object }} input
 * @param {{ generateStructuredJSON: Function, isAvailable?: () => boolean } | null} [provider]
 * @returns {Promise<import('zod').infer<typeof JobMatchResultSchema>>}
 */
export async function evaluateJobMatch(
  { studentProfile, resumeAnalysis = null, job },
  provider = null
) {
  const { eligibility, matchedSkills, missingRequiredSkills } = evaluateLayer1Eligibility(
    studentProfile,
    resumeAnalysis,
    job
  );

  // Non-override invariant: ineligible candidates never receive an AI ranking score.
  if (!eligibility.isEligible) {
    return JobMatchResultSchema.parse({
      eligibility,
      ranking: buildDegradedRanking({
        matchedSkills,
        missingRequiredSkills,
        scoringStatus: 'skipped_ineligible',
        explanation:
          'Candidate does not meet mandatory eligibility criteria; AI ranking score skipped.',
      }),
    });
  }

  if (!provider || (typeof provider.isAvailable === 'function' && !provider.isAvailable())) {
    return JobMatchResultSchema.parse({
      eligibility,
      ranking: buildDegradedRanking({
        matchedSkills,
        missingRequiredSkills,
        scoringStatus: 'ai_unavailable',
        explanation:
          'Candidate is eligible, but AI scoring is currently unavailable.',
      }),
    });
  }

  try {
    const sanitizedProfile = sanitizeProfileForAI(studentProfile);
    const sanitizedResume = resumeAnalysis ? sanitizeProfileForAI(resumeAnalysis) : null;

    const aiScore = await provider.generateStructuredJSON(
      JOB_MATCH_SYSTEM_PROMPT,
      buildJobMatchPrompt({
        sanitizedProfile,
        resumeAnalysis: sanitizedResume,
        job,
      }),
      JobMatchAIScoringSchema
    );

    const overallScore = computeWeightedScore(aiScore.breakdown);
    const groundedMatchedSkills = groundMatchedSkills(
      aiScore.matchedSkills,
      matchedSkills
    );

    return JobMatchResultSchema.parse({
      eligibility,
      ranking: {
        overallScore,
        breakdown: aiScore.breakdown,
        matchedSkills: groundedMatchedSkills,
        missingRequiredSkills,
        explanation: aiScore.explanation,
        scoringStatus: 'completed',
      },
    });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return JobMatchResultSchema.parse({
        eligibility,
        ranking: buildDegradedRanking({
          matchedSkills,
          missingRequiredSkills,
          scoringStatus: 'ai_unavailable',
          explanation:
            'Candidate is eligible, but AI scoring could not be completed at this time.',
        }),
      });
    }
    throw err;
  }
}

export const jobMatcher = {
  evaluateJobMatch,
  evaluateLayer1Eligibility,
  computeWeightedScore,
  SCORING_WEIGHTS,
};
