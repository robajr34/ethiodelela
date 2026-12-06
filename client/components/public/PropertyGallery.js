"use client";

import { useState } from "react";
import Image from "next/image";
import { Building2, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";
import { IconButton } from "@/components/ui";

export function PropertyGallery({ images = [], propertyName = "Property" }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!Array.isArray(images) || images.length === 0) {
    return (
      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-secondary)]">
        <Building2 className="h-12 w-12 opacity-40" />
        <p className="mt-2 text-sm">No photos provided for this listing</p>
      </div>
    );
  }

  const activeImage = images[selectedIndex] || images[0];

  const handlePrev = () => {
    setSelectedIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setSelectedIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]">
        <Image
          src={activeImage.url}
          alt={`${propertyName} — photo ${selectedIndex + 1}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
        />
        {images.length > 1 && (
          <>
            <div className="absolute left-3 top-1/2 -translate-y-1/2">
              <IconButton
                label="Previous photo"
                variant="outline"
                onClick={handlePrev}
                className="bg-[var(--surface)]/90"
              >
                <ChevronLeft className="h-4 w-4" />
              </IconButton>
            </div>
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <IconButton
                label="Next photo"
                variant="outline"
                onClick={handleNext}
                className="bg-[var(--surface)]/90"
              >
                <ChevronRight className="h-4 w-4" />
              </IconButton>
            </div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
          {images.map((image, idx) => (
            <button
              key={image.publicId || idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-label={`View photo ${idx + 1}`}
              className={cn(
                "relative aspect-[16/10] overflow-hidden rounded-lg border transition-all cursor-pointer",
                idx === selectedIndex
                  ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20"
                  : "border-[var(--border)] opacity-75 hover:opacity-100"
              )}
            >
              <Image
                src={image.url}
                alt={`${propertyName} thumbnail ${idx + 1}`}
                fill
                loading="lazy"
                sizes="140px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
