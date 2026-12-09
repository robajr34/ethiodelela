import axios from "axios";
import { API_BASE_URL } from "@/constants/app.constants";
import { API_ENDPOINTS } from "@/constants/routes.constants";

let inMemoryAccessToken = null;
let sessionExpiredHandler = null;
let activeRefreshPromise = null;
let lastSuccessfulRefreshAt = 0;

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = typeof handler === "function" ? handler : null;
}

export function getLastSuccessfulRefreshAt() {
  return lastSuccessfulRefreshAt;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

const PUBLIC_AUTH_PATHS = new Set([
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.REFRESH,
  API_ENDPOINTS.AUTH.SETUP_STATUS,
  API_ENDPOINTS.AUTH.INITIAL_SETUP,
  API_ENDPOINTS.AUTH.LOGOUT,
]);

api.interceptors.request.use(
  (config) => {
    if (inMemoryAccessToken && !config.headers?.Authorization) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * Refresh access token.
 * Multiple simultaneous calls share one refresh request.
 */
export async function performSingleFlightRefresh() {
  if (!activeRefreshPromise) {
    activeRefreshPromise = api
      .post(API_ENDPOINTS.AUTH.REFRESH)
      .then((response) => {
        const nextToken = response.data?.data?.accessToken || null;

        if (!nextToken) {
          throw new Error("Access token missing from refresh response.");
        }

        setAccessToken(nextToken);
        lastSuccessfulRefreshAt = Date.now();

        return nextToken;
      })
      .catch((error) => {
        setAccessToken(null);
        lastSuccessfulRefreshAt = 0;
        throw error;
      })
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;
    const requestUrl = originalRequest?.url || "";

    const isAuthBypassUrl = Array.from(PUBLIC_AUTH_PATHS).some((path) =>
      requestUrl.includes(path),
    );

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthBypassUrl
    ) {
      originalRequest._retry = true;

      try {
        const nextToken = await performSingleFlightRefresh();

        originalRequest.headers = originalRequest.headers || {};

        originalRequest.headers.Authorization = `Bearer ${nextToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        setAccessToken(null);

        if (sessionExpiredHandler) {
          sessionExpiredHandler();
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
