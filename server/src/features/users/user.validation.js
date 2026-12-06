import { z } from "zod";

export const initialSetupValidator = z
  .object({
    firstName: z
      .string("First name is required.")
      .trim()
      .min(2, "First name must be at least 2 characters.")
      .max(50, "First name cannot exceed 50 characters."),
    lastName: z
      .string("Last name is required.")
      .trim()
      .min(2, "Last name must be at least 2 characters.")
      .max(50, "Last name cannot exceed 50 characters."),
    email: z
      .string("Email is required.")
      .trim()
      .email("Invalid email address.")
      .max(100, "Email cannot exceed 100 characters.")
      .transform((val) => val.toLowerCase()),
    password: z
      .string("Password is required.")
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password cannot exceed 72 characters."),
    setupSecret: z.string().min(1).optional(),
  })
  .strict();

export const loginValidator = z
  .object({
    email: z
      .string("Email is required.")
      .trim()
      .email("Invalid email address.")
      .transform((val) => val.toLowerCase()),
    password: z.string("Password is required.").min(1, "Password is required."),
  })
  .strict();

export const changePasswordValidator = z
  .object({
    currentPassword: z
      .string("Current password is required.")
      .min(1, "Current password is required."),
    newPassword: z
      .string("New password is required.")
      .min(8, "New password must be at least 8 characters.")
      .max(72, "New password cannot exceed 72 characters."),
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password.",
    path: ["newPassword"],
  });
