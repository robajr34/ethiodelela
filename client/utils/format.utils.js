export function formatPriceETB(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return "ETB 0";
  return `ETB ${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(num)}`;
}

export function formatCompactETB(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return "0";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(num);
}

export function formatLocation(location) {
  if (!location || typeof location !== "object") return "—";
  const parts = [location.area, location.subCity, location.city, location.region]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
}

export function buildPropertySlug(property) {
  if (!property?._id) return "";
  const namePart = String(property.name || "property")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return namePart ? `${namePart}-${property._id}` : String(property._id);
}

export function extractPropertyIdFromSlug(slugOrId) {
  const raw = String(slugOrId || "").trim();
  const match = raw.match(/([0-9a-fA-F]{24})$/);
  return match ? match[1] : raw;
}

export function formatPhoneForTel(phone) {
  if (!phone || typeof phone !== "string") return null;
  const trimmed = phone.trim();
  if (trimmed.length === 0) return null;
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/[^0-9]/g, "");
  if (digits.length === 0) return null;
  return `${hasPlus ? "+" : ""}${digits}`;
}

export function extractApiError(
  error,
  fallback = "An unexpected error occurred."
) {
  const data = error?.response?.data;
  if (Array.isArray(data?.details) && data.details.length > 0) {
    return data.details.map((item) => item.message).join(" ");
  }
  return data?.message || error?.message || fallback;
}

export function extractApiFieldErrors(error) {
  const details = error?.response?.data?.details;
  if (!Array.isArray(details)) return {};
  const fieldErrors = {};
  for (const item of details) {
    if (item?.field && item?.message && !fieldErrors[item.field]) {
      const normalizedField = item.field.replace(/^body\./, "");
      fieldErrors[normalizedField] = item.message;
    }
  }
  return fieldErrors;
}
