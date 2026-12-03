import * as authService from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  return sendSuccess(res, result, 201);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  return sendSuccess(res, result, 200);
});

export const logout = asyncHandler(async (req, res) => {
  const result = await authService.logout(req.user.id);
  return sendSuccess(res, result, 200);
});

export const getMe = asyncHandler(async (req, res) => {
  const result = await authService.getMe(req.user.id);
  return sendSuccess(res, result, 200);
});

export const updatePassword = asyncHandler(async (req, res) => {
  const result = await authService.updatePassword(req.user.id, req.body);
  return sendSuccess(res, result, 200);
});
