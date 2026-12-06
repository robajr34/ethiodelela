"use client";

import { Search, X } from "lucide-react";
import { cn } from "@/utils/cn";

export function Input({
  id,
  type = "text",
  error = false,
  disabled = false,
  leftElement,
  rightElement,
  className,
  wrapperClassName,
  ...props
}) {
  return (
    <div className={cn("relative flex items-center", wrapperClassName)}>
      {leftElement && (
        <span className="pointer-events-none absolute left-3 flex items-center text-[var(--text-secondary)]">
          {leftElement}
        </span>
      )}
      <input
        id={id}
        type={type}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          "h-10 w-full rounded-lg border bg-[var(--surface)] px-3.5 text-sm text-[var(--text)] transition-colors",
          "placeholder:text-[var(--text-secondary)]",
          "focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/20 focus:border-[var(--ring)]",
          "disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-60",
          error
            ? "border-[var(--status-danger-fg)] focus:border-[var(--status-danger-fg)] focus:ring-[var(--status-danger-fg)]/20"
            : "border-[var(--border)]",
          leftElement && "pl-9",
          rightElement && "pr-10",
          className
        )}
        {...props}
      />
      {rightElement && (
        <span className="absolute right-2.5 flex items-center text-[var(--text-secondary)]">
          {rightElement}
        </span>
      )}
    </div>
  );
}

export function SearchInput({
  value = "",
  onChange,
  onClear,
  placeholder = "Search...",
  className,
  ...props
}) {
  return (
    <Input
      type="search"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      leftElement={<Search className="h-4 w-4" />}
      rightElement={
        value && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null
      }
      className={cn("[&::-webkit-search-cancel-button]:hidden", className)}
      {...props}
    />
  );
}
