import { cn } from "@/utils/cn";

const AVATAR_SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-11 w-11 text-base",
};

export function Avatar({ name = "Admin", size = "md", className }) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0]?.[0] || "A").toUpperCase();

  return (
    <span
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--primary)] font-semibold text-[var(--primary-foreground)]",
        AVATAR_SIZES[size] || AVATAR_SIZES.md,
        className
      )}
    >
      {initials}
    </span>
  );
}
