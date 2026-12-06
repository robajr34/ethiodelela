"use client";

import { cn } from "@/utils/cn";

export function Textarea({
  id,
  rows = 4,
  error = false,
  disabled = false,
  className,
  ...props
}) {
  return (
    <textarea
      id={id}
      rows={rows}
      disabled={disabled}
      aria-invalid={error || undefined}
      className={cn(
        "w-full rounded-lg border bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text)] transition-colors",
        "placeholder:text-[var(--text-secondary)]",
        "focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/20 focus:border-[var(--ring)]",
        "disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-60",
        error
          ? "border-[var(--status-danger-fg)] focus:border-[var(--status-danger-fg)] focus:ring-[var(--status-danger-fg)]/20"
          : "border-[var(--border)]",
        className
      )}
      {...props}
    />
  );
}
