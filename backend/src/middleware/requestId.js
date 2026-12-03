import { randomUUID } from 'node:crypto';

export function requestIdMiddleware(req, res, next) {
  const incoming = req.headers['x-request-id'];
  const requestId =
    typeof incoming === 'string' && incoming.trim().length > 0
      ? incoming.trim().slice(0, 64)
      : `req_${randomUUID().replace(/-/g, '').slice(0, 16)}`;

  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}
