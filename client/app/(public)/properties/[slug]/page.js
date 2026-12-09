import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Mail, MapPin, Phone, Tag, UserRound } from "lucide-react";
import { BROKER_CONTACT, SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  fetchPublicProperties,
  fetchPublicPropertyByIdResult,
} from "@/lib/server-api";
import {
  buildPropertySlug,
  extractPropertyIdFromSlug,
  formatLocation,
  formatPhoneForTel,
  formatPriceETB,
} from "@/utils/format.utils";
import { formatDate } from "@/utils/date.utils";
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
import { PropertyDetailErrorState } from "@/components/public/PropertyDetailErrorState";
import { InquiryForm } from "@/features/inquiries/inquiry.form";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const propertyId = extractPropertyIdFromSlug(slug);
  const propertyResult = await fetchPublicPropertyByIdResult(propertyId);
  const property = propertyResult.data;

  if (!property) {
    return {
      title:
        propertyResult.status === "not_found"
          ? "Property Not Found"
          : "Property Details",
    };
  }

  const canonicalUrl = `${SITE_URL}${PUBLIC_ROUTES.PROPERTY_DETAIL(
    buildPropertySlug(property)
  )}`;
  const locationText = formatLocation(property.location);
  const description =
    property.description?.slice(0, 155) ||
    `${property.name} in ${locationText} — ${formatPriceETB(property.price)} on ${SITE_NAME}.`;
  const ogImage = property.images?.[0]?.url;

  return {
    title: property.name,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: property.name,
      description,
      url: canonicalUrl,
      type: "website",
      ...(ogImage ? { images: [{ url: ogImage, alt: property.name }] } : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title: property.name,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

const STATUS_BADGE = {
  available: { variant: "available", label: "Available" },
  reserved: { variant: "reserved", label: "Reserved" },
  sold: { variant: "sold", label: "Sold" },
  inactive: { variant: "inactive", label: "Inactive" },
};

export default async function PropertyDetailPage({ params }) {
  const { slug } = await params;
  const propertyId = extractPropertyIdFromSlug(slug);
  const propertyResult = await fetchPublicPropertyByIdResult(propertyId);

  if (propertyResult.status === "not_found") {
    notFound();
  }

  if (propertyResult.status === "error" || !propertyResult.data) {
    return <PropertyDetailErrorState message={propertyResult.error} />;
  }

  const property = propertyResult.data;
  const phoneHref = formatPhoneForTel(BROKER_CONTACT.PHONE);
  const hasBrokerContact = Boolean(
    BROKER_CONTACT.FULL_NAME ||
      phoneHref ||
      BROKER_CONTACT.EMAIL ||
      BROKER_CONTACT.OFFICE
  );

  const categoryId = property.category?._id || property.category;
  const relatedData = categoryId
    ? await fetchPublicProperties({ category: categoryId, limit: 4 })
    : { properties: [] };
  const relatedProperties = (relatedData.properties || [])
    .filter((item) => item._id !== property._id)
    .slice(0, 3);

  const hasDiscount = Number(property.discount) > 0;
  const effectivePrice = hasDiscount
    ? property.discountedPrice ??
      property.price - (property.price * property.discount) / 100
    : property.price;
  const statusInfo = STATUS_BADGE[property.status] || {
    variant: "neutral",
    label: property.status,
  };

  const specEntries =
    property.specifications && typeof property.specifications === "object"
      ? Object.entries(property.specifications).filter(
          ([, val]) => val !== undefined && val !== null && val !== ""
        )
      : [];

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.name,
    description: property.description || undefined,
    url: `${SITE_URL}${PUBLIC_ROUTES.PROPERTY_DETAIL(buildPropertySlug(property))}`,
    image: property.images?.map((img) => img.url) || undefined,
    offers: {
      "@type": "Offer",
      price: effectivePrice,
      priceCurrency: "ETB",
      availability:
        property.status === "available"
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <div className="mb-6">
        <Breadcrumb
          items={[
            { label: "Home", href: PUBLIC_ROUTES.HOME },
            { label: "Properties", href: PUBLIC_ROUTES.PROPERTIES },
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
              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              {property.isFeatured && <Badge variant="accent">Featured</Badge>}
              {property.isNegotiable && (
                <Badge variant="info">Negotiable</Badge>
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
                    <span>({property.discount}% off)</span>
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
                  Listed {formatDate(property.publishedAt || property.createdAt)}
                </p>
              </div>
            </div>
          </div>

          {property.description && (
            <section className="space-y-2.5">
              <h2 className="text-lg font-semibold text-[var(--text)]">
                Description
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                {property.description}
              </p>
            </section>
          )}

          {specEntries.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[var(--text)]">
                Property Specifications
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
                          ? "Yes"
                          : "No"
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
                  Features & Amenities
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
              <CardTitle>Inquire About This Property</CardTitle>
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
                <CardTitle>Direct Broker Contact</CardTitle>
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
                    <a
                      href={`tel:${phoneHref}`}
                      className="hover:underline"
                    >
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
            Related Properties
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
