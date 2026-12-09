import { z } from "zod";

const hasAlphanumericSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "").length > 0;

// CREATE
export const createCategoryValidator = z.object({
  category: z
    .string("Category must be a string.")
    .trim()
    .min(2, "Category must be at least 2 characters.")
    .max(50, "Category cannot exceed 50 characters.")
    .refine(
      hasAlphanumericSlug,
      "Category must contain at least one alphanumeric character.",
    ),

  parent: z
    .string("Parent must be a valid category ID.")
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid parent category ID.")
    .nullable()
    .optional(),

  description: z
    .string("Description must be a string.")
    .trim()
    .max(300, "Description cannot exceed 300 characters.")
    .nullable()
    .optional(),
});

export const getCategoriesQueryValidator = z
  .object({
    includeCounts: z.enum(["true", "false"]).optional(),
  })
  .strict();

// UPDATE
export const updateCategoryValidator = z
  .object({
    category: z
      .string("Category must be a string.")
      .trim()
      .min(2, "Category must be at least 2 characters.")
      .max(50, "Category cannot exceed 50 characters.")
      .refine(
        hasAlphanumericSlug,
        "Category must contain at least one alphanumeric character.",
      )
      .optional(),

    parent: z
      .string("Parent must be a valid category ID.")
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid parent category ID.")
      .nullable()
      .optional(),

    description: z
      .string("Description must be a string.")
      .trim()
      .max(300, "Description cannot exceed 300 characters.")
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required for update.",
  });
