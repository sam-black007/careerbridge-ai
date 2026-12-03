/**
 * Typed error hierarchy for CareerBridge AI services.
 * Maps to canonical error codes in docs/contracts/ERROR_RESPONSE_CONTRACT.md.
 */

export const AI_ERROR_CODES = Object.freeze({
  AI_UNAVAILABLE: 'AI_UNAVAILABLE',
  AI_RATE_LIMITED: 'AI_RATE_LIMITED',
  AI_VALIDATION_ERROR: 'AI_VALIDATION_ERROR',
});

const DEFAULT_STATUS_BY_CODE = Object.freeze({
  [AI_ERROR_CODES.AI_UNAVAILABLE]: 503,
  [AI_ERROR_CODES.AI_RATE_LIMITED]: 429,
  [AI_ERROR_CODES.AI_VALIDATION_ERROR]: 502,
});

const DEFAULT_RETRYABLE_BY_CODE = Object.freeze({
  [AI_ERROR_CODES.AI_UNAVAILABLE]: true,
  [AI_ERROR_CODES.AI_RATE_LIMITED]: true,
  [AI_ERROR_CODES.AI_VALIDATION_ERROR]: false,
});

export class AIServiceError extends Error {
  /**
   * @param {string} message
   * @param {object} [options]
   * @param {'AI_UNAVAILABLE'|'AI_RATE_LIMITED'|'AI_VALIDATION_ERROR'} [options.code='AI_UNAVAILABLE']
   * @param {number} [options.statusCode]
   * @param {boolean} [options.retryable]
   * @param {unknown} [options.cause]
   * @param {Array<{field?: string, message: string}>|null} [options.details]
   */
  constructor(
    message,
    {
      code = AI_ERROR_CODES.AI_UNAVAILABLE,
      statusCode,
      retryable,
      cause,
      details = null,
    } = {}
  ) {
    super(message, cause !== undefined ? { cause } : undefined);
    this.name = 'AIServiceError';
    this.code = code;
    this.statusCode =
      statusCode ?? DEFAULT_STATUS_BY_CODE[code] ?? 503;
    this.retryable =
      retryable ?? DEFAULT_RETRYABLE_BY_CODE[code] ?? false;
    this.details = details;
  }
}

export class AIUnavailableError extends AIServiceError {
  constructor(message = 'AI service is currently unavailable.', options = {}) {
    super(message, {
      ...options,
      code: AI_ERROR_CODES.AI_UNAVAILABLE,
      statusCode: options.statusCode ?? 503,
      retryable: options.retryable ?? true,
    });
    this.name = 'AIUnavailableError';
  }
}

export class AIRateLimitError extends AIServiceError {
  constructor(message = 'AI service rate limit exceeded.', options = {}) {
    super(message, {
      ...options,
      code: AI_ERROR_CODES.AI_RATE_LIMITED,
      statusCode: options.statusCode ?? 429,
      retryable: options.retryable ?? true,
    });
    this.name = 'AIRateLimitError';
  }
}

export class AIValidationError extends AIServiceError {
  constructor(message = 'AI output failed schema validation.', options = {}) {
    super(message, {
      ...options,
      code: AI_ERROR_CODES.AI_VALIDATION_ERROR,
      statusCode: options.statusCode ?? 502,
      retryable: options.retryable ?? false,
    });
    this.name = 'AIValidationError';
  }
}
