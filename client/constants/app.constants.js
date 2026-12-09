export const SITE_NAME = "Abera Delela";
export const SITE_TAGLINE = "Trusted Ethiopian Property Brokerage";
export const SITE_DESCRIPTION =
  "Browse verified residential homes, apartments, villas, land, and commercial properties across Ethiopia with direct broker guidance.";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const SUPPORTED_LANGUAGES = Object.freeze({
  EN: "en",
  AM: "am",
});

export const THEME_OPTIONS = Object.freeze({
  LIGHT: "light",
  DARK: "dark",
});

export const STORAGE_KEYS = Object.freeze({
  THEME: "aberaDelela_theme",
  LANGUAGE: "aberaDelela_language",
});

export const PAGINATION_DEFAULTS = Object.freeze({
  PAGE: 1,
  LIMIT: 10,
  PUBLIC_LIMIT: 12,
});

export const PROPERTY_STATUSES = Object.freeze({
  AVAILABLE: "available",
  RESERVED: "reserved",
  SOLD: "sold",
  INACTIVE: "inactive",
});

export const INQUIRY_STATUSES = Object.freeze({
  NEW: "new",
  CONTACTED: "contacted",
  CLOSED: "closed",
  SPAM: "spam",
});

export const CATEGORY_FIELD_TYPES = Object.freeze([
  "text",
  "number",
  "boolean",
  "select",
]);

export const IMAGE_UPLOAD_CONSTRAINTS = Object.freeze({
  MAX_IMAGES_PER_PROPERTY: 10,
  MAX_SIZE_BYTES: 5 * 1024 * 1024,
  ACCEPTED_MIME_TYPES: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
});

const cleanContactEnv = (value, fallback) => {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed || fallback;
};

export const BROKER_CONTACT = Object.freeze({
  FULL_NAME: cleanContactEnv(
    process.env.NEXT_PUBLIC_BROKER_FULL_NAME,
    "Abera Hunde"
  ),
  PHONE: cleanContactEnv(
    process.env.NEXT_PUBLIC_BROKER_PHONE,
    "+251911776666"
  ),
  EMAIL: cleanContactEnv(
    process.env.NEXT_PUBLIC_BROKER_EMAIL,
    "Berhanseyoum12@gmail.com"
  ),
  OFFICE: cleanContactEnv(
    process.env.NEXT_PUBLIC_BROKER_OFFICE,
    "CMC, Addis Ababa, Ethiopia"
  ),
});
