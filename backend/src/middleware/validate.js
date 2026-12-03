import { ValidationError } from '../utils/errors.js';

export function validate(schemas = {}) {
  return (req, _res, next) => {
    const details = [];
    req.validated = req.validated || {};

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: ['params', ...issue.path].join('.'),
            message: issue.message,
          });
        }
      } else {
        req.validated.params = result.data;
        req.params = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: ['query', ...issue.path].join('.'),
            message: issue.message,
          });
        }
      } else {
        req.validated.query = result.data;
        req.query = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: ['body', ...issue.path].join('.'),
            message: issue.message,
          });
        }
      } else {
        req.validated.body = result.data;
        req.body = result.data;
      }
    }

    if (details.length > 0) {
      return next(new ValidationError('Request validation failed.', details));
    }

    return next();
  };
}
