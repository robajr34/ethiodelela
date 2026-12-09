import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const propertyLocationSchema = z.object({
  region: z.string().trim().min(1, "Region is required."),
  city: z.string().trim().min(1, "City is required."),
  subCity: z.string().trim().nullable().optional(),
  area: z.string().trim().nullable().optional(),
  specificLocation: z.string().trim().nullable().optional(),
});

export const createPropertySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Property name must be at least 3 characters.")
    .max(150, "Property name cannot exceed 150 characters."),
  category: z.string().regex(objectIdRegex, "Please select a valid category."),
  price: z.coerce
    .number({ invalid_type_error: "Price must be a valid number." })
    .min(1, "Price must be greater than zero."),
  isNegotiable: z.boolean().optional(),
  discount: z.coerce.number().min(0).max(100).optional(),
  commissionAmount: z.coerce
    .number({ invalid_type_error: "Commission amount must be a valid number." })
    .finite("Commission amount must be a valid number.")
    .min(0, "Commission amount cannot be negative."),
  description: z.string().trim().max(5000).nullable().optional(),
  specifications: z.record(z.string(), z.unknown()).optional(),
  location: propertyLocationSchema,
  additionalFeatures: z
    .array(z.string().trim().min(1, "Feature cannot be empty.").max(100))
    .max(30, "Maximum 30 additional features are allowed.")
    .optional(),
  isFeatured: z.boolean().optional(),
});

export const updatePropertySchema = createPropertySchema.partial().extend({
  location: propertyLocationSchema.partial().optional(),
});

export const updatePropertyStatusSchema = z.object({
  status: z.enum(["available", "reserved", "sold", "inactive"]),
});

export const propertyFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  sort: z.enum(["newest", "oldest"]).optional(),
  category: z.string().regex(objectIdRegex).optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  region: z.string().trim().optional(),
  city: z.string().trim().optional(),
  subCity: z.string().trim().optional(),
});
