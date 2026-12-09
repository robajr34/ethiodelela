import { cn } from "@/utils/cn";

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-[0_1px_3px_rgba(23,43,53,0.04)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 border-b border-[var(--border)] px-6 py-4",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardTitle({ className, children }) {
  return (
    <h3 className={cn("text-base font-semibold text-[var(--text)]", className)}>
      {children}
    </h3>
  );
}

export function CardDescription({ className, children }) {
  return (
    <p className={cn("text-sm text-[var(--text-secondary)]", className)}>
      {children}
    </p>
  );
}

export function CardContent({ className, children }) {
  return <div className={cn("p-6", className)}>{children}</div>;
}

export function CardFooter({ className, children }) {
  return (
    <div
      className={cn(
        "flex items-center justify-end gap-3 border-t border-[var(--border)] px-6 py-4",
        className
      )}
    >
      {children}
    </div>
  );
}
