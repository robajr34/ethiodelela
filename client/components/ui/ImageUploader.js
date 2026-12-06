"use client";

import { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { ImagePlus, Trash2 } from "lucide-react";
import { IMAGE_UPLOAD_CONSTRAINTS } from "@/constants/app.constants";
import { cn } from "@/utils/cn";
import { IconButton } from "./Button";

export function ImageUploader({
  files = [],
  onFilesChange,
  existingCount = 0,
  maxFiles = IMAGE_UPLOAD_CONSTRAINTS.MAX_IMAGES_PER_PROPERTY,
  maxSizeBytes = IMAGE_UPLOAD_CONSTRAINTS.MAX_SIZE_BYTES,
  onValidationError,
  disabled = false,
  className,
}) {
  const inputRef = useRef(null);
  const remainingSlots = Math.max(0, maxFiles - existingCount - files.length);

  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      for (const item of previews) {
        URL.revokeObjectURL(item.url);
      }
    };
  }, [previews]);

  const handleSelectFiles = (selectedList) => {
    const incoming = Array.from(selectedList || []);
    if (incoming.length === 0) return;

    const accepted = [];
    for (const file of incoming) {
      if (!IMAGE_UPLOAD_CONSTRAINTS.ACCEPTED_MIME_TYPES.includes(file.type)) {
        onValidationError?.(
          `Unsupported format "${file.name}". Allowed: JPEG, JPG, PNG, WEBP.`
        );
        continue;
      }
      if (file.size > maxSizeBytes) {
        onValidationError?.(`"${file.name}" exceeds the 5 MB size limit.`);
        continue;
      }
      accepted.push(file);
    }

    const totalAllowed = Math.max(0, maxFiles - existingCount);
    const combined = [...files, ...accepted];
    if (combined.length > totalAllowed) {
      onValidationError?.(
        `Maximum ${maxFiles} images allowed per property.`
      );
      onFilesChange?.(combined.slice(0, totalAllowed));
      return;
    }

    onFilesChange?.(combined);
  };

  const handleRemoveFile = (indexToRemove) => {
    onFilesChange?.(files.filter((_, index) => index !== indexToRemove));
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div
        role="button"
        tabIndex={disabled || remainingSlots === 0 ? -1 : 0}
        onClick={() => {
          if (!disabled && remainingSlots > 0) {
            inputRef.current?.click();
          }
        }}
        onKeyDown={(event) => {
          if (
            (event.key === "Enter" || event.key === " ") &&
            !disabled &&
            remainingSlots > 0
          ) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)]/40 px-4 py-6 text-center transition-colors",
          disabled || remainingSlots === 0
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer hover:border-[var(--primary)] hover:bg-[var(--surface-muted)]/70",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        )}
      >
        <ImagePlus className="mb-2 h-6 w-6 text-[var(--text-secondary)]" />
        <p className="text-sm font-medium text-[var(--text)]">
          {remainingSlots > 0
            ? "Click to select property images"
            : "Maximum image limit reached"}
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          JPEG, JPG, PNG, or WEBP up to 5 MB each ({remainingSlots} slot
          {remainingSlots === 1 ? "" : "s"} left)
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          disabled={disabled || remainingSlots === 0}
          onChange={(event) => {
            handleSelectFiles(event.target.files);
            event.target.value = "";
          }}
          className="sr-only"
        />
      </div>

      {previews.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {previews.map((item, idx) => (
            <div
              key={`${item.file.name}-${idx}`}
              className="group relative aspect-video overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]"
            >
              <Image
                src={item.url}
                alt={item.file.name}
                fill
                unoptimized
                className="object-cover"
              />
              <div className="absolute right-1.5 top-1.5">
                <IconButton
                  label={`Remove ${item.file.name}`}
                  size="sm"
                  variant="danger"
                  onClick={() => handleRemoveFile(idx)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
