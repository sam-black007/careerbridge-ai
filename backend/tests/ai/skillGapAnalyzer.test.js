import { describe, expect, it } from 'vitest';
import {
  AIUnavailableError,
  MockAIProvider,
  schemas,
  skillGap,
} from '../../src/services/ai/index.js';

const sampleJob = {
  id: 'job-101',
  title: 'Backend Engineer',
  requiredSkills: ['Node.js', 'TypeScript', 'PostgreSQL'],
  preferredSkills: ['Docker', 'React'],
};

describe('skillGap.analyzeSkillGap', () => {
  it('normalizes skill aliases deterministically and uses AI recommendations when available', async () => {
    const mock = new MockAIProvider({
      responses: [
        {
          recommendations: [
            {
              skill: 'TypeScript',
              priority: 'high',
              reason: 'Required for type-safe backend services.',
              actionableStep: 'Migrate an Express module to strict TypeScript.',
            },
          ],
        },
      ],
    });

    const result = await skillGap.analyzeSkillGap(
      {
        studentSkills: ['nodejs', 'reactjs'],
        job: sampleJob,
        resumeId: 'res-202',
      },
      mock
    );

    expect(schemas.SkillGapAnalysisResultSchema.safeParse(result).success).toBe(true);
    expect(result.matchedSkills).toEqual(['Node.js', 'React']);
    expect(result.missingRequiredSkills).toEqual(['TypeScript', 'PostgreSQL']);
    expect(result.missingPreferredSkills).toEqual(['Docker']);
    expect(result.status).toBe('completed');
    expect(result.recommendations).toHaveLength(1);
  });

  it('degrades gracefully to deterministic fallback recommendations when AI is unavailable', async () => {
    const failingMock = new MockAIProvider({
      error: new AIUnavailableError('Service down'),
    });

    const result = await skillGap.analyzeSkillGap(
      {
        studentSkills: ['Node.js'],
        job: sampleJob,
      },
      failingMock
    );

    expect(schemas.SkillGapAnalysisResultSchema.safeParse(result).success).toBe(true);
    expect(result.status).toBe('ai_unavailable');
    expect(result.missingRequiredSkills).toEqual(['TypeScript', 'PostgreSQL']);
    expect(result.missingPreferredSkills).toEqual(['Docker', 'React']);
    expect(result.recommendations.length).toBe(4);
    expect(result.recommendations[0].priority).toBe('high');
  });
});
