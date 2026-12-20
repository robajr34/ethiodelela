"use client";

import Link from "next/link";
import { Check, Mail, MapPin, Phone, Tag, UserRound } from "lucide-react";
import { BROKER_CONTACT } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { useLanguage } from "@/hooks/useLanguage";
import { formatDate } from "@/utils/date.utils";
import {
  formatLocation,
  formatPhoneForTel,
  formatPriceETB,
} from "@/utils/format.utils";
import {
  Badge,
  Breadcrumb,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { PropertyGallery } from "@/components/public/PropertyGallery";
import { PropertyCard } from "@/components/public/PropertyCard";
import { InquiryForm } from "@/features/inquiries/inquiry.form";

const STATUS_BADGE_VARIANT = {
  available: "available",
  reserved: "reserved",
  sold: "sold",
  inactive: "inactive",
};

export function PropertyDetailView({ property, relatedProperties = [] }) {
  const { t } = useLanguage();

  if (!property) return null;

  const phoneHref = formatPhoneForTel(BROKER_CONTACT.PHONE);
  const hasBrokerContact = Boolean(
    BROKER_CONTACT.FULL_NAME ||
      phoneHref ||
      BROKER_CONTACT.EMAIL ||
      BROKER_CONTACT.OFFICE
  );

  const hasDiscount = Number(property.discount) > 0;
  const effectivePrice = hasDiscount
    ? property.discountedPrice ??
      property.price - (property.price * property.discount) / 100
    : property.price;

  const statusVariant = STATUS_BADGE_VARIANT[property.status] || "neutral";
  const statusLabel =
    t(`status.${property.status}`) || property.status;

  const specEntries =
    property.specifications && typeof property.specifications === "object"
      ? Object.entries(property.specifications).filter(
          ([, val]) => val !== undefined && val !== null && val !== ""
        )
      : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Breadcrumb
          items={[
            { label: t("nav.home"), href: PUBLIC_ROUTES.HOME },
            { label: t("nav.properties"), href: PUBLIC_ROUTES.PROPERTIES },
            ...(property.category?.category && property.category?.slug
              ? [
                  {
                    label: property.category.category,
                    href: PUBLIC_ROUTES.CATEGORY_DETAIL(property.category.slug),
                  },
                ]
              : []),
            { label: property.name },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <PropertyGallery
            images={property.images || []}
            propertyName={property.name}
          />

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusVariant}>{statusLabel}</Badge>
              {property.isFeatured && (
                <Badge variant="accent">
                  {t("public.propertyDetail.featured")}
                </Badge>
              )}
              {property.isNegotiable && (
                <Badge variant="info">
                  {t("public.propertyDetail.negotiable")}
                </Badge>
              )}
              {property.category?.category && (
                <Link
                  href={
                    property.category.slug
                      ? PUBLIC_ROUTES.CATEGORY_DETAIL(property.category.slug)
                      : PUBLIC_ROUTES.CATEGORIES
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>{property.category.category}</span>
                </Link>
              )}
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-[var(--primary)] sm:text-3xl">
              {property.name}
            </h1>

            <div className="flex flex-wrap items-baseline justify-between gap-4 border-y border-[var(--border)] py-4">
              <div>
                <p className="text-2xl font-semibold text-[var(--primary)]">
                  {formatPriceETB(effectivePrice)}
                </p>
                {hasDiscount && (
                  <p className="text-sm text-[var(--text-secondary)]">
                    <span className="line-through">
                      {formatPriceETB(property.price)}
                    </span>{" "}
                    <span>
                      {t("public.propertyDetail.percentOff", {
                        discount: property.discount,
                      })}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex flex-col items-start gap-1 text-sm text-[var(--text-secondary)] sm:items-end">
                <p className="flex items-center gap-1.5 text-[var(--text)]">
                  <MapPin className="h-4 w-4 text-[var(--accent)]" />
                  <span>{formatLocation(property.location)}</span>
                </p>
                {property.location?.specificLocation && (
                  <p className="text-xs">{property.location.specificLocation}</p>
                )}
                <p className="text-xs">
                  {t("public.propertyDetail.listedOn", {
                    date: formatDate(property.publishedAt || property.createdAt),
                  })}
                </p>
              </div>
            </div>
          </div>

          {property.description && (
            <section className="space-y-2.5">
              <h2 className="text-lg font-semibold text-[var(--text)]">
                {t("public.propertyDetail.description")}
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                {property.description}
              </p>
            </section>
          )}

          {specEntries.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[var(--text)]">
                {t("public.propertyDetail.specifications")}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {specEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm"
                  >
                    <span className="capitalize text-[var(--text-secondary)]">
                      {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
                    </span>
                    <span className="font-medium text-[var(--text)]">
                      {typeof value === "boolean"
                        ? value
                          ? t("common.yes")
                          : t("common.no")
                        : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {Array.isArray(property.additionalFeatures) &&
            property.additionalFeatures.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-[var(--text)]">
                  {t("public.propertyDetail.featuresAmenities")}
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {property.additionalFeatures.map((feature, idx) => (
                    <div
                      key={`${feature}-${idx}`}
                      className="flex items-center gap-2 text-sm text-[var(--text)]"
                    >
                      <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>
                {t("public.propertyDetail.inquireCardTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <InquiryForm
                propertyId={property._id}
                propertyStatus={property.status}
              />
            </CardContent>
          </Card>

          {hasBrokerContact && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {t("public.propertyDetail.brokerContactTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-[var(--text-secondary)]">
                {BROKER_CONTACT.FULL_NAME && (
                  <p className="flex items-center gap-2.5 font-medium text-[var(--text)]">
                    <UserRound className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <span>{BROKER_CONTACT.FULL_NAME}</span>
                  </p>
                )}
                {phoneHref && (
                  <p className="flex items-center gap-2.5 text-[var(--text)]">
                    <Phone className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <a href={`tel:${phoneHref}`} className="hover:underline">
                      {BROKER_CONTACT.PHONE}
                    </a>
                  </p>
                )}
                {BROKER_CONTACT.EMAIL && (
                  <p className="flex items-center gap-2.5 text-[var(--text)]">
                    <Mail className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <a
                      href={`mailto:${BROKER_CONTACT.EMAIL}`}
                      className="break-all hover:underline"
                    >
                      {BROKER_CONTACT.EMAIL}
                    </a>
                  </p>
                )}
                {BROKER_CONTACT.OFFICE && (
                  <p className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <span>{BROKER_CONTACT.OFFICE}</span>
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </aside>
      </div>

      {relatedProperties.length > 0 && (
        <section className="mt-16 border-t border-[var(--border)] pt-12">
          <h2 className="mb-6 text-xl font-semibold text-[var(--primary)]">
            {t("public.propertyDetail.relatedProperties")}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProperties.map((item) => (
              <PropertyCard key={item._id} property={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
