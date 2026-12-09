import { z } from "zod";

// Zod validation schemas for property requests belong here.
export const propertyValidation = {};

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const propertyImageSchema = z.object({
  url: z
    .string("Image URL is required.")
    .trim()
    .url("Image URL must be a valid URL.")
    .refine(
      (val) => /^https?:\/\//i.test(val),
      "Image URL must use http or https protocol.",
    ),
  publicId: z
    .string("Image publicId is required.")
    .trim()
    .min(1, "Image publicId is required.")
    .max(300, "Image publicId is too long.")
    .refine(
      (val) => !val.includes(".."),
      "Image publicId cannot contain path traversal segments.",
    ),
});

const propertyLocationSchema = z.object({
  region: z.string("Region is required.").trim().min(1, "Region is required."),
  city: z.string("City is required.").trim().min(1, "City is required."),
  subCity: z.string().trim().nullable().optional(),
  area: z.string().trim().nullable().optional(),
  specificLocation: z.string().trim().nullable().optional(),
});

const partialPropertyLocationSchema = z.object({
  region: z.string().trim().min(1, "Region cannot be empty.").optional(),
  city: z.string().trim().min(1, "City cannot be empty.").optional(),
  subCity: z.string().trim().nullable().optional(),
  area: z.string().trim().nullable().optional(),
  specificLocation: z.string().trim().nullable().optional(),
});

export const createPropertyValidator = z.object({
  name: z
    .string("Property name is required.")
    .trim()
    .min(3, "Property name must be at least 3 characters.")
    .max(150, "Property name cannot exceed 150 characters."),
  category: z
    .string("Category is required.")
    .regex(objectIdRegex, "Invalid category ID."),
  price: z
    .number("Price must be a number.")
    .min(1, "Price must be greater than zero."),
  isNegotiable: z.boolean().optional(),
  discount: z.number().min(0).max(100).optional(),
  commissionAmount: z
    .number("Commission amount must be a number.")
    .finite("Commission amount must be a finite number.")
    .min(0, "Commission amount cannot be negative.")
    .optional(),
  images: z
    .array(propertyImageSchema)
    .min(1, "At least one image is required.")
    .max(10, "Maximum 10 images are allowed.")
    .optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  specifications: z.record(z.string(), z.unknown()).optional(),
  location: propertyLocationSchema,
  additionalFeatures: z
    .array(z.string().trim().min(1, "Additional features cannot be empty.").max(100))
    .max(30, "Maximum 30 additional features are allowed.")
    .optional(),
  isFeatured: z.boolean().optional(),
});

export const updatePropertyValidator = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Property name must be at least 3 characters.")
    .max(150, "Property name cannot exceed 150 characters.")
    .optional(),
  category: z.string().regex(objectIdRegex, "Invalid category ID.").optional(),
  price: z
    .number("Price must be a number.")
    .min(1, "Price must be greater than zero.")
    .optional(),
  isNegotiable: z.boolean().optional(),
  discount: z.number().min(0).max(100).optional(),
  commissionAmount: z
    .number("Commission amount must be a number.")
    .finite("Commission amount must be a finite number.")
    .min(0, "Commission amount cannot be negative.")
    .optional(),
  images: z
    .array(propertyImageSchema)
    .max(10, "Maximum 10 images are allowed.")
    .optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  specifications: z.record(z.string(), z.unknown()).optional(),
  location: partialPropertyLocationSchema.optional(),
  additionalFeatures: z
    .array(z.string().trim().min(1, "Additional features cannot be empty.").max(100))
    .max(30, "Maximum 30 additional features are allowed.")
    .optional(),
  isFeatured: z.boolean().optional(),
});

export const updatePropertyStatusValidator = z.object({
  status: z.enum(["available", "reserved", "sold", "inactive"]),
});

export const getPropertiesQueryValidator = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sort: z.enum(["newest", "oldest"]).optional(),
    category: z.string().regex(objectIdRegex, "Invalid category ID.").optional(),
    status: z.string().trim().optional(),
    price: z.coerce.number().positive().optional(),
    minPrice: z.coerce.number().positive().optional(),
    maxPrice: z.coerce.number().positive().optional(),
    isFeatured: z.enum(["true", "false"]).optional(),
    region: z.string().trim().min(1).optional(),
    city: z.string().trim().min(1).optional(),
    subCity: z.string().trim().min(1).optional(),
    "location.region": z.string().trim().min(1).optional(),
    "location.city": z.string().trim().min(1).optional(),
    "location.subCity": z.string().trim().min(1).optional(),
  })
  .strict();

export const getFeaturedQueryValidator = z
  .object({
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

export const getAdminPropertiesQueryValidator = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    status: z.enum(["available", "reserved", "sold", "inactive"]).optional(),
    category: z.string().regex(objectIdRegex, "Invalid category ID.").optional(),
  })
  .strict();

export const propertyIdParamValidator = z.object({
  propertyId: z
    .string("Property ID is required.")
    .regex(objectIdRegex, "Invalid property ID."),
});

const publicIdValidator = z
  .string("Image publicId is required.")
  .trim()
  .min(1, "Image publicId is required.")
  .max(300, "Image publicId is too long.");

export const replacePropertyImageBodyValidator = z.object({
  publicId: publicIdValidator,
});

export const removePropertyImageRequestSchema = z
  .object({
    params: propertyIdParamValidator,
    body: z.unknown(),
    query: z.unknown(),
  })
  .transform((val, ctx) => {
    const rawPublicId = val.body?.publicId ?? val.query?.publicId;
    const parsed = publicIdValidator.safeParse(rawPublicId);

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({
          ...issue,
          path: ["publicId"],
        });
      }
      return z.NEVER;
    }

    return {
      params: val.params,
      body: {
        ...(typeof val.body === "object" && val.body !== null ? val.body : {}),
        publicId: parsed.data,
      },
      query: val.query,
    };
  });
