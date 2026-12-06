import { cn } from "@/utils/cn";

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-md bg-[var(--surface-muted)]",
        className
      )}
    />
  );
}
