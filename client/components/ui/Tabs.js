"use client";

import { cn } from "@/utils/cn";

export function Tabs({ tabs = [], activeTab, onChange, className }) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-1",
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === activeTab;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={tab.disabled}
            onClick={() => onChange?.(tab.value)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
              "disabled:pointer-events-none disabled:opacity-50",
              isActive
                ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text)]"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
