import axios from 'axios';
import { ERROR_CODES } from '../utils/constants';

const TOKEN_STORAGE_KEY = 'careerbridge_token';
const USER_STORAGE_KEY = 'careerbridge_user';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function getStoredToken() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (typeof localStorage === 'undefined') return;
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredUser() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  try {
    if (typeof localStorage === 'undefined') return;
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredAuth() {
  setStoredToken(null);
  setStoredUser(null);
}

export class ApiError extends Error {
  constructor({
    status = 0,
    code = ERROR_CODES.INTERNAL_ERROR,
    message = 'An unexpected error occurred.',
    fieldErrors = {},
    details = null,
    requestId = null,
    isNetworkError = false,
  }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.details = details;
    this.requestId = requestId;
    this.isNetworkError = isNetworkError;
  }
}

export function normalizeApiError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  const response = error?.response;
  if (!response) {
    return new ApiError({
      status: 0,
      code: ERROR_CODES.INTERNAL_ERROR,
      message: error?.message || 'Unable to reach the server. Please check your connection.',
      isNetworkError: true,
    });
  }

  const status = response.status || 500;
  const payload = response.data?.error || response.data || {};
  const code = payload.code || ERROR_CODES.INTERNAL_ERROR;
  const message =
    payload.message ||
    (status === 401
      ? 'Your session has expired. Please sign in again.'
      : 'Request failed. Please try again.');
  const details = Array.isArray(payload.details) ? payload.details : null;
  const fieldErrors = {};

  if (details) {
    for (const item of details) {
      if (item?.field && item?.message) {
        const cleanField = String(item.field).replace(/^(body|query|params)\./, '');
        fieldErrors[cleanField] = item.message;
      }
    }
  }

  return new ApiError({
    status,
    code,
    message,
    fieldErrors,
    details,
    requestId: payload.requestId || null,
    isNetworkError: false,
  });
}

const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    const requestUrl = error?.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (normalized.status === 401 && !isAuthEndpoint) {
      clearStoredAuth();
      if (unauthorizedHandler) {
        unauthorizedHandler(normalized);
      }
    }

    return Promise.reject(normalized);
  }
);

export function unwrapData(response) {
  return response?.data?.data ?? response?.data;
}

export function unwrapPaginated(response) {
  return {
    data: response?.data?.data ?? [],
    pagination: response?.data?.pagination ?? {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 1,
    },
  };
}
