"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { ReactNode } from "react";
import { logger } from "@/lib/logger";

export interface AuthUser {
  id: string;
  email?: string | null;
  phone?: string | null;
  name?: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user?: AuthUser | null;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (tokens: AuthTokens) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const REFRESH_KEY = "puku_rt";
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const TENANT = process.env.NEXT_PUBLIC_TENANT_SLUG ?? "puku";

const apiHeaders = { "Content-Type": "application/json", "X-Tenant-Slug": TENANT };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    isLoading: true,
  });

  useEffect(() => {
    const stored = localStorage.getItem(REFRESH_KEY);
    if (!stored) {
      setState((s) => ({ ...s, isLoading: false }));
      return;
    }
    logger.debug("auth:context", "restoring session");
    fetch(`${API}/v1/auth/refresh`, {
      method: "POST",
      headers: apiHeaders,
      body: JSON.stringify({ refreshToken: stored }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: AuthTokens) => {
        logger.debug("auth:context", "session restored", { userId: data.user?.id });
        localStorage.setItem(REFRESH_KEY, data.refreshToken);
        setState({ user: data.user ?? null, accessToken: data.accessToken, isLoading: false });
      })
      .catch(() => {
        logger.debug("auth:context", "silent refresh failed — clearing session");
        localStorage.removeItem(REFRESH_KEY);
        setState({ user: null, accessToken: null, isLoading: false });
      });
  }, []);

  const login = useCallback(({ accessToken, refreshToken, user }: AuthTokens) => {
    logger.debug("auth:context", "login", { userId: user?.id });
    localStorage.setItem(REFRESH_KEY, refreshToken);
    setState({ user: user ?? null, accessToken, isLoading: false });
  }, []);

  const logout = useCallback(() => {
    const stored = localStorage.getItem(REFRESH_KEY);
    if (stored) {
      logger.debug("auth:context", "logout — revoking session");
      fetch(`${API}/v1/auth/logout`, {
        method: "POST",
        headers: apiHeaders,
        body: JSON.stringify({ refreshToken: stored }),
      }).catch(() => {});
    }
    localStorage.removeItem(REFRESH_KEY);
    setState({ user: null, accessToken: null, isLoading: false });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
