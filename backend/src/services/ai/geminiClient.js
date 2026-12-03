import { GoogleGenAI } from '@google/genai';
import {
  AI_ERROR_CODES,
  AIRateLimitError,
  AIServiceError,
  AIUnavailableError,
  AIValidationError,
} from './errors.js';
import { buildRepairPrompt } from './prompts.js';

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_TEMPERATURE = 0.1;
const MAX_TRANSIENT_RETRIES = 2;

/**
 * Strips optional markdown code fences around JSON output.
 * @param {string} raw
 * @returns {string}
 */
export function stripJsonFences(raw) {
  if (typeof raw !== 'string') {
    return '';
  }
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

/**
 * Formats Zod issues into a concise string for repair prompts and error details.
 * @param {import('zod').ZodError} zodError
 * @returns {string}
 */
function formatZodIssues(zodError) {
  return zodError.issues
    .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
    .join('; ');
}

/**
 * Parses raw text as JSON and validates against a Zod schema, performing at most
 * one repair attempt via `invokeModel` if the first response fails parsing or validation.
 *
 * @template T
 * @param {(prompt: string) => Promise<string>} invokeModel
 * @param {string} userPrompt
 * @param {import('zod').ZodType<T>} schema
 * @returns {Promise<T>}
 */
async function parseAndValidateWithRepair(invokeModel, userPrompt, schema) {
  const attemptParseAndValidate = (rawText) => {
    const cleaned = stripJsonFences(rawText);
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      return {
        ok: false,
        reason: `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}`,
      };
    }

    const result = schema.safeParse(parsed);
    if (!result.success) {
      return {
        ok: false,
        reason: `Schema validation failed: ${formatZodIssues(result.error)}`,
        issues: result.error.issues,
      };
    }
    return { ok: true, data: result.data };
  };

  const firstRaw = await invokeModel(userPrompt);
  const firstCheck = attemptParseAndValidate(firstRaw);
  if (firstCheck.ok) {
    return firstCheck.data;
  }

  // Single repair retry
  const repairPrompt = buildRepairPrompt({
    rawOutput: typeof firstRaw === 'string' ? firstRaw : String(firstRaw ?? ''),
    validationErrors: firstCheck.reason,
  });

  const repairedRaw = await invokeModel(repairPrompt);
  const repairedCheck = attemptParseAndValidate(repairedRaw);
  if (repairedCheck.ok) {
    return repairedCheck.data;
  }

  throw new AIValidationError(
    `AI response failed validation after single repair attempt: ${repairedCheck.reason}`,
    {
      details: (repairedCheck.issues || []).map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    }
  );
}

/**
 * Classifies upstream SDK/network errors into typed AIServiceError subclasses.
 * @param {unknown} err
 * @returns {AIServiceError}
 */
function classifyProviderError(err) {
  if (err instanceof AIServiceError) {
    return err;
  }

  const status = err?.status ?? err?.statusCode ?? err?.response?.status;
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (status === 429 || lower.includes('429') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return new AIRateLimitError('Gemini API rate limit exceeded.', { cause: err });
  }

  return new AIUnavailableError(
    `Gemini API request failed: ${message}`,
    { cause: err }
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new AIUnavailableError(`AI request timed out after ${timeoutMs}ms.`));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

export class GeminiAIProvider {
  /**
   * @param {object} [config]
   * @param {string} [config.apiKey]
   * @param {string} [config.model]
   * @param {number} [config.timeoutMs]
   * @param {object} [config.client] Optional injected @google/genai client for testing
   */
  constructor(config = {}) {
    this.providerName = 'gemini';
    this.apiKey = (config.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
    this.model = config.model ?? process.env.GEMINI_MODEL ?? DEFAULT_MODEL;
    const envTimeout = Number(
      process.env.AI_TIMEOUT_MS ?? process.env.AI_REQUEST_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS
    );
    this.timeoutMs =
      Number.isFinite(config.timeoutMs) && config.timeoutMs > 0
        ? config.timeoutMs
        : Number.isFinite(envTimeout) && envTimeout > 0
          ? envTimeout
          : DEFAULT_TIMEOUT_MS;

    this._client =
      config.client ??
      (this.isAvailable() ? new GoogleGenAI({ apiKey: this.apiKey }) : null);
  }

  /**
   * @returns {boolean}
   */
  isAvailable() {
    return Boolean(this.apiKey && this.apiKey !== 'replace-with-gemini-api-key');
  }

  /**
   * Generates and Zod-validates structured JSON from Gemini with bounded retry
   * on transient 429/503 errors and a single JSON repair retry on schema failure.
   *
   * @template T
   * @param {string} systemPrompt
   * @param {string} userPrompt
   * @param {import('zod').ZodType<T>} schema
   * @param {object} [options]
   * @returns {Promise<T>}
   */
  async generateStructuredJSON(systemPrompt, userPrompt, schema, options = {}) {
    if (!this.isAvailable() || !this._client) {
      throw new AIUnavailableError('GEMINI_API_KEY is not configured.');
    }

    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const temperature = options.temperature ?? DEFAULT_TEMPERATURE;
    const maxOutputTokens = options.maxOutputTokens;

    const invokeOnce = async (prompt) => {
      let lastError;
      for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
        try {
          const response = await withTimeout(
            this._client.models.generateContent({
              model: this.model,
              contents: prompt,
              config: {
                systemInstruction: systemPrompt,
                temperature,
                ...(maxOutputTokens ? { maxOutputTokens } : {}),
                responseMimeType: 'application/json',
              },
            }),
            timeoutMs
          );

          const text = typeof response?.text === 'function' ? response.text() : response?.text;
          if (typeof text !== 'string') {
            throw new AIUnavailableError('Gemini returned an empty response.');
          }
          return text;
        } catch (err) {
          lastError = classifyProviderError(err);
          const isTransient =
            lastError.code === AI_ERROR_CODES.AI_RATE_LIMITED ||
            lastError.code === AI_ERROR_CODES.AI_UNAVAILABLE;
          if (!isTransient || attempt === MAX_TRANSIENT_RETRIES) {
            throw lastError;
          }
          await sleep(50 * Math.pow(2, attempt));
        }
      }
      throw lastError;
    };

    return parseAndValidateWithRepair(invokeOnce, userPrompt, schema);
  }
}

/**
 * Deterministic mock AI provider for unit and integration tests.
 * Never makes network calls or requires GEMINI_API_KEY.
 */
export class MockAIProvider {
  /**
   * @param {object} [config]
   * @param {boolean} [config.available=true]
   * @param {Array<string|object|Error>} [config.responses] Queued responses or errors per model invocation
   * @param {(ctx: {systemPrompt: string, userPrompt: string, schema: import('zod').ZodType<any>, callIndex: number}) => any} [config.handler]
   * @param {Error} [config.error] Error to throw on every call
   */
  constructor(config = {}) {
    this.providerName = 'mock';
    this.available = config.available ?? true;
    this.responses = Array.isArray(config.responses) ? [...config.responses] : null;
    this.handler = config.handler ?? null;
    this.error = config.error ?? null;
    this.calls = [];
  }

  isAvailable() {
    return this.available;
  }

  async generateStructuredJSON(systemPrompt, userPrompt, schema, options = {}) {
    if (!this.isAvailable()) {
      throw new AIUnavailableError('MockAIProvider is configured as unavailable.');
    }

    if (this.error) {
      throw this.error;
    }

    const invokeMock = async (prompt) => {
      const callIndex = this.calls.length;
      this.calls.push({ systemPrompt, userPrompt: prompt, options });

      if (this.responses && this.responses.length > 0) {
        const next = this.responses.shift();
        if (next instanceof Error) {
          throw next;
        }
        return typeof next === 'string' ? next : JSON.stringify(next);
      }

      if (this.handler) {
        const out = await this.handler({
          systemPrompt,
          userPrompt: prompt,
          schema,
          callIndex,
        });
        if (out instanceof Error) {
          throw out;
        }
        return typeof out === 'string' ? out : JSON.stringify(out);
      }

      throw new AIUnavailableError('MockAIProvider has no configured response or handler.');
    };

    return parseAndValidateWithRepair(invokeMock, userPrompt, schema);
  }
}
