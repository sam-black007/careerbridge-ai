import { User } from '../models/User.model.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Missing or malformed Authorization header.'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new UnauthorizedError('Authentication token is required.'));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(new UnauthorizedError('Invalid or expired authentication token.'));
    }

    const user = await User.findOne({ _id: payload.sub, isDeleted: false }).select(
      '_id email fullName role isActive tokenVersion status'
    );

    if (!user) {
      return next(new UnauthorizedError('Account not found.'));
    }

    if (!user.isActive || user.status === 'suspended' || user.status === 'deactivated') {
      return next(new UnauthorizedError('Account is inactive or suspended.'));
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      return next(new UnauthorizedError('Token has been revoked. Please log in again.'));
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
      tokenVersion: user.tokenVersion,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to access this resource.'));
    }

    return next();
  };
}
