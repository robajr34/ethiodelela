"use client";

import { Check } from "lucide-react";
import { cn } from "@/utils/cn";

export function Checkbox({
  id,
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className,
  ...props
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "inline-flex items-start gap-2.5 select-none",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        className
      )}
    >
      <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="peer sr-only"
          {...props}
        />
        <span
          aria-hidden="true"
          className={cn(
            "flex h-4 w-4 items-center justify-center rounded border transition-colors",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--ring)] peer-focus-visible:ring-offset-2",
            checked
              ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
              : "border-[var(--border)] bg-[var(--surface)]"
          )}
        >
          {checked && <Check className="h-3 w-3 stroke-[3]" />}
        </span>
      </span>
      {(label || description) && (
        <span className="flex flex-col text-sm">
          {label && (
            <span className="font-medium text-[var(--text)]">{label}</span>
          )}
          {description && (
            <span className="text-xs text-[var(--text-secondary)]">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
