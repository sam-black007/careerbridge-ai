import {
  AI_ERROR_CODES,
  AIRateLimitError,
  AIServiceError,
  AIUnavailableError,
  AIValidationError,
} from './errors.js';
import { GeminiAIProvider, MockAIProvider } from './geminiClient.js';
import { jobMatcher } from './jobMatcher.js';
import { resumeParser } from './resumeParser.js';
import * as schemas from './schemas.js';
import { skillGap } from './skillGapAnalyzer.js';

export async function analyzeResume(input, provider) {
  const resumeText =
    typeof input === 'string' ? input : (input?.resumeText ?? input?.extractedText ?? '');
  const resolvedProvider =
    provider ?? (typeof input === 'object' ? input?.provider : null) ?? new GeminiAIProvider();

  return resumeParser.analyzeResume(resumeText, resolvedProvider);
}

export async function matchJob(input = {}, provider) {
  const resolvedProvider = provider ?? input?.provider ?? new GeminiAIProvider();
  const result = await jobMatcher.evaluateJobMatch(
    {
      studentProfile: input.studentProfile,
      resumeAnalysis: input.resumeAnalysis ?? null,
      job: input.job,
    },
    resolvedProvider
  );

  return result.ranking;
}

export async function analyzeSkillGap(input = {}, provider) {
  const resolvedProvider = provider ?? input?.provider ?? new GeminiAIProvider();
  const studentSkills = input?.studentSkills ?? input?.studentProfile?.skills ?? [];

  return skillGap.analyzeSkillGap(
    {
      studentSkills,
      job: input.job,
      resumeId: input.resumeId ?? null,
    },
    resolvedProvider
  );
}

export {
  AI_ERROR_CODES,
  AIRateLimitError,
  AIServiceError,
  AIUnavailableError,
  AIValidationError,
  GeminiAIProvider,
  MockAIProvider,
  jobMatcher,
  resumeParser,
  schemas,
  skillGap,
};
