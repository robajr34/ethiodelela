"use client";

import { cn } from "@/utils/cn";
import { LoadingSpinner } from "./LoadingSpinner";

const BUTTON_VARIANTS = {
  primary:
    "bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] border border-transparent shadow-[0_1px_2px_rgba(23,43,53,0.12)]",
  accent:
    "bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] border border-transparent shadow-[0_1px_2px_rgba(23,43,53,0.12)]",
  secondary:
    "bg-[var(--surface-muted)] text-[var(--text)] hover:bg-[var(--border)] border border-[var(--border)]",
  outline:
    "bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:bg-[var(--surface-muted)] hover:border-[var(--primary)]/30",
  ghost:
    "bg-transparent text-[var(--text)] hover:bg-[var(--surface-muted)] border border-transparent",
  danger:
    "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-transparent hover:opacity-90",
};

const BUTTON_SIZES = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-md",
  md: "h-10 px-4 text-sm gap-2 rounded-lg",
  lg: "h-11 px-5 text-sm gap-2 rounded-lg",
};

export function Button({
  type = "button",
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  className,
  children,
  ...props
}) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-colors cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]",
        "disabled:pointer-events-none disabled:opacity-50",
        BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary,
        BUTTON_SIZES[size] || BUTTON_SIZES.md,
        className
      )}
      {...props}
    >
      {isLoading ? (
        <LoadingSpinner size="sm" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      {children}
      {!isLoading && rightIcon && (
        <span className="inline-flex shrink-0">{rightIcon}</span>
      )}
    </button>
  );
}

const ICON_BUTTON_SIZES = {
  sm: "h-8 w-8 rounded-md",
  md: "h-9 w-9 rounded-lg",
  lg: "h-10 w-10 rounded-lg",
};

export function IconButton({
  type = "button",
  variant = "ghost",
  size = "md",
  isLoading = false,
  disabled = false,
  label,
  className,
  children,
  ...props
}) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center transition-colors cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]",
        "disabled:pointer-events-none disabled:opacity-50",
        BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.ghost,
        ICON_BUTTON_SIZES[size] || ICON_BUTTON_SIZES.md,
        className
      )}
      {...props}
    >
      {isLoading ? <LoadingSpinner size="sm" /> : children}
    </button>
  );
}
