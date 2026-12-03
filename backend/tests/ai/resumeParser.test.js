import { describe, expect, it } from 'vitest';
import {
  MockAIProvider,
  resumeParser,
  schemas,
} from '../../src/services/ai/index.js';

describe('resumeParser.analyzeResume', () => {
  it('returns validated ResumeAnalysisResult with missing fields as null or []', async () => {
    const mock = new MockAIProvider({
      responses: [
        {
          summary: null,
          skills: {
            technical: ['JavaScript', 'React'],
            tools: ['Git'],
            soft: [],
          },
          education: [
            {
              institution: 'ABC Institute of Technology',
              degree: 'B.Tech',
              fieldOfStudy: 'Computer Science',
              startYear: null,
              endYear: 2027,
              cgpa: null,
            },
          ],
          experience: [],
          projects: [],
          certifications: [],
          missingSections: ['summary', 'experience', 'projects', 'certifications'],
          analysisStatus: 'completed',
        },
      ],
    });

    const result = await resumeParser.analyzeResume(
      'ABC Institute of Technology\x00\n\n\n\nB.Tech Computer Science 2027\nSkills: JavaScript, React, Git',
      mock
    );

    expect(schemas.ResumeAnalysisResultSchema.safeParse(result).success).toBe(true);
    expect(result.summary).toBeNull();
    expect(result.education[0].cgpa).toBeNull();
    expect(result.experience).toEqual([]);
    expect(result.certifications).toEqual([]);
    expect(mock.calls[0].userPrompt).not.toContain('\x00');
  });

  it('rejects empty resume text with AIValidationError', async () => {
    const mock = new MockAIProvider({ responses: [] });
    await expect(resumeParser.analyzeResume('   \n\t  ', mock)).rejects.toMatchObject({
      code: 'AI_VALIDATION_ERROR',
      statusCode: 502,
    });
    expect(mock.calls).toHaveLength(0);
  });
});
