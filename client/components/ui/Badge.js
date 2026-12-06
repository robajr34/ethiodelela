import { cn } from "@/utils/cn";

const BADGE_VARIANTS = {
  neutral: "bg-[var(--status-inactive-bg)] text-[var(--status-inactive-fg)]",
  available: "bg-[var(--status-available-bg)] text-[var(--status-available-fg)]",
  sold: "bg-[var(--status-sold-bg)] text-[var(--status-sold-fg)]",
  reserved: "bg-[var(--status-reserved-bg)] text-[var(--status-reserved-fg)]",
  inactive: "bg-[var(--status-inactive-bg)] text-[var(--status-inactive-fg)]",
  info: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)]",
  danger: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
  accent: "bg-[var(--accent)]/15 text-[var(--accent)]",
};

const BADGE_SIZES = {
  sm: "px-2 py-0.5 text-[11px]",
  md: "px-2.5 py-0.5 text-xs",
};

export function Badge({
  variant = "neutral",
  size = "md",
  className,
  children,
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md font-medium whitespace-nowrap",
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        BADGE_SIZES[size] || BADGE_SIZES.md,
        className
      )}
    >
      {children}
    </span>
  );
}
