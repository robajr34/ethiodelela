export const PUBLIC_ROUTES = Object.freeze({
  HOME: "/",
  PROPERTIES: "/properties",
  PROPERTY_DETAIL: (slugOrId) => `/properties/${slugOrId}`,
  CATEGORIES: "/categories",
  CATEGORY_DETAIL: (slug) => `/categories/${slug}`,
  ABOUT: "/about",
  CONTACT: "/contact",
});

export const AUTH_ROUTES = Object.freeze({
  LOGIN: "/login",
  SETUP_ADMIN: "/setup-admin",
});

export const DASHBOARD_ROUTES = Object.freeze({
  ROOT: "/dashboard",
  PROPERTIES: "/dashboard/properties",
  NEW_PROPERTY: "/dashboard/properties/new",
  EDIT_PROPERTY: (id) => `/dashboard/properties/${id}`,
  CATEGORIES: "/dashboard/categories",
  NEW_CATEGORY: "/dashboard/categories/new",
  INQUIRIES: "/dashboard/inquiries",
  NOTIFICATIONS: "/dashboard/notifications",
  SETTINGS: "/dashboard/settings",
});

export const API_ENDPOINTS = Object.freeze({
  AUTH: {
    SETUP_STATUS: "/auth/setup-status",
    INITIAL_SETUP: "/auth/initial-setup",
    LOGIN: "/auth/login",
    REFRESH: "/auth/refresh",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
    CHANGE_PASSWORD: "/auth/change-password",
  },
  PROPERTIES: {
    LIST: "/properties",
    FEATURED: "/properties/featured",
    DETAIL: (propertyId) => `/properties/${propertyId}`,
    ADMIN_ALL: "/properties/admin/all",
    ADMIN_DETAIL: (propertyId) => `/properties/admin/${propertyId}`,
    ADMIN_STATISTICS: "/properties/admin/statistics",
    CREATE: "/properties",
    UPDATE: (propertyId) => `/properties/${propertyId}`,
    UPDATE_STATUS: (propertyId) => `/properties/${propertyId}/status`,
    DELETE: (propertyId) => `/properties/${propertyId}`,
    IMAGES: (propertyId) => `/properties/${propertyId}/images`,
  },
  DASHBOARD: {
    OVERVIEW: "/dashboard",
    SALES_OVERVIEW: "/dashboard/sales-overview",
    MONTHLY_REVENUE: "/dashboard/monthly-revenue",
    YEARLY_REVENUE: "/dashboard/yearly-revenue",
  },
  CATEGORIES: {
    LIST: "/categories",
    CREATE: "/categories/new",
    UPDATE: (id) => `/categories/${id}`,
    DELETE: (id) => `/categories/${id}`,
  },
  INQUIRIES: {
    CREATE: "/inquiries",
    LIST: "/inquiries",
    DETAIL: (inquiryId) => `/inquiries/${inquiryId}`,
    UPDATE_STATUS: (inquiryId) => `/inquiries/${inquiryId}/status`,
    DELETE: (inquiryId) => `/inquiries/${inquiryId}`,
  },
  NOTIFICATIONS: {
    LIST: "/notifications",
    UNREAD_COUNT: "/notifications/unread-count",
    READ_ALL: "/notifications/read-all",
    MARK_READ: (notificationId) => `/notifications/${notificationId}/read`,
  },
});
