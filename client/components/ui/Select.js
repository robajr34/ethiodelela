"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/utils/cn";

export function Select({
  id,
  name,
  value = "",
  onChange,
  onValueChange,
  options = [],
  placeholder,
  error = false,
  disabled = false,
  isLoading = false,
  loadingMessage = "Loading options...",
  emptyMessage = "No options available",
  errorMessage = "",
  retryLabel = "Retry",
  onRetry,
  className,
  menuClassName,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}) {
  const generatedId = useId();
  const triggerId = id || generatedId;
  const listboxId = `${triggerId}-listbox`;

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const optionRefs = useRef([]);

  const normalizedOptions = useMemo(() => {
    const items = [];
    if (placeholder !== undefined && placeholder !== null && placeholder !== "") {
      items.push({
        value: "",
        label: placeholder,
        isPlaceholder: true,
        disabled: false,
      });
    }
    for (const opt of options) {
      if (opt && typeof opt === "object") {
        items.push({
          value: String(opt.value ?? ""),
          label: opt.label ?? String(opt.value ?? ""),
          isPlaceholder: false,
          disabled: Boolean(opt.disabled),
        });
      }
    }
    return items;
  }, [options, placeholder]);

  const stringValue = value === undefined || value === null ? "" : String(value);

  const selectedOption = useMemo(
    () =>
      normalizedOptions.find(
        (opt) => !opt.isPlaceholder && opt.value === stringValue,
      ) || null,
    [normalizedOptions, stringValue],
  );

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open && highlightedIndex >= 0 && optionRefs.current[highlightedIndex]) {
      optionRefs.current[highlightedIndex].scrollIntoView({
        block: "nearest",
      });
    }
  }, [open, highlightedIndex]);

  const emitChange = (nextValue) => {
    if (typeof onValueChange === "function") {
      onValueChange(nextValue);
    }
    if (typeof onChange === "function") {
      onChange({
        target: { value: nextValue, name: name || "" },
        currentTarget: { value: nextValue, name: name || "" },
      });
    }
  };

  const handleSelectOption = (option) => {
    if (option.disabled) return;
    emitChange(option.value);
    setOpen(false);
  };

  const findNextEnabledIndex = (startIndex, direction) => {
    const len = normalizedOptions.length;
    if (len === 0) return -1;
    let index = startIndex;
    for (let i = 0; i < len; i += 1) {
      index = (index + direction + len) % len;
      if (!normalizedOptions[index].disabled) {
        return index;
      }
    }
    return -1;
  };

  const openMenu = () => {
    if (disabled) return;
    const currentIndex = normalizedOptions.findIndex(
      (opt) => opt.value === stringValue,
    );
    setHighlightedIndex(currentIndex >= 0 ? currentIndex : 0);
    setOpen(true);
  };

  const handleKeyDown = (event) => {
    if (disabled) return;

    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((prev) => findNextEnabledIndex(prev, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        findNextEnabledIndex(prev < 0 ? 0 : prev, -1),
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      setHighlightedIndex(findNextEnabledIndex(-1, 1));
    } else if (event.key === "End") {
      event.preventDefault();
      setHighlightedIndex(
        findNextEnabledIndex(normalizedOptions.length, -1),
      );
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const targetOption = normalizedOptions[highlightedIndex];
      if (targetOption && !targetOption.disabled) {
        handleSelectOption(targetOption);
      }
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {name && <input type="hidden" name={name} value={stringValue} />}

      <button
        id={triggerId}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-invalid={error || undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-[var(--surface)] pl-3.5 pr-3 text-left text-sm transition-colors cursor-pointer",
          "focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/20 focus:border-[var(--ring)]",
          "disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-60",
          error
            ? "border-[var(--status-danger-fg)] focus:border-[var(--status-danger-fg)]"
            : open
              ? "border-[var(--ring)] ring-2 ring-[var(--ring)]/15"
              : "border-[var(--border)] hover:border-[var(--accent)]/60",
          className,
        )}
      >
        <span
          className={cn(
            "truncate",
            selectedOption
              ? "text-[var(--text)]"
              : "text-[var(--text-secondary)]",
          )}
        >
          {isLoading
            ? loadingMessage
            : selectedOption
              ? selectedOption.label
              : placeholder || "Select..."}
        </span>
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
        ) : (
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-150",
              open && "rotate-180 text-[var(--accent)]",
            )}
          />
        )}
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={triggerId}
          className={cn(
            "absolute left-0 right-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[0_12px_28px_rgba(23,43,53,0.14)]",
            menuClassName,
          )}
        >
          {isLoading ? (
            <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              <span>{loadingMessage}</span>
            </div>
          ) : errorMessage ? (
            <div className="space-y-2 px-3 py-2.5 text-xs">
              <p className="text-[var(--status-danger-fg)]">{errorMessage}</p>
              {typeof onRetry === "function" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRetry();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--primary)] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{retryLabel}</span>
                </button>
              )}
            </div>
          ) : options.length === 0 ? (
            <div className="space-y-1">
              {stringValue !== "" && placeholder && (
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() =>
                    handleSelectOption({
                      value: "",
                      label: placeholder,
                      isPlaceholder: true,
                      disabled: false,
                    })
                  }
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)]"
                >
                  <span className="truncate">{placeholder}</span>
                </button>
              )}
              <div className="px-3 py-2 text-xs text-[var(--text-secondary)]">
                {emptyMessage}
              </div>
            </div>
          ) : (
            normalizedOptions.map((opt, index) => {
              const isSelected =
                opt.isPlaceholder
                  ? stringValue === ""
                  : opt.value === stringValue;
              const isHighlighted = index === highlightedIndex;

              return (
                <button
                  key={`${opt.isPlaceholder ? "__placeholder__" : opt.value}-${index}`}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={() => handleSelectOption(opt)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                    "disabled:pointer-events-none disabled:opacity-45",
                    isSelected
                      ? "bg-[var(--primary)]/10 font-medium text-[var(--primary)]"
                      : isHighlighted
                        ? "bg-[var(--surface-muted)] text-[var(--text)]"
                        : opt.isPlaceholder
                          ? "text-[var(--text-secondary)]"
                          : "text-[var(--text)]",
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && !opt.isPlaceholder && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
