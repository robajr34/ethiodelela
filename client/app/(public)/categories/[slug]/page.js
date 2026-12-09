import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  fetchPublicCategories,
  fetchPublicProperties,
} from "@/lib/server-api";
import { PropertyListClient } from "@/features/properties/property.list.client";
import { Breadcrumb, Skeleton } from "@/components/ui";

export const dynamic = "force-dynamic";

async function resolveCategory(slug) {
  const categories = await fetchPublicCategories();
  const match = (categories || []).find(
    (item) => item.slug === slug || item._id === slug
  );
  return { category: match || null, categories: categories || [] };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { category } = await resolveCategory(slug);

  if (!category) {
    return {
      title: "Category Not Found",
    };
  }

  return {
    title: category.category,
    description:
      category.description ||
      `Browse verified ${category.category} properties across Ethiopia on ${SITE_NAME}.`,
    alternates: {
      canonical: `${SITE_URL}${PUBLIC_ROUTES.CATEGORY_DETAIL(category.slug || slug)}`,
    },
  };
}

export default async function CategoryDetailPage({ params, searchParams }) {
  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const { category, categories } = await resolveCategory(slug);

  if (!category) {
    notFound();
  }

  const query = {
    page: resolvedSearch?.page || 1,
    limit: 12,
    sort: resolvedSearch?.sort === "oldest" ? "oldest" : "newest",
    category: category._id,
    region: resolvedSearch?.region || undefined,
    city: resolvedSearch?.city || undefined,
    subCity: resolvedSearch?.subCity || undefined,
    minPrice: resolvedSearch?.minPrice || undefined,
    maxPrice: resolvedSearch?.maxPrice || undefined,
    isFeatured: resolvedSearch?.isFeatured === "true" ? "true" : undefined,
  };

  const initialData = await fetchPublicProperties(query);

  return (
    <div className="bg-[#F7F7F5]">
      <div className="border-b border-[#E6E8E7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="space-y-2.5">
            <Breadcrumb
              items={[
                { label: "Home", href: PUBLIC_ROUTES.HOME },
                { label: "Categories", href: PUBLIC_ROUTES.CATEGORIES },
                { label: category.category },
              ]}
            />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              Category Portfolio
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#172B35]">
              {category.category}
            </h1>
            {category.description ? (
              <p className="max-w-2xl text-sm text-[#737D82]">
                {category.description}
              </p>
            ) : (
              <p className="max-w-2xl text-sm text-[#737D82]">
                Available {category.category.toLowerCase()} properties across Ethiopia.
              </p>
            )}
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
          <PropertyListClient
            initialData={initialData}
            categories={categories}
            lockedCategoryId={category._id}
            basePath={PUBLIC_ROUTES.CATEGORY_DETAIL(category.slug || slug)}
          />
        </Suspense>
      </div>
    </div>
  );
}
