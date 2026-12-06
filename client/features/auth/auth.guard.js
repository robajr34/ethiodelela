"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AUTH_ROUTES, DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { useAuth } from "@/hooks/useAuth";
import { LoadingSpinner } from "@/components/ui";

/**
 * Protects private dashboard routes by requiring an active authenticated admin session.
 */
export function AuthGuard({ children }) {
  const router = useRouter();
  const { admin, isAuthenticated, isInitializing } = useAuth();

  const isAuthorizedAdmin = isAuthenticated && admin?.role === "admin";

  useEffect(() => {
    if (!isInitializing && !isAuthorizedAdmin) {
      router.replace(AUTH_ROUTES.LOGIN);
    }
  }, [isInitializing, isAuthorizedAdmin, router]);

  if (isInitializing || !isAuthorizedAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-3">
          <LoadingSpinner size="lg" label="Verifying session" />
          <p className="text-sm text-[var(--text-secondary)]">
            Verifying administrator session...
          </p>
        </div>
      </div>
    );
  }

  return children;
}

/**
 * Redirects already-authenticated admins away from /login into /dashboard.
 */
export function GuestOnlyGuard({ children }) {
  const router = useRouter();
  const { admin, isAuthenticated, isInitializing } = useAuth();

  const isAuthorizedAdmin = isAuthenticated && admin?.role === "admin";

  useEffect(() => {
    if (!isInitializing && isAuthorizedAdmin) {
      router.replace(DASHBOARD_ROUTES.ROOT);
    }
  }, [isInitializing, isAuthorizedAdmin, router]);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <LoadingSpinner size="lg" label="Checking session" />
      </div>
    );
  }

  if (isAuthorizedAdmin) {
    return null;
  }

  return children;
}
