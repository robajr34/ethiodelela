import { SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  fetchPublicCategories,
  fetchPublicProperties,
} from "@/lib/server-api";
import { buildPropertySlug } from "@/utils/format.utils";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const now = new Date();

  const staticRoutes = [
    PUBLIC_ROUTES.HOME,
    PUBLIC_ROUTES.PROPERTIES,
    PUBLIC_ROUTES.CATEGORIES,
    PUBLIC_ROUTES.ABOUT,
    PUBLIC_ROUTES.CONTACT,
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === PUBLIC_ROUTES.HOME ? "daily" : "weekly",
    priority: route === PUBLIC_ROUTES.HOME ? 1.0 : 0.8,
  }));

  const [categories, propertyData] = await Promise.all([
    fetchPublicCategories(),
    fetchPublicProperties({ page: 1, limit: 100, sort: "newest" }),
  ]);

  const categoryRoutes = (categories || [])
    .filter((cat) => cat.isActive !== false)
    .map((cat) => ({
      url: `${SITE_URL}${PUBLIC_ROUTES.CATEGORY_DETAIL(cat.slug || cat._id)}`,
      lastModified: cat.updatedAt ? new Date(cat.updatedAt) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const propertyRoutes = (propertyData?.properties || []).map((property) => ({
    url: `${SITE_URL}${PUBLIC_ROUTES.PROPERTY_DETAIL(buildPropertySlug(property))}`,
    lastModified: property.updatedAt ? new Date(property.updatedAt) : now,
    changeFrequency: "daily",
    priority: 0.9,
  }));

  return [...staticRoutes, ...categoryRoutes, ...propertyRoutes];
}
