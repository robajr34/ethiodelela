import { notFound } from "next/navigation";
import { SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  fetchPublicProperties,
  fetchPublicPropertyByIdResult,
} from "@/lib/server-api";
import {
  buildPropertySlug,
  extractPropertyIdFromSlug,
  formatLocation,
  formatPriceETB,
} from "@/utils/format.utils";
import { PropertyDetailErrorState } from "@/components/public/PropertyDetailErrorState";
import { PropertyDetailView } from "@/components/public/PropertyDetailView";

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
    buildPropertySlug(property),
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
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <PropertyDetailView
        property={property}
        relatedProperties={relatedProperties}
      />
    </>
  );
}
