"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/utils/cn";

export function Select({
  id,
  options = [],
  placeholder,
  error = false,
  disabled = false,
  className,
  children,
  ...props
}) {
  return (
    <div className="relative">
      <select
        id={id}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          "h-10 w-full appearance-none rounded-lg border bg-[var(--surface)] pl-3.5 pr-9 text-sm text-[var(--text)] transition-colors cursor-pointer",
          "focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/20 focus:border-[var(--ring)]",
          "disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-60",
          error
            ? "border-[var(--status-danger-fg)] focus:border-[var(--status-danger-fg)]"
            : "border-[var(--border)]",
          className
        )}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
    </div>
  );
}
