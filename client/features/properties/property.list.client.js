"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { PAGINATION_DEFAULTS } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { useDebounce } from "@/hooks/useDebounce";
import propertyApi from "@/services/property.api";
import { extractApiError } from "@/utils/format.utils";
import {
  Alert,
  Button,
  Checkbox,
  EmptyState,
  Input,
  Pagination,
  Select,
  Skeleton,
} from "@/components/ui";
import { PropertyCard } from "@/components/public/PropertyCard";

export function PropertyListClient({
  initialData,
  categories = [],
  lockedCategoryId = "",
  basePath = PUBLIC_ROUTES.PROPERTIES,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [category, setCategory] = useState(
    lockedCategoryId || searchParams.get("category") || ""
  );
  const [region, setRegion] = useState(searchParams.get("region") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [subCity, setSubCity] = useState(searchParams.get("subCity") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [featuredOnly, setFeaturedOnly] = useState(
    searchParams.get("isFeatured") === "true"
  );
  const [page, setPage] = useState(
    Math.max(1, Number(searchParams.get("page")) || 1)
  );

  const [properties, setProperties] = useState(initialData?.properties || []);
  const [pagination, setPagination] = useState(
    initialData?.pagination || {
      total: 0,
      page: 1,
      limit: PAGINATION_DEFAULTS.PUBLIC_LIMIT,
      totalPages: 0,
    }
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasInteracted, setHasInteracted] = useState(false);

  const debouncedRegion = useDebounce(region, 350);
  const debouncedCity = useDebounce(city, 350);
  const debouncedSubCity = useDebounce(subCity, 350);
  const debouncedMinPrice = useDebounce(minPrice, 350);
  const debouncedMaxPrice = useDebounce(maxPrice, 350);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page,
        limit: PAGINATION_DEFAULTS.PUBLIC_LIMIT,
        sort,
        category: lockedCategoryId || category || undefined,
        region: debouncedRegion.trim() || undefined,
        city: debouncedCity.trim() || undefined,
        subCity: debouncedSubCity.trim() || undefined,
        minPrice:
          debouncedMinPrice && Number(debouncedMinPrice) > 0
            ? Number(debouncedMinPrice)
            : undefined,
        maxPrice:
          debouncedMaxPrice && Number(debouncedMaxPrice) > 0
            ? Number(debouncedMaxPrice)
            : undefined,
        isFeatured: featuredOnly ? "true" : undefined,
      };

      const data = await propertyApi.getProperties(params);
      setProperties(data?.properties || []);
      setPagination(
        data?.pagination || {
          total: 0,
          page,
          limit: PAGINATION_DEFAULTS.PUBLIC_LIMIT,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(extractApiError(err, "Failed to load properties."));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sort,
    lockedCategoryId,
    category,
    debouncedRegion,
    debouncedCity,
    debouncedSubCity,
    debouncedMinPrice,
    debouncedMaxPrice,
    featuredOnly,
  ]);

  useEffect(() => {
    if (!hasInteracted) return undefined;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        loadProperties();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hasInteracted, loadProperties]);

  const syncUrl = useCallback(
    (nextState = {}) => {
      const nextParams = new URLSearchParams();
      const merged = {
        category: lockedCategoryId ? "" : category,
        region,
        city,
        subCity,
        minPrice,
        maxPrice,
        sort,
        isFeatured: featuredOnly ? "true" : "",
        page,
        ...nextState,
      };

      for (const [k, v] of Object.entries(merged)) {
        if (v !== undefined && v !== null && v !== "" && !(k === "page" && Number(v) === 1)) {
          nextParams.set(k, String(v));
        }
      }
      const query = nextParams.toString();
      router.replace(query ? `${basePath}?${query}` : basePath, {
        scroll: false,
      });
    },
    [
      lockedCategoryId,
      category,
      region,
      city,
      subCity,
      minPrice,
      maxPrice,
      sort,
      featuredOnly,
      page,
      router,
      basePath,
    ]
  );

  const handleClearFilters = () => {
    setHasInteracted(true);
    if (!lockedCategoryId) setCategory("");
    setRegion("");
    setCity("");
    setSubCity("");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
    setFeaturedOnly(false);
    setPage(1);
    router.replace(basePath, { scroll: false });
  };

  const hasActiveFilters = Boolean(
    (!lockedCategoryId && category) ||
      region ||
      city ||
      subCity ||
      minPrice ||
      maxPrice ||
      featuredOnly ||
      sort !== "newest"
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
            <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
            <span>Filter Properties</span>
          </div>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {!lockedCategoryId && (
            <Select
              aria-label="Category"
              value={category}
              onChange={(e) => {
                setHasInteracted(true);
                setCategory(e.target.value);
                setPage(1);
                syncUrl({ category: e.target.value, page: 1 });
              }}
              placeholder="All categories"
              emptyMessage="No categories available"
              options={categories
                .filter((c) => c && c._id && c.isActive !== false)
                .map((c) => ({
                  value: String(c._id),
                  label: c.category,
                }))}
            />
          )}

          <Input
            aria-label="Region"
            value={region}
            onChange={(e) => {
              setHasInteracted(true);
              setRegion(e.target.value);
              setPage(1);
            }}
            placeholder="Region (e.g. Addis Ababa)"
          />

          <Input
            aria-label="City"
            value={city}
            onChange={(e) => {
              setHasInteracted(true);
              setCity(e.target.value);
              setPage(1);
            }}
            placeholder="City"
          />

          <Input
            aria-label="Sub-city"
            value={subCity}
            onChange={(e) => {
              setHasInteracted(true);
              setSubCity(e.target.value);
              setPage(1);
            }}
            placeholder="Sub-city (e.g. Bole)"
          />

          <Input
            aria-label="Minimum Price (ETB)"
            type="number"
            min="1"
            value={minPrice}
            onChange={(e) => {
              setHasInteracted(true);
              setMinPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Min price (ETB)"
          />

          <Input
            aria-label="Maximum Price (ETB)"
            type="number"
            min="1"
            value={maxPrice}
            onChange={(e) => {
              setHasInteracted(true);
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max price (ETB)"
          />

          <Select
            aria-label="Sort order"
            value={sort}
            onChange={(e) => {
              setHasInteracted(true);
              setSort(e.target.value);
              setPage(1);
              syncUrl({ sort: e.target.value, page: 1 });
            }}
            options={[
              { value: "newest", label: "Newest listings" },
              { value: "oldest", label: "Oldest listings" },
            ]}
          />

          <div className="flex items-center px-1">
            <Checkbox
              id="filter-featured"
              checked={featuredOnly}
              onChange={(e) => {
                setHasInteracted(true);
                setFeaturedOnly(e.target.checked);
                setPage(1);
                syncUrl({
                  isFeatured: e.target.checked ? "true" : "",
                  page: 1,
                });
              }}
              label="Featured only"
            />
          </div>
        </div>
      </div>

      {error && (
        <Alert
          variant="danger"
          action={
            <Button size="sm" variant="outline" onClick={loadProperties}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
            >
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="space-y-3 p-5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : properties.length === 0 ? (
        <EmptyState
          title="No properties match your filters"
          description="Try adjusting your location, price range, or category filters to see available listings."
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={handleClearFilters}>
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <p className="text-sm text-[var(--text-secondary)]">
            Showing{" "}
            <strong className="font-medium text-[var(--text)]">
              {properties.length}
            </strong>{" "}
            of{" "}
            <strong className="font-medium text-[var(--text)]">
              {pagination.total}
            </strong>{" "}
            available properties
          </p>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property, index) => (
              <PropertyCard
                key={property._id}
                property={property}
                priority={index < 3}
              />
            ))}
          </div>

          <Pagination
            page={pagination.page || page}
            totalPages={pagination.totalPages || 1}
            onPageChange={(nextPage) => {
              setHasInteracted(true);
              setPage(nextPage);
              syncUrl({ page: nextPage });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      )}
    </div>
  );
}
