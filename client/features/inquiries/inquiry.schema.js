import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const phoneRegex = /^\+?[0-9\s()-]{9,20}$/;

export const createInquirySchema = z.object({
  property: z.string().regex(objectIdRegex, "Invalid property ID."),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name cannot exceed 100 characters."),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Invalid phone number format.")
    .refine((val) => {
      const digits = val.replace(/\D/g, "");
      return digits.length >= 9 && digits.length <= 15;
    }, "Phone number must contain between 9 and 15 digits."),
  email: z
    .string()
    .trim()
    .email("Invalid email address.")
    .max(100, "Email cannot exceed 100 characters.")
    .optional()
    .or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(5, "Message must be at least 5 characters.")
    .max(2000, "Message cannot exceed 2000 characters."),
});

export const updateInquiryStatusSchema = z.object({
  status: z.enum(["new", "contacted", "closed", "spam"]),
});
