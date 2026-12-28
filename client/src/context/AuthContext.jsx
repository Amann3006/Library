import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isRequestCanceled } from '../api/http.js';
import {
  getCurrentUser,
  loginRequest,
  logoutRequest,
  signupRequest,
} from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Stores ONLY the safe user profile — never the JWT (managed by HTTP-only cookie).
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const controller = new AbortController();

    const checkSession = async () => {
      try {
        const response = await getCurrentUser({ signal: controller.signal });
        if (isMountedRef.current) {
          setUser(response?.data?.user || null);
        }
      } catch (error) {
        if (isRequestCanceled(error)) return;
        // Unauthenticated (401) or unreachable server leaves user signed out.
        if (isMountedRef.current) {
          setUser(null);
        }
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
        }
      }
    };

    checkSession();

    return () => {
      isMountedRef.current = false;
      controller.abort();
    };
  }, []);

  const refreshUser = useCallback(async ({ signal } = {}) => {
    setLoading(true);
    try {
      const response = await getCurrentUser({ signal });
      if (isMountedRef.current) {
        setUser(response?.data?.user || null);
      }
    } catch (error) {
      if (isRequestCanceled(error)) return;
      if (isMountedRef.current) {
        setUser(null);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await loginRequest(credentials);
    const nextUser = response?.data?.user || null;
    if (isMountedRef.current) {
      setUser(nextUser);
    }
    return nextUser;
  }, []);

  const signup = useCallback(async (payload) => {
    const response = await signupRequest(payload);
    const nextUser = response?.data?.user || null;
    if (isMountedRef.current) {
      setUser(nextUser);
    }
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      if (isMountedRef.current) {
        setUser(null);
      }
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      signup,
      logout,
      refreshUser,
    }),
    [user, loading, login, signup, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}

export default AuthContext;
