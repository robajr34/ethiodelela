import { z } from "zod";
import { SUPPORTED_LANGUAGES } from "@/constants/app.constants";
import { getTranslation } from "@/constants/translations";

const defaultTranslate = (key) => getTranslation(SUPPORTED_LANGUAGES.EN, key);

export function buildLoginSchema(t = defaultTranslate) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, t("validation.emailRequired"))
      .email(t("validation.invalidEmail")),
    password: z.string().min(1, t("validation.passwordRequired")),
  });
}

export function buildInitialSetupSchema(t = defaultTranslate) {
  return z.object({
    firstName: z
      .string()
      .trim()
      .min(2, t("validation.firstNameMin"))
      .max(50, t("validation.firstNameMax")),
    lastName: z
      .string()
      .trim()
      .min(2, t("validation.lastNameMin"))
      .max(50, t("validation.lastNameMax")),
    email: z
      .string()
      .trim()
      .email(t("validation.invalidEmail"))
      .max(100, t("validation.emailMax")),
    password: z
      .string()
      .min(8, t("validation.passwordMin"))
      .max(72, t("validation.passwordMax")),
    setupSecret: z
      .string()
      .trim()
      .min(1, t("validation.setupSecretRequired")),
  });
}

export const loginSchema = buildLoginSchema();

export const initialSetupSchema = buildInitialSetupSchema();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(72, "New password cannot exceed 72 characters."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password.",
    path: ["newPassword"],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
