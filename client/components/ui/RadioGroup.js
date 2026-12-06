"use client";

import { cn } from "@/utils/cn";

export function RadioGroup({
  name,
  value,
  onChange,
  options = [],
  orientation = "vertical",
  disabled = false,
  className,
}) {
  return (
    <div
      role="radiogroup"
      className={cn(
        "flex gap-3",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
        className
      )}
    >
      {options.map((opt) => {
        const isChecked = value === opt.value;
        const isOptDisabled = disabled || opt.disabled;
        const optId = `${name}-${opt.value}`;

        return (
          <label
            key={opt.value}
            htmlFor={optId}
            className={cn(
              "inline-flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition-colors",
              isChecked
                ? "border-[var(--primary)] bg-[var(--surface-muted)]"
                : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]/60",
              isOptDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
            )}
          >
            <input
              id={optId}
              type="radio"
              name={name}
              value={opt.value}
              checked={isChecked}
              disabled={isOptDisabled}
              onChange={() => onChange?.(opt.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                "peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--ring)]",
                isChecked
                  ? "border-[var(--primary)]"
                  : "border-[var(--border)] bg-[var(--surface)]"
              )}
            >
              {isChecked && (
                <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
              )}
            </span>
            <span className="flex flex-col">
              <span className="font-medium text-[var(--text)]">{opt.label}</span>
              {opt.description && (
                <span className="text-xs text-[var(--text-secondary)]">
                  {opt.description}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
