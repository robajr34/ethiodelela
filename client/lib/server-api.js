import { cache } from "react";
import { API_BASE_URL } from "@/constants/app.constants";
import { API_ENDPOINTS } from "@/constants/routes.constants";

const REQUEST_TIMEOUT_MS = 10000;

async function safeFetchResult(path, queryParams = {}) {
  if (!API_BASE_URL) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: "API base URL is not configured.",
    };
  }

  let url;
  try {
    url = new URL(`${API_BASE_URL}${path}`);
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: "Invalid API URL configuration.",
    };
  }

  try {
    const response = await fetch(url.toString(), {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        data: null,
        error: payload?.message || `Request failed with status ${response.status}`,
      };
    }

    return {
      ok: true,
      status: response.status,
      data: payload?.data ?? null,
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err?.message || "Unable to reach the server.",
    };
  }
}

async function safeFetchJson(path, queryParams = {}) {
  const result = await safeFetchResult(path, queryParams);
  return result.ok ? result.data : null;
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

export const fetchPublicPropertyByIdResult = cache(async (propertyId) => {
  if (!propertyId) {
    return { status: "not_found", data: null, error: "Missing property ID." };
  }

  const result = await safeFetchResult(
    API_ENDPOINTS.PROPERTIES.DETAIL(propertyId)
  );

  if (result.ok && result.data) {
    return { status: "ok", data: result.data, error: null };
  }

  if (result.status === 404 || result.status === 400) {
    return {
      status: "not_found",
      data: null,
      error: result.error || "Property not found.",
    };
  }

  return {
    status: "error",
    data: null,
    error: result.error || "Failed to load property details.",
  };
});

export async function fetchPublicPropertyById(propertyId) {
  const result = await fetchPublicPropertyByIdResult(propertyId);
  return result.status === "ok" ? result.data : null;
}

export const fetchPublicCategoriesResult = cache(async (params = {}) => {
  const result = await safeFetchResult(API_ENDPOINTS.CATEGORIES.LIST, params);
  if (!result.ok) {
    return {
      categories: [],
      error: result.error || "Failed to load categories.",
    };
  }

  return {
    categories: Array.isArray(result.data) ? result.data : [],
    error: null,
  };
});

export async function fetchPublicCategories(params = {}) {
  const result = await fetchPublicCategoriesResult(params);
  return result.categories;
}
