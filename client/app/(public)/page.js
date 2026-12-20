import { SITE_NAME, SITE_URL } from "@/constants/app.constants";
import {
  fetchFeaturedProperties,
  fetchPublicCategoriesResult,
  fetchPublicProperties,
} from "@/lib/server-api";
import { HomeView } from "@/components/public/HomeView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `${SITE_NAME} — Ethiopian Property Brokerage`,
  description:
    "Discover verified homes, apartments, villas, and commercial properties across Ethiopia with direct single-broker guidance.",
  alternates: {
    canonical: SITE_URL,
  },
};

export default async function HomePage() {
  const [featured, categoriesResult, latestData] = await Promise.all([
    fetchFeaturedProperties(6),
    fetchPublicCategoriesResult(),
    fetchPublicProperties({ limit: 6, sort: "newest" }),
  ]);

  const categories = (categoriesResult.categories || []).filter(
    (cat) => cat.isActive !== false,
  );
  const categoriesError = Boolean(categoriesResult.error);
  const showcaseProperties =
    featured.length > 0 ? featured : latestData.properties || [];

  return (
    <HomeView
      showcaseProperties={showcaseProperties}
      categories={categories}
      categoriesError={categoriesError}
    />
  );
}
