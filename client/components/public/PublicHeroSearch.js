"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import categoryApi from "@/services/category.api";
import { Button, Input, Select } from "@/components/ui";

export function PublicHeroSearch({
  categories: initialCategories = [],
  categoriesError: initialCategoriesError = false,
}) {
  const router = useRouter();
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const [categories, setCategories] = useState(
    Array.isArray(initialCategories) ? initialCategories : [],
  );
  const [loadingCategories, setLoadingCategories] = useState(
    Boolean(initialCategoriesError),
  );
  const [categoryError, setCategoryError] = useState("");

  const fetchCategoriesFallback = useCallback(async () => {
    setLoadingCategories(true);
    setCategoryError("");
    try {
      const list = await categoryApi.getCategories();
      setCategories(Array.isArray(list) ? list : []);
    } catch {
      setCategoryError("Unable to load categories.");
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCategoriesError) return undefined;
    let active = true;
    categoryApi
      .getCategories()
      .then((list) => {
        if (active) {
          setCategories(Array.isArray(list) ? list : []);
          setCategoryError("");
        }
      })
      .catch(() => {
        if (active) {
          setCategoryError("Unable to load categories.");
        }
      })
      .finally(() => {
        if (active) {
          setLoadingCategories(false);
        }
      });

    return () => {
      active = false;
    };
  }, [initialCategoriesError]);

  const activeCategories = useMemo(
    () =>
      (categories || []).filter(
        (cat) => cat && cat._id && cat.isActive !== false,
      ),
    [categories],
  );

  const categoryOptions = useMemo(
    () =>
      activeCategories.map((cat) => ({
        value: String(cat._id),
        label: cat.category,
      })),
    [activeCategories],
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set("city", city.trim());
    if (category) params.set("category", category);
    if (maxPrice && Number(maxPrice) > 0) params.set("maxPrice", maxPrice);

    const query = params.toString();
    router.push(
      query ? `${PUBLIC_ROUTES.PROPERTIES}?${query}` : PUBLIC_ROUTES.PROPERTIES,
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-xl border border-[#E6E8E7] bg-[#FFFFFF] p-4 shadow-[0_14px_34px_rgba(23,43,53,0.16)] sm:grid-cols-2 lg:grid-cols-12 lg:items-end lg:p-5"
    >
      <div className="lg:col-span-4">
        <label
          htmlFor="hero-city"
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#737D82]"
        >
          Location
        </label>
        <Input
          id="hero-city"
          aria-label="City"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City (e.g. Addis Ababa)"
          leftElement={<MapPin className="h-4 w-4 text-[#B48C58]" />}
        />
      </div>

      <div className="lg:col-span-3">
        <label
          htmlFor="hero-category"
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#737D82]"
        >
          Property Type
        </label>
        <Select
          id="hero-category"
          aria-label="Property Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="All categories"
          options={categoryOptions}
          isLoading={loadingCategories}
          loadingMessage="Loading categories..."
          emptyMessage="No property categories added yet"
          errorMessage={categoryError}
          error={Boolean(categoryError)}
          onRetry={fetchCategoriesFallback}
        />
      </div>

      <div className="lg:col-span-3">
        <label
          htmlFor="hero-max-price"
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#737D82]"
        >
          Max Budget (ETB)
        </label>
        <Input
          id="hero-max-price"
          aria-label="Maximum Price in ETB"
          type="number"
          min="1"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="e.g. 15,000,000"
        />
      </div>

      <div className="lg:col-span-2">
        <Button
          type="submit"
          variant="primary"
          className="h-10 w-full bg-[#172B35] text-white hover:bg-[#223D49]"
          leftIcon={<Search className="h-4 w-4 text-[#B48C58]" />}
        >
          Search
        </Button>
      </div>
    </form>
  );
}
