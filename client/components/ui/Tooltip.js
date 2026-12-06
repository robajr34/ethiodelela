"use client";

import { useState } from "react";
import { cn } from "@/utils/cn";

export function Tooltip({ content, children, className }) {
  const [visible, setVisible] = useState(false);

  if (!content) return children;

  return (
    <span
      className={cn("relative inline-flex", className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[var(--primary)] px-2.5 py-1 text-xs font-medium text-[var(--primary-foreground)] shadow-sm"
        >
          {content}
        </span>
      )}
    </span>
  );
}
