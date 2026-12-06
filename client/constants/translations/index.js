import en from "./en";
import am from "./am";
import { SUPPORTED_LANGUAGES } from "../app.constants";

export const TRANSLATIONS = {
  [SUPPORTED_LANGUAGES.EN]: en,
  [SUPPORTED_LANGUAGES.AM]: am,
};

export function getTranslation(language, key, fallback) {
  const dict = TRANSLATIONS[language] || TRANSLATIONS[SUPPORTED_LANGUAGES.EN];
  const segments = String(key).split(".");
  let current = dict;

  for (const segment of segments) {
    if (current && typeof current === "object" && segment in current) {
      current = current[segment];
    } else {
      current = undefined;
      break;
    }
  }

  if (typeof current === "string") {
    return current;
  }

  if (language !== SUPPORTED_LANGUAGES.EN) {
    return getTranslation(SUPPORTED_LANGUAGES.EN, key, fallback);
  }

  return fallback ?? key;
}
