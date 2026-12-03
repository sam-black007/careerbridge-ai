import multer from 'multer';
import { ERROR_CODES } from '../../../shared/constants.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: `Route ${req.method} ${req.originalUrl} not found.`,
      details: null,
      requestId: req.id || null,
    },
  });
}

export function errorHandler(err, req, res, _next) {
  const requestId = req.id || null;

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details ?? null,
        requestId,
      },
    });
  }

  // Multer upload errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: {
          code: ERROR_CODES.FILE_TOO_LARGE,
          message: 'Uploaded file exceeds the maximum allowed size of 5 MB.',
          details: null,
          requestId,
        },
      });
    }
    return res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: err.message || 'File upload validation failed.',
        details: null,
        requestId,
      },
    });
  }

  // MongoDB duplicate key error (E11000)
  if (err && (err.code === 11000 || err.code === 11001)) {
    const duplicateFields = err.keyPattern ? Object.keys(err.keyPattern) : [];
    return res.status(409).json({
      success: false,
      error: {
        code: ERROR_CODES.CONFLICT,
        message: 'A record with the same unique value already exists.',
        details: duplicateFields.length
          ? duplicateFields.map((field) => ({ field, message: 'Duplicate value' }))
          : null,
        requestId,
      },
    });
  }

  // Mongoose validation error
  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Database validation failed.',
        details,
        requestId,
      },
    });
  }

  // Mongoose CastError (invalid ObjectId, etc.)
  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: `Invalid value for ${err.path || 'identifier'}.`,
        details: [{ field: err.path || 'id', message: 'Invalid format' }],
        requestId,
      },
    });
  }

  // JWT errors if thrown directly
  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: {
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Invalid or expired authentication token.',
        details: null,
        requestId,
      },
    });
  }

  // SyntaxError for malformed JSON body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Malformed JSON request body.',
        details: null,
        requestId,
      },
    });
  }

  logger.error('Unhandled server error', {
    requestId,
    name: err?.name,
    message: err?.message,
  });

  return res.status(500).json({
    success: false,
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'An unexpected internal server error occurred.',
      details: null,
      requestId,
    },
  });
}
