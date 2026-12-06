import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  if (typeof value === "string") {
    const parsed = parseISO(value);
    return isValid(parsed) ? parsed : null;
  }
  const parsed = new Date(value);
  return isValid(parsed) ? parsed : null;
};

export function formatDate(value, pattern = "MMM d, yyyy") {
  const date = toDate(value);
  if (!date) return "—";
  return format(date, pattern);
}

export function formatDateTime(value, pattern = "MMM d, yyyy · h:mm a") {
  const date = toDate(value);
  if (!date) return "—";
  return format(date, pattern);
}

export function formatRelativeTime(value) {
  const date = toDate(value);
  if (!date) return "—";
  return formatDistanceToNow(date, { addSuffix: true });
}
