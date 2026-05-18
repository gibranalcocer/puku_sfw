"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AdminUser, getMe, getTenants, toArray } from "@/lib/api";
import { clearTokens, isLoggedIn } from "@/lib/auth";
import { logger } from "@/lib/logger";

type AdminAuthCtx = {
  user: AdminUser | null;
  tenantId: string | null;
  isLoading: boolean;
  logout: () => void;
};

const AdminAuthContext = createContext<AdminAuthCtx>({
  user: null,
  tenantId: null,
  isLoading: true,
  logout: () => {},
});

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    logger.debug("auth", "logout");
    clearTokens();
    setUser(null);
    setTenantId(null);
    window.location.href = "/login";
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) {
      logger.debug("auth", "no token on mount — skipping session check");
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function initSession() {
      logger.debug("auth", "validating session with /v1/admin/me");
      try {
        const [meData, tenantsData] = await Promise.all([getMe(), getTenants()]);

        if (cancelled) return;

        logger.debug("auth", "session valid", { userId: meData.id });
        setUser(meData);

        const tenants = toArray(tenantsData);
        const pukuTenant = tenants.find((t) => t.slug === "puku") ?? tenants[0] ?? null;
        if (pukuTenant) {
          logger.debug("auth", "resolved tenant", { slug: pukuTenant.slug, id: pukuTenant.id });
          setTenantId(pukuTenant.id);
        } else {
          logger.error("auth", "no puku tenant found in tenant list");
        }
      } catch (err) {
        if (cancelled) return;
        logger.error("auth", "session check failed", { err: String(err) });
        clearTokens();
        window.location.href = "/login";
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    initSession();
    return () => { cancelled = true; };
  }, []);

  return (
    <AdminAuthContext.Provider value={{ user, tenantId, isLoading, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
