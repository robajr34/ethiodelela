import { z } from "zod";
import { getTranslation } from "@/constants/translations";
import { SUPPORTED_LANGUAGES } from "@/constants/app.constants";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const phoneRegex = /^\+?[0-9\s()-]{9,20}$/;

const defaultTranslate = (key) => getTranslation(SUPPORTED_LANGUAGES.EN, key);

export function buildCreateInquirySchema(t = defaultTranslate) {
  return z.object({
    property: z
      .string()
      .regex(objectIdRegex, t("validation.invalidPropertyId")),
    fullName: z
      .string()
      .trim()
      .min(2, t("validation.fullNameMin"))
      .max(100, t("validation.fullNameMax")),
    phone: z
      .string()
      .trim()
      .regex(phoneRegex, t("validation.invalidPhoneFormat"))
      .refine((val) => {
        const digits = val.replace(/\D/g, "");
        return digits.length >= 9 && digits.length <= 15;
      }, t("validation.phoneDigits")),
    email: z
      .string()
      .trim()
      .email(t("validation.invalidEmail"))
      .max(100, t("validation.emailMax"))
      .optional()
      .or(z.literal("")),
    message: z
      .string()
      .trim()
      .min(5, t("validation.messageMin"))
      .max(2000, t("validation.messageMax")),
  });
}

export const createInquirySchema = buildCreateInquirySchema();

export const updateInquiryStatusSchema = z.object({
  status: z.enum(["new", "contacted", "closed", "spam"]),
});
