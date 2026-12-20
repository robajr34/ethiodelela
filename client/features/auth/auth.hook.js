"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AUTH_ROUTES, DASHBOARD_ROUTES } from "@/constants/routes.constants";
import {
  buildInitialSetupSchema,
  buildLoginSchema,
  changePasswordSchema,
} from "@/features/auth/auth.schema";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import authApi from "@/services/auth.api";
import { extractApiError, extractApiFieldErrors } from "@/utils/format.utils";
import { validateWithSchema } from "@/utils/validation.utils";

export function useAdminSetup() {
  const router = useRouter();
  const { t } = useLanguage();
  const [status, setStatus] = useState("checking"); // checking | required | exists | error
  const [statusMessage, setStatusMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchSetupStatus = useCallback(async () => {
    try {
      const data = await authApi.getSetupStatus();
      if (data?.setupRequired) {
        return { nextStatus: "required", message: "" };
      }
      return {
        nextStatus: "exists",
        message: t("auth.adminExistsMessage"),
      };
    } catch (error) {
      if (error?.response?.status === 403) {
        return {
          nextStatus: "exists",
          message: extractApiError(error, t("auth.adminExistsMessage")),
        };
      }
      return {
        nextStatus: "error",
        message: extractApiError(
          error,
          "Unable to verify administrator setup status."
        ),
      };
    }
  }, [t]);

  const checkSetupStatus = useCallback(async () => {
    setStatus("checking");
    setStatusMessage("");
    const result = await fetchSetupStatus();
    setStatus(result.nextStatus);
    setStatusMessage(result.message);
  }, [fetchSetupStatus]);

  useEffect(() => {
    let active = true;
    fetchSetupStatus().then((result) => {
      if (!active) return;
      setStatus(result.nextStatus);
      setStatusMessage(result.message);
    });
    return () => {
      active = false;
    };
  }, [fetchSetupStatus]);

  const submitInitialSetup = useCallback(
    async (values) => {
      const validation = validateWithSchema(
        buildInitialSetupSchema(t),
        values,
      );
      if (!validation.success) {
        return { ok: false, fieldErrors: validation.errors };
      }

      setSubmitting(true);
      try {
        await authApi.initialSetup(
          {
            firstName: validation.data.firstName,
            lastName: validation.data.lastName,
            email: validation.data.email.toLowerCase(),
            password: validation.data.password,
          },
          validation.data.setupSecret,
        );
        toast.success(t("auth.adminCreatedSuccess"));
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("ethiodelala:admin-created"));
        }
        router.replace(AUTH_ROUTES.LOGIN);
        return { ok: true, fieldErrors: {} };
      } catch (error) {
        const message = extractApiError(
          error,
          "Failed to create administrator account.",
        );
        toast.error(message);

        if (
          error?.response?.status === 403 &&
          error?.response?.data?.code === "ADMIN_ALREADY_EXISTS"
        ) {
          setStatus("exists");
          setStatusMessage(message);
        }

        return {
          ok: false,
          serverError: message,
          fieldErrors: extractApiFieldErrors(error),
        };
      } finally {
        setSubmitting(false);
      }
    },
    [router, t],
  );

  return {
    status,
    statusMessage,
    submitting,
    checkSetupStatus,
    submitInitialSetup,
  };
}

export function useLoginForm() {
  const router = useRouter();
  const { login, isSubmitting } = useAuth();
  const { t } = useLanguage();
  const [serverError, setServerError] = useState("");

  const submitLogin = useCallback(
    async (values) => {
      setServerError("");
      const validation = validateWithSchema(buildLoginSchema(t), values);
      if (!validation.success) {
        return { ok: false, fieldErrors: validation.errors };
      }

      try {
        await login({
          email: validation.data.email.toLowerCase(),
          password: validation.data.password,
        });
        toast.success(t("auth.signedInSuccess"));
        router.replace(DASHBOARD_ROUTES.ROOT);
        return { ok: true, fieldErrors: {} };
      } catch (error) {
        const message = error?.message || t("auth.invalidCredentials");
        setServerError(message);
        toast.error(message);
        return { ok: false, serverError: message, fieldErrors: {} };
      }
    },
    [login, router, t],
  );

  return {
    isSubmitting,
    serverError,
    clearServerError: () => setServerError(""),
    submitLogin,
  };
}

export function useChangePassword() {
  const router = useRouter();
  const { clearSession } = useAuth();
  const { t } = useLanguage();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const submitChangePassword = useCallback(
    async (values) => {
      setServerError("");
      const validation = validateWithSchema(changePasswordSchema, values);
      if (!validation.success) {
        return { ok: false, fieldErrors: validation.errors };
      }

      setIsSubmitting(true);
      try {
        await authApi.changePassword({
          currentPassword: validation.data.currentPassword,
          newPassword: validation.data.newPassword,
        });
        clearSession();
        toast.success(t("auth.passwordChanged"));
        router.replace(AUTH_ROUTES.LOGIN);
        return { ok: true, fieldErrors: {} };
      } catch (error) {
        const message = extractApiError(
          error,
          "Failed to update password."
        );
        setServerError(message);
        toast.error(message);
        return {
          ok: false,
          serverError: message,
          fieldErrors: extractApiFieldErrors(error),
        };
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearSession, router, t]
  );

  return {
    isSubmitting,
    serverError,
    clearServerError: () => setServerError(""),
    submitChangePassword,
  };
}
