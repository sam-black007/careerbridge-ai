import { describe, expect, it } from 'vitest';
import {
  AIUnavailableError,
  MockAIProvider,
  jobMatcher,
  schemas,
} from '../../src/services/ai/index.js';
import { sanitizeProfileForAI } from '../../src/services/ai/prompts.js';

const baseJob = {
  title: 'Full Stack Developer',
  minCgpa: 7.5,
  allowedBranches: ['CSE', 'IT'],
  allowedDegrees: ['B.Tech', 'B.E.'],
  maxBacklogs: 1,
  graduationYears: [2027],
  requiredSkills: ['React', 'Node.js'],
  preferredSkills: ['Docker'],
  workAuthorizationRequired: true,
};

const eligibleStudent = {
  branch: 'CSE',
  degree: 'B.Tech',
  cgpa: 8.4,
  activeBacklogs: 0,
  graduationYear: 2027,
  workAuthorization: true,
  skills: ['React', 'Node.js', 'MongoDB'],
};

describe('jobMatcher & Fairness Guardrails', () => {
  it('strips protected personal attributes and PII in sanitizeProfileForAI', () => {
    const sanitized = sanitizeProfileForAI({
      name: 'Priya Sharma',
      email: 'priya@example.com',
      phone: '+91-9999999999',
      age: 21,
      gender: 'Female',
      race: 'Asian',
      religion: 'Hindu',
      nationality: 'Indian',
      maritalStatus: 'Single',
      dateOfBirth: '2005-05-10',
      photoUrl: 'https://example.com/photo.jpg',
      branch: 'CSE',
      cgpa: 8.4,
      nested: {
        dob: '2005-05-10',
        skills: ['React'],
      },
    });

    expect(sanitized).toEqual({
      branch: 'CSE',
      cgpa: 8.4,
      nested: {
        skills: ['React'],
      },
    });
  });

  it('produces identical AI prompts and scores regardless of protected attributes', async () => {
    const mock = new MockAIProvider({
      handler: () => ({
        breakdown: {
          skillRelevance: 90,
          projectRelevance: 80,
          experienceRelevance: 70,
          educationRelevance: 85,
        },
        matchedSkills: ['React', 'Node.js'],
        missingRequiredSkills: [],
        explanation: 'Strong alignment with full-stack requirements.',
      }),
    });

    const profileA = {
      ...eligibleStudent,
      age: 21,
      gender: 'Female',
      religion: 'None',
      nationality: 'Indian',
      maritalStatus: 'Single',
    };
    const profileB = {
      ...eligibleStudent,
      age: 29,
      gender: 'Male',
      religion: 'Other',
      nationality: 'US',
      maritalStatus: 'Married',
    };

    const resA = await jobMatcher.evaluateJobMatch(
      { studentProfile: profileA, job: baseJob },
      mock
    );
    const resB = await jobMatcher.evaluateJobMatch(
      { studentProfile: profileB, job: baseJob },
      mock
    );

    expect(mock.calls[0].userPrompt).toBe(mock.calls[1].userPrompt);
    expect(resA.ranking.overallScore).toBe(resB.ranking.overallScore);
    // 0.45*90 + 0.25*80 + 0.20*70 + 0.10*85 = 40.5 + 20 + 14 + 8.5 = 83
    expect(resA.ranking.overallScore).toBe(83);
  });

  it('enforces Layer 1 eligibility non-override invariant and skips AI call when ineligible', async () => {
    const mock = new MockAIProvider({
      responses: [
        {
          breakdown: {
            skillRelevance: 100,
            projectRelevance: 100,
            experienceRelevance: 100,
            educationRelevance: 100,
          },
          matchedSkills: ['React', 'Node.js'],
          missingRequiredSkills: [],
          explanation: 'Should never be called',
        },
      ],
    });

    const ineligibleStudent = {
      ...eligibleStudent,
      cgpa: 6.8,
      activeBacklogs: 2,
      degree: 'MCA',
      workAuthorization: false,
      skills: ['React'], // missing Node.js
    };

    const result = await jobMatcher.evaluateJobMatch(
      { studentProfile: ineligibleStudent, job: baseJob },
      mock
    );

    expect(schemas.JobMatchResultSchema.safeParse(result).success).toBe(true);
    expect(result.eligibility.isEligible).toBe(false);
    expect(result.eligibility.ineligibilityReasons.length).toBeGreaterThanOrEqual(4);
    expect(result.ranking.overallScore).toBeNull();
    expect(result.ranking.scoringStatus).toBe('skipped_ineligible');
    expect(mock.calls).toHaveLength(0);
  });

  it('degrades gracefully to ai_unavailable when eligible and provider fails', async () => {
    const failingMock = new MockAIProvider({
      error: new AIUnavailableError('Gemini timeout'),
    });

    const result = await jobMatcher.evaluateJobMatch(
      { studentProfile: eligibleStudent, job: baseJob },
      failingMock
    );

    expect(schemas.JobMatchResultSchema.safeParse(result).success).toBe(true);
    expect(result.eligibility.isEligible).toBe(true);
    expect(result.ranking.overallScore).toBeNull();
    expect(result.ranking.scoringStatus).toBe('ai_unavailable');
  });
});
