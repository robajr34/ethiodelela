import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  fetchPublicCategories,
  fetchPublicProperties,
} from "@/lib/server-api";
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
  const categories = await fetchPublicCategories();

  const activeCategories = (categories || []).filter(
    (item) => item.isActive !== false
  );

  const counts = await Promise.all(
    activeCategories.map(async (cat) => {
      const res = await fetchPublicProperties({ category: cat._id, limit: 1 });
      return [cat._id, res?.pagination?.total ?? 0];
    })
  );
  const countMap = new Map(counts);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <Breadcrumb
          items={[
            { label: "Home", href: PUBLIC_ROUTES.HOME },
            { label: "Categories" },
          ]}
        />
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--primary)]">
          Property Categories
        </h1>
        <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
          Select a category to browse currently available listings reviewed by our brokerage.
        </p>
      </div>

      {activeCategories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No categories available"
          description="Property categories will appear here once added by the broker."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {activeCategories.map((category) => {
            const total = countMap.get(category._id) ?? 0;
            const slug = category.slug || category._id;
            return (
              <Link
                key={category._id}
                href={PUBLIC_ROUTES.CATEGORY_DETAIL(slug)}
                className="group block focus:outline-none"
              >
                <Card className="h-full transition-colors group-hover:border-[var(--primary)]">
                  <CardContent className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg)] text-[var(--primary)]">
                          <Layers className="h-5 w-5" />
                        </span>
                        <span className="rounded-full bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                          {total} {total === 1 ? "listing" : "listings"}
                        </span>
                      </div>
                      <h2 className="mt-4 text-lg font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary)]">
                        {category.category}
                      </h2>
                      {category.description ? (
                        <p className="mt-2 line-clamp-2 text-sm text-[var(--text-secondary)]">
                          {category.description}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-[var(--text-secondary)]">
                          Explore available {category.category.toLowerCase()} listings.
                        </p>
                      )}
                    </div>

                    <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)]">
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
  );
}
