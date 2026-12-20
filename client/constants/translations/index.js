import en from "./en";
import am from "./am";
import { SUPPORTED_LANGUAGES } from "../app.constants";

export const TRANSLATIONS = {
  [SUPPORTED_LANGUAGES.EN]: en,
  [SUPPORTED_LANGUAGES.AM]: am,
};

function resolveKey(dict, key) {
  const segments = String(key).split(".");
  let current = dict;

  for (const segment of segments) {
    if (current && typeof current === "object" && segment in current) {
      current = current[segment];
    } else {
      return undefined;
    }
  }

  return typeof current === "string" ? current : undefined;
}

function interpolate(template, params) {
  if (!params || typeof template !== "string") return template;
  return template.replace(/\{(\w+)\}/g, (match, token) =>
    token in params && params[token] !== undefined && params[token] !== null
      ? String(params[token])
      : match,
  );
}

export function getTranslation(language, key, paramsOrFallback, maybeFallback) {
  const isParamsObject =
    paramsOrFallback !== null && typeof paramsOrFallback === "object";
  const params = isParamsObject ? paramsOrFallback : null;
  const fallback = isParamsObject ? maybeFallback : paramsOrFallback;

  const dict = TRANSLATIONS[language] || TRANSLATIONS[SUPPORTED_LANGUAGES.EN];
  let resolved = resolveKey(dict, key);

  if (resolved === undefined && language !== SUPPORTED_LANGUAGES.EN) {
    resolved = resolveKey(TRANSLATIONS[SUPPORTED_LANGUAGES.EN], key);
  }

  const finalString = resolved ?? fallback ?? key;
  return interpolate(finalString, params);
}
