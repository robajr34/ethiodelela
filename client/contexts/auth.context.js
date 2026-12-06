"use client";

import { createContext, useCallback, useEffect, useState } from "react";
import {
  getAccessToken,
  performSingleFlightRefresh,
  setAccessToken,
  setSessionExpiredHandler,
} from "@/lib/api";
import authApi from "@/services/auth.api";
import { extractApiError } from "@/utils/format.utils";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;

    setSessionExpiredHandler(() => {
      if (!mounted) return;
      setAccessToken(null);
      setAdmin(null);
    });

    (async () => {
      try {
        const token = await performSingleFlightRefresh();
        if (token && mounted) {
          const me = await authApi.getMe();
          if (mounted) {
            setAdmin(me || null);
          }
        }
      } catch {
        if (mounted) {
          setAccessToken(null);
          setAdmin(null);
        }
      } finally {
        if (mounted) {
          setIsInitializing(false);
        }
      }
    })();

    return () => {
      mounted = false;
      setSessionExpiredHandler(null);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    setIsSubmitting(true);
    try {
      const data = await authApi.login(credentials);
      setAccessToken(data?.accessToken || null);
      setAdmin(data?.user || null);
      return data;
    } catch (error) {
      throw new Error(extractApiError(error, "Invalid credentials."));
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setAdmin(null);
      setIsSubmitting(false);
    }
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setAdmin(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const me = await authApi.getMe();
    setAdmin(me || null);
    return me;
  }, []);

  const value = {
    admin,
    accessToken: getAccessToken(),
    isAuthenticated: Boolean(admin),
    isInitializing,
    isSubmitting,
    login,
    logout,
    clearSession,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
