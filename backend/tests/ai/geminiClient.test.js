import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  AI_ERROR_CODES,
  AIRateLimitError,
  AIServiceError,
  AIUnavailableError,
  AIValidationError,
  GeminiAIProvider,
  MockAIProvider,
} from '../../src/services/ai/index.js';

const SampleSchema = z.object({
  title: z.string(),
  score: z.number().min(0).max(100),
});

describe('AIServiceError & Providers', () => {
  it('sets canonical code, statusCode, and retryable on AIServiceError variants', () => {
    const unavail = new AIUnavailableError();
    expect(unavail).toBeInstanceOf(AIServiceError);
    expect(unavail.code).toBe(AI_ERROR_CODES.AI_UNAVAILABLE);
    expect(unavail.statusCode).toBe(503);
    expect(unavail.retryable).toBe(true);

    const rateLimited = new AIRateLimitError();
    expect(rateLimited).toBeInstanceOf(AIServiceError);
    expect(rateLimited.code).toBe(AI_ERROR_CODES.AI_RATE_LIMITED);
    expect(rateLimited.statusCode).toBe(429);
    expect(rateLimited.retryable).toBe(true);

    const validationErr = new AIValidationError();
    expect(validationErr).toBeInstanceOf(AIServiceError);
    expect(validationErr.code).toBe(AI_ERROR_CODES.AI_VALIDATION_ERROR);
    expect(validationErr.statusCode).toBe(502);
    expect(validationErr.retryable).toBe(false);
  });

  it('GeminiAIProvider reports unavailable when API key is missing or placeholder', async () => {
    const provider = new GeminiAIProvider({ apiKey: '' });
    expect(provider.isAvailable()).toBe(false);
    await expect(
      provider.generateStructuredJSON('sys', 'user', SampleSchema)
    ).rejects.toMatchObject({
      code: 'AI_UNAVAILABLE',
      statusCode: 503,
      retryable: true,
    });

    const placeholderProvider = new GeminiAIProvider({
      apiKey: 'replace-with-gemini-api-key',
    });
    expect(placeholderProvider.isAvailable()).toBe(false);
  });

  it('strips markdown JSON fences and validates output', async () => {
    const mock = new MockAIProvider({
      responses: ['```json\n{"title": "Engineer", "score": 88}\n```'],
    });

    const result = await mock.generateStructuredJSON('sys', 'user', SampleSchema);
    expect(result).toEqual({ title: 'Engineer', score: 88 });
    expect(mock.calls).toHaveLength(1);
  });

  it('performs a single JSON repair retry when first output fails schema validation', async () => {
    const mock = new MockAIProvider({
      responses: [
        '{"title": "Engineer", "score": 150}', // invalid: score > 100
        '{"title": "Engineer", "score": 90}',  // repaired
      ],
    });

    const result = await mock.generateStructuredJSON('sys', 'user', SampleSchema);
    expect(result).toEqual({ title: 'Engineer', score: 90 });
    expect(mock.calls).toHaveLength(2);
    expect(mock.calls[1].userPrompt).toContain('failed schema validation');
  });

  it('throws AIValidationError after a single failed repair retry', async () => {
    const mock = new MockAIProvider({
      responses: [
        'not valid json',
        '{"title": 123}', // still invalid after repair
        '{"title": "Should not be called", "score": 50}',
      ],
    });

    await expect(
      mock.generateStructuredJSON('sys', 'user', SampleSchema)
    ).rejects.toMatchObject({
      code: 'AI_VALIDATION_ERROR',
      statusCode: 502,
      retryable: false,
    });
    expect(mock.calls).toHaveLength(2);
  });

  it('classifies 429 rate-limit errors from Gemini client as AI_RATE_LIMITED', async () => {
    const fakeClient = {
      models: {
        generateContent: async () => {
          const err = new Error('429 RESOURCE_EXHAUSTED');
          err.status = 429;
          throw err;
        },
      },
    };

    const provider = new GeminiAIProvider({
      apiKey: 'test-key',
      client: fakeClient,
      timeoutMs: 1000,
    });

    await expect(
      provider.generateStructuredJSON('sys', 'user', SampleSchema)
    ).rejects.toMatchObject({
      code: 'AI_RATE_LIMITED',
      statusCode: 429,
      retryable: true,
    });
  });
});
