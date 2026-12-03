/**
 * Versioned, bias-free, grounded prompt templates and profile sanitization
 * for CareerBridge AI.
 */

export const PROMPT_VERSION = '1.0.0';

const PROTECTED_AND_PII_KEYS = new Set([
  'age',
  'gender',
  'sex',
  'race',
  'ethnicity',
  'religion',
  'nationality',
  'citizenship',
  'maritalStatus',
  'marital_status',
  'dateOfBirth',
  'date_of_birth',
  'dob',
  'birthDate',
  'birth_date',
  'photo',
  'photoUrl',
  'photo_url',
  'avatar',
  'avatarUrl',
  'name',
  'fullName',
  'full_name',
  'firstName',
  'first_name',
  'lastName',
  'last_name',
  'email',
  'phone',
  'phoneNumber',
  'phone_number',
  'mobile',
  'address',
  'street',
  'pincode',
  'zip',
  'ssn',
  'aadhar',
  'pan',
  'passport',
]);

/**
 * Recursively strips protected personal characteristics and direct PII
 * before sending any candidate data to an AI provider.
 *
 * @param {Record<string, unknown> | null | undefined} profile
 * @returns {Record<string, unknown>}
 */
export function sanitizeProfileForAI(profile) {
  if (!profile || typeof profile !== 'object') {
    return {};
  }

  const sanitizeValue = (value) => {
    if (Array.isArray(value)) {
      return value.map(sanitizeValue);
    }
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      const cleaned = {};
      for (const [key, val] of Object.entries(value)) {
        if (PROTECTED_AND_PII_KEYS.has(key)) {
          continue;
        }
        cleaned[key] = sanitizeValue(val);
      }
      return cleaned;
    }
    return value;
  };

  return sanitizeValue(profile);
}

export const RESUME_SYSTEM_PROMPT = `You are a strict, factual resume parser for CareerBridge AI.
Your task is to extract structured information ONLY from the provided resume text.

CRITICAL GROUNDING RULES:
1. Extract ONLY facts explicitly stated in the resume text. NEVER fabricate, infer, extrapolate, or guess any information.
2. If a scalar field (such as summary, institution, degree, fieldOfStudy, startYear, endYear, cgpa, title, organization, duration, name, description) is not explicitly present, set it to null.
3. If a list section (such as skills, education, experience, projects, certifications) has no items in the resume text, return an empty array [].
4. List any absent standard sections (e.g., "certifications", "experience", "projects", "education", "skills", "summary") in "missingSections".
5. NEVER extract or include protected personal attributes (age, date of birth, gender, race, ethnicity, religion, nationality, marital status, or photos).
6. Return ONLY valid JSON matching the required schema, with no markdown fences or commentary.`;

export function buildResumeAnalysisPrompt(extractedText) {
  return `Extract structured resume data from the following resume text.
Remember: strictly ground every field in the text below. Missing fields MUST be null or [].

Required JSON shape:
{
  "summary": string | null,
  "skills": { "technical": string[], "tools": string[], "soft": string[] },
  "education": [{ "institution": string | null, "degree": string | null, "fieldOfStudy": string | null, "startYear": number | null, "endYear": number | null, "cgpa": number | null }],
  "experience": [{ "title": string | null, "organization": string | null, "duration": string | null, "highlights": string[] }],
  "projects": [{ "name": string | null, "technologies": string[], "description": string | null }],
  "certifications": string[],
  "missingSections": string[],
  "analysisStatus": "completed"
}

RESUME TEXT:
"""
${extractedText}
"""`;
}

export const JOB_MATCH_SYSTEM_PROMPT = `You are an objective, bias-free technical recruiter assistant for CareerBridge AI.
Evaluate how well an anonymized candidate profile matches a job description across four dimensions, each scored from 0 to 100:
- skillRelevance (0-100): alignment with requiredSkills and preferredSkills
- projectRelevance (0-100): relevance of candidate projects and technologies to the role
- experienceRelevance (0-100): relevance of internships/work history to the role
- educationRelevance (0-100): alignment of degree/branch/academic background to the role

FAIRNESS & GROUNDING RULES:
1. Base your evaluation strictly on job-relevant qualifications present in the anonymized candidate data.
2. NEVER infer, assume, or weight protected attributes (age, gender, race, religion, nationality, marital status).
3. Do not fabricate skills or experience not present in the candidate data.
4. Return ONLY valid JSON matching the required schema.`;

export function buildJobMatchPrompt({ sanitizedProfile, resumeAnalysis, job }) {
  const payload = {
    candidate: {
      profile: sanitizeProfileForAI(sanitizedProfile),
      resume: resumeAnalysis ? sanitizeProfileForAI(resumeAnalysis) : null,
    },
    job: {
      title: job?.title ?? null,
      description: job?.description ?? null,
      requiredSkills: job?.requiredSkills ?? [],
      preferredSkills: job?.preferredSkills ?? [],
      allowedBranches: job?.allowedBranches ?? [],
      allowedDegrees: job?.allowedDegrees ?? [],
      minCgpa: job?.minCgpa ?? null,
    },
  };

  return `Score the anonymized candidate against the job below.
Return JSON with this exact shape:
{
  "breakdown": {
    "skillRelevance": number (0-100),
    "projectRelevance": number (0-100),
    "experienceRelevance": number (0-100),
    "educationRelevance": number (0-100)
  },
  "matchedSkills": string[],
  "missingRequiredSkills": string[],
  "explanation": string
}

INPUT:
${JSON.stringify(payload, null, 2)}`;
}

export const SKILL_GAP_SYSTEM_PROMPT = `You are a career coach for CareerBridge AI.
Given a deterministic list of matched skills, missing required skills, and missing preferred skills for a target job, generate concise, actionable learning recommendations.

RULES:
1. Prioritize missing required skills as "high", and missing preferred skills as "medium" or "low".
2. Only reference skills from the provided missing skill lists or directly related fundamentals.
3. Return ONLY valid JSON matching the required schema.`;

export function buildSkillGapPrompt({
  matchedSkills,
  missingRequiredSkills,
  missingPreferredSkills,
  job,
}) {
  return `Generate actionable skill-gap recommendations for the following job.
Return JSON with this exact shape:
{
  "recommendations": [
    {
      "skill": string,
      "priority": "high" | "medium" | "low",
      "reason": string,
      "actionableStep": string
    }
  ]
}

JOB: ${job?.title ?? 'Target Role'}
MATCHED SKILLS: ${JSON.stringify(matchedSkills)}
MISSING REQUIRED SKILLS: ${JSON.stringify(missingRequiredSkills)}
MISSING PREFERRED SKILLS: ${JSON.stringify(missingPreferredSkills)}`;
}

export function buildRepairPrompt({ rawOutput, validationErrors }) {
  return `Your previous JSON response failed schema validation.
Fix the JSON so it strictly conforms to the schema and contains ONLY valid JSON (no markdown fences, no prose).

Validation errors:
${validationErrors}

Previous output:
${rawOutput}`;
}
