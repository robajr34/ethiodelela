import { z } from "zod";

export const newTokenValidator = z.object({
  user: z.string("User is required.").min(1, "User is required."),
  tokenHash: z.string("Token hash is required.").min(1, "Token hash is required."),
  familyId: z.string("Family ID is required.").min(1, "Family ID is required."),
  expiresAt: z.coerce.date({
    error: "Expiration date is required.",
  }),
});

export const updateTokenValidator = z.object({
  expiresAt: z.coerce.date().optional(),
  revokedAt: z.coerce.date().nullable().optional(),
  replacedByTokenHash: z.string().nullable().optional(),
});
