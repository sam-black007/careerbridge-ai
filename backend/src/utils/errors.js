import { ERROR_CODES } from '../../../shared/constants.js';

export class AppError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Request validation failed.', details = null) {
    super(400, ERROR_CODES.VALIDATION_ERROR, message, details);
  }
}

export class InvalidFileTypeError extends AppError {
  constructor(message = 'Only PDF files are allowed.', details = null) {
    super(400, ERROR_CODES.INVALID_FILE_TYPE, message, details);
  }
}

export class FileTooLargeError extends AppError {
  constructor(message = 'Uploaded file exceeds the 5 MB limit.', details = null) {
    super(413, ERROR_CODES.FILE_TOO_LARGE, message, details);
  }
}

export class PdfExtractionError extends AppError {
  constructor(
    message = 'Unable to extract sufficient text from PDF. Please upload a text-selectable PDF.',
    details = null
  ) {
    super(422, ERROR_CODES.PDF_EXTRACTION_FAILED, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required.', details = null) {
    super(401, ERROR_CODES.UNAUTHORIZED, message, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.', details = null) {
    super(403, ERROR_CODES.FORBIDDEN, message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Requested resource was not found.', details = null) {
    super(404, ERROR_CODES.NOT_FOUND, message, details);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict.', details = null) {
    super(409, ERROR_CODES.CONFLICT, message, details);
  }
}

export class UnprocessableEntityError extends AppError {
  constructor(message = 'Unprocessable entity.', details = null) {
    super(422, ERROR_CODES.UNPROCESSABLE_ENTITY, message, details);
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests. Please try again later.', details = null) {
    super(429, ERROR_CODES.RATE_LIMITED, message, details);
  }
}

export class AiUnavailableError extends AppError {
  constructor(message = 'AI service is currently unavailable.', details = null) {
    super(503, ERROR_CODES.AI_UNAVAILABLE, message, details);
  }
}

export class AiRateLimitError extends AppError {
  constructor(message = 'AI service rate limit exceeded. Please try again later.', details = null) {
    super(429, ERROR_CODES.AI_RATE_LIMITED, message, details);
  }
}

export class AiValidationError extends AppError {
  constructor(message = 'AI response failed schema validation.', details = null) {
    super(502, ERROR_CODES.AI_VALIDATION_ERROR, message, details);
  }
}
