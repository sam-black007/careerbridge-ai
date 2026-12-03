import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  setStoredToken,
  setStoredUser,
  setUnauthorizedHandler,
} from '../api/apiClient';
import { ROLE_HOME_PATHS } from '../utils/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()));
  const [sessionMessage, setSessionMessage] = useState(null);

  const clearSession = useCallback((message = null) => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
    if (message) {
      setSessionMessage(message);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession('Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const existingToken = getStoredToken();
      if (!existingToken) {
        if (active) setIsInitializing(false);
        return;
      }
      try {
        const me = await authApi.me();
        if (!active) return;
        setUser(me);
        setStoredUser(me);
      } catch (err) {
        if (!active) return;
        const status = err?.status ?? err?.response?.status;
        if (status === 401) {
          clearSession();
        } else {
          setSessionMessage(
            err?.message || 'Unable to verify your session right now. Please try again.'
          );
        }
      } finally {
        if (active) setIsInitializing(false);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    setSessionMessage(null);
    const data = await authApi.login(credentials);
    setStoredToken(data.token);
    setStoredUser(data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    setSessionMessage(null);
    const data = await authApi.register(payload);
    setStoredToken(data.token);
    setStoredUser(data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await authApi.logout();
      }
    } catch {
      // Ignore network/401 errors during logout; always clear local session
    } finally {
      clearSession(null);
    }
  }, [clearSession]);

  const dismissSessionMessage = useCallback(() => {
    setSessionMessage(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isInitializing,
      sessionMessage,
      roleHomePath: user?.role ? ROLE_HOME_PATHS[user.role] || '/' : '/login',
      login,
      register,
      logout,
      dismissSessionMessage,
    }),
    [user, token, isInitializing, sessionMessage, login, register, logout, dismissSessionMessage]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
