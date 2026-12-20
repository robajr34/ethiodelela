"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";
import { Button } from "./Button";

export function Pagination({
  page = 1,
  totalPages = 1,
  onPageChange,
  previousLabel = "Previous",
  nextLabel = "Next",
  pageLabel = "Page",
  ofLabel = "of",
  className,
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-between gap-4", className)}
    >
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange?.(page - 1)}
        leftIcon={<ChevronLeft className="h-4 w-4" />}
      >
        {previousLabel}
      </Button>

      <span className="text-sm text-[var(--text-secondary)]">
        {pageLabel}{" "}
        <strong className="font-medium text-[var(--text)]">{page}</strong>{" "}
        {ofLabel}{" "}
        <strong className="font-medium text-[var(--text)]">{totalPages}</strong>
      </span>

      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange?.(page + 1)}
        rightIcon={<ChevronRight className="h-4 w-4" />}
      >
        {nextLabel}
      </Button>
    </nav>
  );
}
