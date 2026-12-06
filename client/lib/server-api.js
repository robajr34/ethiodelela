import { API_BASE_URL } from "@/constants/app.constants";
import { API_ENDPOINTS } from "@/constants/routes.constants";

async function safeFetchJson(path, queryParams = {}) {
  const url = new URL(`${API_BASE_URL}${path}`);
  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  try {
    const response = await fetch(url.toString(), {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json();
    return payload?.data ?? null;
  } catch {
    return null;
  }
}

export async function fetchPublicProperties(params = {}) {
  const data = await safeFetchJson(API_ENDPOINTS.PROPERTIES.LIST, params);
  return (
    data || {
      properties: [],
      pagination: {
        total: 0,
        page: 1,
        limit: Number(params.limit) || 12,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }
  );
}

export async function fetchFeaturedProperties(limit = 6) {
  const data = await safeFetchJson(API_ENDPOINTS.PROPERTIES.FEATURED, {
    limit,
  });
  return Array.isArray(data) ? data : [];
}

export async function fetchPublicPropertyById(propertyId) {
  if (!propertyId) return null;
  return await safeFetchJson(API_ENDPOINTS.PROPERTIES.DETAIL(propertyId));
}

export async function fetchPublicCategories() {
  const data = await safeFetchJson(API_ENDPOINTS.CATEGORIES.LIST);
  return Array.isArray(data) ? data : [];
}
