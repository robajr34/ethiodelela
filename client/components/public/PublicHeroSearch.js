"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { Button, Input, Select } from "@/components/ui";

export function PublicHeroSearch({ categories = [] }) {
  const router = useRouter();
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const categoryOptions = categories.map((cat) => ({
    value: cat._id,
    label: cat.category,
  }));

  const handleSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set("city", city.trim());
    if (category) params.set("category", category);
    if (maxPrice && Number(maxPrice) > 0) params.set("maxPrice", maxPrice);

    const query = params.toString();
    router.push(
      query ? `${PUBLIC_ROUTES.PROPERTIES}?${query}` : PUBLIC_ROUTES.PROPERTIES
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
    >
      <Input
        aria-label="City"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        placeholder="City (e.g. Addis Ababa)"
      />

      <Select
        aria-label="Property Category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        placeholder="All categories"
        options={categoryOptions}
      />

      <Input
        aria-label="Maximum Price in ETB"
        type="number"
        min="1"
        value={maxPrice}
        onChange={(e) => setMaxPrice(e.target.value)}
        placeholder="Max price (ETB)"
      />

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        leftIcon={<Search className="h-4 w-4" />}
      >
        Search Properties
      </Button>
    </form>
  );
}
