export const SITE_NAME = "EthioDelala";
export const SITE_TAGLINE = "Trusted Ethiopian Property Brokerage";
export const SITE_DESCRIPTION =
  "Browse verified residential homes, apartments, villas, land, and commercial properties across Ethiopia with direct broker guidance.";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export const SUPPORTED_LANGUAGES = Object.freeze({
  EN: "en",
  AM: "am",
});

export const THEME_OPTIONS = Object.freeze({
  LIGHT: "light",
  DARK: "dark",
  SYSTEM: "system",
});

export const STORAGE_KEYS = Object.freeze({
  THEME: "ethiodelala_theme",
  LANGUAGE: "ethiodelala_language",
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

export const BROKER_CONTACT = Object.freeze({
  PHONE: process.env.NEXT_PUBLIC_BROKER_PHONE || "+251 911 000 000",
  EMAIL: process.env.NEXT_PUBLIC_BROKER_EMAIL || "contact@ethiodelala.com",
  OFFICE:
    process.env.NEXT_PUBLIC_BROKER_OFFICE ||
    "Bole Medhanialem, Addis Ababa, Ethiopia",
});
