import { z } from "zod";
import { SUPPORTED_LANGUAGES, THEME_OPTIONS } from "@/constants/app.constants";

export const settingsSchema = z.object({
  theme: z.enum([
    THEME_OPTIONS.LIGHT,
    THEME_OPTIONS.DARK,
    THEME_OPTIONS.SYSTEM,
  ]),
  language: z.enum([SUPPORTED_LANGUAGES.EN, SUPPORTED_LANGUAGES.AM]),
});
