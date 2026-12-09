import { Suspense } from "react";
import { SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  fetchPublicCategories,
  fetchPublicProperties,
} from "@/lib/server-api";
import { PropertyListClient } from "@/features/properties/property.list.client";
import { Breadcrumb, Skeleton } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Properties",
  description: `Browse verified properties for sale and rent across Ethiopia on ${SITE_NAME}.`,
  alternates: {
    canonical: `${SITE_URL}${PUBLIC_ROUTES.PROPERTIES}`,
  },
};

export default async function PropertiesPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const query = {
    page: resolvedParams?.page || 1,
    limit: 12,
    sort: resolvedParams?.sort === "oldest" ? "oldest" : "newest",
    category: resolvedParams?.category || undefined,
    region: resolvedParams?.region || undefined,
    city: resolvedParams?.city || undefined,
    subCity: resolvedParams?.subCity || undefined,
    minPrice: resolvedParams?.minPrice || undefined,
    maxPrice: resolvedParams?.maxPrice || undefined,
    isFeatured: resolvedParams?.isFeatured === "true" ? "true" : undefined,
  };

  const [initialData, categories] = await Promise.all([
    fetchPublicProperties(query),
    fetchPublicCategories(),
  ]);

  return (
    <div className="bg-[#F7F7F5]">
      <div className="border-b border-[#E6E8E7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="space-y-2.5">
            <Breadcrumb
              items={[
                { label: "Home", href: PUBLIC_ROUTES.HOME },
                { label: "Properties" },
              ]}
            />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              Verified Brokerage Portfolio
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#172B35]">
              Available Properties
            </h1>
            <p className="max-w-2xl text-sm text-[#737D82]">
              Filter verified residential and commercial listings by category, location, and budget.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-72 w-full rounded-xl" />
              <Skeleton className="h-72 w-full rounded-xl" />
              <Skeleton className="h-72 w-full rounded-xl" />
            </div>
          }
        >
          <PropertyListClient initialData={initialData} categories={categories} />
        </Suspense>
      </div>
    </div>
  );
}
