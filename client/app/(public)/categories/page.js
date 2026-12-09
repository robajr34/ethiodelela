import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { fetchPublicCategories } from "@/lib/server-api";
import { Breadcrumb, Card, CardContent, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Property Categories",
  description: `Explore residential, commercial, and land property categories across Ethiopia on ${SITE_NAME}.`,
  alternates: {
    canonical: `${SITE_URL}${PUBLIC_ROUTES.CATEGORIES}`,
  },
};

export default async function CategoriesPage() {
  const categories = await fetchPublicCategories({ includeCounts: "true" });

  const activeCategories = (categories || []).filter(
    (item) => item.isActive !== false
  );

  return (
    <div className="bg-[#F7F7F5]">
      <div className="border-b border-[#E6E8E7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="space-y-2.5">
            <Breadcrumb
              items={[
                { label: "Home", href: PUBLIC_ROUTES.HOME },
                { label: "Categories" },
              ]}
            />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              Explore By Sector
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#172B35]">
              Property Categories
            </h1>
            <p className="max-w-2xl text-sm text-[#737D82]">
              Select a category to browse currently available listings reviewed by our brokerage.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {activeCategories.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No categories available"
            description="Property categories will appear here once added by the broker."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {activeCategories.map((category) => {
              const total = category.availableCount ?? 0;
              const slug = category.slug || category._id;
              return (
                <Link
                  key={category._id}
                  href={PUBLIC_ROUTES.CATEGORY_DETAIL(slug)}
                  className="group block focus:outline-none"
                >
                  <Card className="h-full border-[#E6E8E7] transition-all group-hover:-translate-y-0.5 group-hover:border-[#B48C58] group-hover:shadow-md">
                    <CardContent className="flex h-full flex-col justify-between p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
                            <Layers className="h-5 w-5" />
                          </span>
                          <span className="rounded-full border border-[#E6E8E7] bg-[#F7F7F5] px-3 py-1 text-xs font-medium text-[#737D82] tabular-nums">
                            {total} {total === 1 ? "listing" : "listings"}
                          </span>
                        </div>
                        <h2 className="mt-4 text-lg font-semibold text-[#202A30] group-hover:text-[#172B35]">
                          {category.category}
                        </h2>
                        {category.description ? (
                          <p className="mt-2 line-clamp-2 text-sm text-[#737D82]">
                            {category.description}
                          </p>
                        ) : (
                          <p className="mt-2 text-sm text-[#737D82]">
                            Explore available {category.category.toLowerCase()} listings.
                          </p>
                        )}
                      </div>

                      <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#172B35] group-hover:text-[#B48C58]">
                        Browse listings
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
