import { z } from "zod";

const hasAlphanumericSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "").length > 0;

export const createCategorySchema = z.object({
  category: z
    .string()
    .trim()
    .min(2, "Category must be at least 2 characters.")
    .max(50, "Category cannot exceed 50 characters.")
    .refine(
      hasAlphanumericSlug,
      "Category must contain at least one alphanumeric character."
    ),
  parent: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid parent category ID.")
    .nullable()
    .optional(),
  description: z
    .string()
    .trim()
    .max(300, "Description cannot exceed 300 characters.")
    .nullable()
    .optional(),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required for update.",
  });
