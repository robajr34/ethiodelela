"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { useLanguage } from "@/hooks/useLanguage";
import categoryApi from "@/services/category.api";
import { Button, Input, Select } from "@/components/ui";

export function PublicHeroSearch({
  categories: initialCategories = [],
  categoriesError: initialCategoriesError = false,
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const [categories, setCategories] = useState(
    Array.isArray(initialCategories) ? initialCategories : [],
  );
  const [loadingCategories, setLoadingCategories] = useState(
    Boolean(initialCategoriesError),
  );
  const [categoryLoadFailed, setCategoryLoadFailed] = useState(false);

  const fetchCategoriesFallback = useCallback(async () => {
    setLoadingCategories(true);
    setCategoryLoadFailed(false);
    try {
      const list = await categoryApi.getCategories();
      setCategories(Array.isArray(list) ? list : []);
    } catch {
      setCategoryLoadFailed(true);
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
          setCategoryLoadFailed(false);
        }
      })
      .catch(() => {
        if (active) {
          setCategoryLoadFailed(true);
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

  const categoryError = categoryLoadFailed
    ? t("public.heroSearch.unableToLoadCategories")
    : "";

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
          {t("public.heroSearch.locationLabel")}
        </label>
        <Input
          id="hero-city"
          aria-label={t("public.heroSearch.locationLabel")}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder={t("public.heroSearch.cityPlaceholder")}
          leftElement={<MapPin className="h-4 w-4 text-[#B48C58]" />}
        />
      </div>

      <div className="lg:col-span-3">
        <label
          htmlFor="hero-category"
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#737D82]"
        >
          {t("public.heroSearch.propertyTypeLabel")}
        </label>
        <Select
          id="hero-category"
          aria-label={t("public.heroSearch.propertyTypeLabel")}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder={t("public.heroSearch.allCategories")}
          options={categoryOptions}
          isLoading={loadingCategories}
          loadingMessage={t("public.heroSearch.loadingCategories")}
          emptyMessage={t("public.heroSearch.noCategoriesYet")}
          errorMessage={categoryError}
          retryLabel={t("common.retry")}
          error={Boolean(categoryError)}
          onRetry={fetchCategoriesFallback}
        />
      </div>

      <div className="lg:col-span-3">
        <label
          htmlFor="hero-max-price"
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#737D82]"
        >
          {t("public.heroSearch.maxBudgetLabel")}
        </label>
        <Input
          id="hero-max-price"
          aria-label={t("public.heroSearch.maxBudgetLabel")}
          type="number"
          min="1"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder={t("public.heroSearch.maxBudgetPlaceholder")}
        />
      </div>

      <div className="lg:col-span-2">
        <Button
          type="submit"
          variant="primary"
          className="h-10 w-full bg-[#172B35] text-white hover:bg-[#223D49]"
          leftIcon={<Search className="h-4 w-4 text-[#B48C58]" />}
        >
          {t("public.heroSearch.searchButton")}
        </Button>
      </div>
    </form>
  );
}
