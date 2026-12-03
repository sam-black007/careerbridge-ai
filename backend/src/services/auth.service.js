import { ROLES } from '../../../shared/constants.js';
import { User } from '../models/User.model.js';
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../utils/errors.js';
import { signAccessToken } from '../utils/jwt.js';
import { comparePassword, hashPassword } from '../utils/password.js';

function toAuthUserDto(user) {
  return {
    id: String(user._id),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };
}

export async function register({ email, password, fullName, role }) {
  if (role === ROLES.ADMIN) {
    throw new ForbiddenError('Public registration is not permitted for admin accounts.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ConflictError('An account with this email already exists.');
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    email: normalizedEmail,
    passwordHash,
    fullName: fullName.trim(),
    role,
  });

  const token = signAccessToken(user);
  return {
    token,
    user: toAuthUserDto(user),
  };
}

export async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail, isDeleted: false }).select(
    '+passwordHash'
  );

  if (!user) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  if (!user.isActive || user.status === 'suspended' || user.status === 'deactivated') {
    throw new UnauthorizedError('Account is inactive or suspended.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAccessToken(user);
  return {
    token,
    user: toAuthUserDto(user),
  };
}

export async function logout(userId) {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
  return { message: 'Logged out' };
}

export async function getMe(userId) {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) {
    throw new UnauthorizedError('Account not found.');
  }
  return {
    id: String(user._id),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
  };
}

export async function updatePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findOne({ _id: userId, isDeleted: false }).select('+passwordHash');
  if (!user) {
    throw new UnauthorizedError('Account not found.');
  }

  const isMatch = await comparePassword(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new UnauthorizedError('Current password is incorrect.');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.tokenVersion += 1;
  await user.save();

  return { message: 'Password updated' };
}
