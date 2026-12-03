import { AIValidationError } from './errors.js';
import {
  RESUME_SYSTEM_PROMPT,
  buildResumeAnalysisPrompt,
  sanitizePromptText,
} from './prompts.js';
import { ResumeAnalysisResultSchema } from './schemas.js';

const MAX_RESUME_CHARS = 24000;

/**
 * Normalizes raw extracted resume text (NFKC, strips control chars, collapses whitespace).
 * @param {string} rawText
 * @returns {string}
 */
export function normalizeResumeText(rawText) {
  if (typeof rawText !== 'string') {
    return '';
  }

  const normalized = rawText
    .normalize('NFKC')
    .replace(/\x00/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  return normalized.length > MAX_RESUME_CHARS
    ? normalized.slice(0, MAX_RESUME_CHARS)
    : normalized;
}

/**
 * Analyzes extracted resume text using the given AI provider and returns a
 * schema-validated, strictly grounded ResumeAnalysisResult.
 *
 * @param {string} extractedText
 * @param {{ generateStructuredJSON: Function, isAvailable?: () => boolean }} provider
 * @returns {Promise<import('zod').infer<typeof ResumeAnalysisResultSchema>>}
 */
export async function analyzeResume(extractedText, provider) {
  const normalizedText = normalizeResumeText(extractedText);
  if (!normalizedText || !sanitizePromptText(normalizedText, MAX_RESUME_CHARS)) {
    throw new AIValidationError('Resume text is empty and cannot be analyzed.');
  }

  if (!provider || typeof provider.generateStructuredJSON !== 'function') {
    throw new TypeError('A valid AI provider with generateStructuredJSON is required.');
  }

  const result = await provider.generateStructuredJSON(
    RESUME_SYSTEM_PROMPT,
    buildResumeAnalysisPrompt(normalizedText),
    ResumeAnalysisResultSchema
  );

  return ResumeAnalysisResultSchema.parse(result);
}

export const resumeParser = {
  analyzeResume,
  normalizeResumeText,
};
