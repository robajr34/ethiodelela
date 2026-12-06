import Image from "next/image";
import Link from "next/link";
import { Building2, MapPin } from "lucide-react";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  buildPropertySlug,
  formatLocation,
  formatPriceETB,
} from "@/utils/format.utils";
import { Badge } from "@/components/ui";

const STATUS_BADGE_VARIANT = {
  available: "available",
  reserved: "reserved",
  sold: "sold",
  inactive: "inactive",
};

const STATUS_LABEL = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  inactive: "Inactive",
};

export function PropertyCard({ property, priority = false }) {
  if (!property) return null;

  const slug = buildPropertySlug(property);
  const href = PUBLIC_ROUTES.PROPERTY_DETAIL(slug);
  const coverImage = property.images?.[0]?.url || null;
  const hasDiscount = Number(property.discount) > 0;
  const effectivePrice = hasDiscount
    ? property.discountedPrice ??
      property.price - (property.price * property.discount) / 100
    : property.price;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]/60">
      <Link
        href={href}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--surface-muted)]"
      >
        {coverImage ? (
          <Image
            src={coverImage}
            alt={property.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={priority}
            loading={priority ? undefined : "lazy"}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
            <Building2 className="h-10 w-10 opacity-40" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant={STATUS_BADGE_VARIANT[property.status] || "neutral"}>
            {STATUS_LABEL[property.status] || property.status}
          </Badge>
          {property.isFeatured && <Badge variant="accent">Featured</Badge>}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2">
          {property.category?.category && (
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--accent)]">
              {property.category.category}
            </p>
          )}
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-[var(--text)]">
            <Link href={href} className="hover:text-[var(--primary)]">
              {property.name}
            </Link>
          </h3>
          <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{formatLocation(property.location)}</span>
          </p>
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-[var(--border)] pt-3.5">
          <div>
            <p className="text-base font-semibold text-[var(--primary)]">
              {formatPriceETB(effectivePrice)}
            </p>
            {hasDiscount && (
              <p className="text-xs text-[var(--text-secondary)] line-through">
                {formatPriceETB(property.price)}
              </p>
            )}
          </div>
          {property.isNegotiable && (
            <span className="text-xs text-[var(--text-secondary)]">
              Negotiable
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
