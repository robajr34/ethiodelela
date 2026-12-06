import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const phoneRegex = /^\+?[0-9\s()-]{9,20}$/;

export const inquiryIdParamValidator = z.object({
  inquiryId: z
    .string("Inquiry ID is required.")
    .regex(objectIdRegex, "Invalid inquiry ID."),
});

export const createInquiryValidator = z
  .object({
    property: z
      .string("Property ID is required.")
      .regex(objectIdRegex, "Invalid property ID."),
    fullName: z
      .string("Full name is required.")
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name cannot exceed 100 characters."),
    phone: z
      .string("Phone number is required.")
      .trim()
      .regex(phoneRegex, "Invalid phone number format.")
      .refine(
        (val) => {
          const digits = val.replace(/\D/g, "");
          return digits.length >= 9 && digits.length <= 15;
        },
        "Phone number must contain between 9 and 15 digits.",
      ),
    email: z
      .string()
      .trim()
      .email("Invalid email address.")
      .max(100, "Email cannot exceed 100 characters.")
      .nullable()
      .optional(),
    message: z
      .string("Message is required.")
      .trim()
      .min(5, "Message must be at least 5 characters.")
      .max(2000, "Message cannot exceed 2000 characters."),
  })
  .strict();

export const getInquiriesQueryValidator = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    status: z.enum(["new", "contacted", "closed", "spam"]).optional(),
    property: z.string().regex(objectIdRegex, "Invalid property ID.").optional(),
  })
  .strict();

export const updateInquiryStatusValidator = z
  .object({
    status: z.enum(["new", "contacted", "closed", "spam"]),
  })
  .strict();

export const inquiryValidation = {
  inquiryIdParamValidator,
  createInquiryValidator,
  getInquiriesQueryValidator,
  updateInquiryStatusValidator,
};
