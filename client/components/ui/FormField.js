import { cn } from "@/utils/cn";

export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  className,
  children,
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--text)]"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-[var(--status-danger-fg)]">*</span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-xs text-[var(--status-danger-fg)]">
          {error}
        </p>
      ) : (
        hint && (
          <p className="text-xs text-[var(--text-secondary)]">{hint}</p>
        )
      )}
    </div>
  );
}
