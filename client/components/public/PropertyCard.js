"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Building2, Loader2, MapPin } from "lucide-react";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { BROKER_CONTACT } from "@/constants/app.constants";
import { useLanguage } from "@/hooks/useLanguage";
import {
  buildPropertySlug,
  formatLocation,
  formatPriceETB,
} from "@/utils/format.utils";
import { cn } from "@/utils/cn";
import { Badge, CallNowButton } from "@/components/ui";

const STATUS_BADGE_VARIANT = {
  available: "available",
  reserved: "reserved",
  sold: "sold",
  inactive: "inactive",
};

const SPEC_SUMMARY_KEYS = [
  { keys: ["bedrooms", "Bedrooms"], suffixKey: "public.card.beds" },
  { keys: ["bathrooms", "Bathrooms"], suffixKey: "public.card.baths" },
  { keys: ["areaSqm", "AreaSqm", "area"], suffixKey: "public.card.sqm" },
];

export function PropertyCard({ property, priority = false }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [navigatingHref, setNavigatingHref] = useState(null);
  const [imageError, setImageError] = useState(false);

  const slug = property ? buildPropertySlug(property) : "";
  const href = slug ? PUBLIC_ROUTES.PROPERTY_DETAIL(slug) : "";
  const isNavigating = Boolean(navigatingHref && pathname !== navigatingHref);

  useEffect(() => {
    if (!navigatingHref) return undefined;
    const timer = setTimeout(() => {
      setNavigatingHref(null);
    }, 10000);
    return () => clearTimeout(timer);
  }, [navigatingHref]);

  if (!property) return null;

  const coverImage = !imageError ? property.images?.[0]?.url || null : null;
  const hasDiscount = Number(property.discount) > 0;
  const effectivePrice = hasDiscount
    ? property.discountedPrice ??
      property.price - (property.price * property.discount) / 100
    : property.price;

  const specHighlights = [];
  if (property.specifications && typeof property.specifications === "object") {
    for (const item of SPEC_SUMMARY_KEYS) {
      const foundKey = item.keys.find(
        (k) =>
          property.specifications[k] !== undefined &&
          property.specifications[k] !== null &&
          property.specifications[k] !== "",
      );
      if (foundKey) {
        specHighlights.push(
          `${property.specifications[foundKey]} ${t(item.suffixKey)}`,
        );
      }
    }
  }

  const handleNavigationClick = (event) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }

    if (isNavigating) {
      event.preventDefault();
      return;
    }

    if (pathname !== href) {
      setNavigatingHref(href);
    }
  };

  return (
    <article
      aria-busy={isNavigating || undefined}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-[#E6E8E7] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(23,43,53,0.05)] transition-all duration-200",
        isNavigating
          ? "border-[#B48C58] ring-2 ring-[#B48C58]/25"
          : "hover:-translate-y-0.5 hover:border-[#B48C58]/60 hover:shadow-[0_12px_24px_rgba(23,43,53,0.08)]",
      )}
    >
      <Link
        href={href}
        onClick={handleNavigationClick}
        aria-disabled={isNavigating || undefined}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#F0F1EF]"
      >
        {coverImage ? (
          <Image
            src={coverImage}
            alt={property.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={priority}
            loading={priority ? undefined : "lazy"}
            onError={() => setImageError(true)}
            className={cn(
              "object-cover transition-transform duration-300",
              isNavigating ? "scale-[1.02] opacity-80" : "group-hover:scale-[1.03]",
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#737D82]">
            <Building2 className="h-10 w-10 opacity-40" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant={STATUS_BADGE_VARIANT[property.status] || "neutral"}>
            {t(`status.${property.status}`, property.status)}
          </Badge>
          {property.isFeatured && (
            <Badge className="bg-[#172B35]/90 text-[#B48C58] backdrop-blur-xs">
              {t("public.card.featured")}
            </Badge>
          )}
        </div>

        {hasDiscount && (
          <div className="absolute right-3 top-3">
            <span className="rounded-md bg-[#B48C58] px-2 py-0.5 text-[11px] font-semibold text-white">
              {t("public.card.percentOff", { discount: property.discount })}
            </span>
          </div>
        )}

        {isNavigating && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#172B35]/35 backdrop-blur-[1px]">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#172B35] shadow-md">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B48C58]" />
              <span>{t("public.card.openingListing")}</span>
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            {property.category?.category ? (
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B48C58]">
                {property.category.category}
              </p>
            ) : (
              <span />
            )}
            <Link
              href={href}
              onClick={handleNavigationClick}
              aria-label={t("public.card.viewLabel", { name: property.name })}
              aria-disabled={isNavigating || undefined}
              className="text-[#737D82] transition-colors group-hover:text-[#172B35]"
            >
              {isNavigating ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#B48C58]" />
              ) : (
                <ArrowUpRight className="h-4 w-4" />
              )}
            </Link>
          </div>

          <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug text-[#202A30]">
            <Link
              href={href}
              onClick={handleNavigationClick}
              aria-disabled={isNavigating || undefined}
              className="transition-colors hover:text-[#172B35]"
            >
              {property.name}
            </Link>
          </h3>

          <p className="flex items-center gap-1.5 text-xs text-[#737D82]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B48C58]" />
            <span className="truncate">{formatLocation(property.location)}</span>
          </p>

          {specHighlights.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {specHighlights.map((spec) => (
                <span
                  key={spec}
                  className="rounded-md border border-[#E6E8E7] bg-[#F7F7F5] px-2 py-0.5 text-[11px] font-medium text-[#202A30]"
                >
                  {spec}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-[#E6E8E7] pt-4">
          <div>
            <p className="text-base font-semibold text-[#172B35] tabular-nums">
              {formatPriceETB(effectivePrice)}
            </p>
            {hasDiscount && (
              <p className="text-xs text-[#737D82] line-through tabular-nums">
                {formatPriceETB(property.price)}
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-1">
            {property.isNegotiable && (
              <span className="text-[11px] font-medium text-[#737D82]">
                {t("public.card.negotiable")}
              </span>
            )}
            <CallNowButton phone={BROKER_CONTACT.PHONE} size="sm" />
          </div>
        </div>
      </div>
    </article>
  );
}
