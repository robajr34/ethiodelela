import api, { performSingleFlightRefresh } from "@/lib/api";
import { API_ENDPOINTS } from "@/constants/routes.constants";

const authApi = {
  async getSetupStatus() {
    const response = await api.get(API_ENDPOINTS.AUTH.SETUP_STATUS);
    return response.data?.data;
  },

  async initialSetup(payload, setupSecret) {
    const response = await api.post(
      API_ENDPOINTS.AUTH.INITIAL_SETUP,
      payload,
      {
        headers: setupSecret ? { "x-setup-secret": setupSecret } : undefined,
      }
    );
    return response.data?.data;
  },

  async login(credentials) {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN, credentials);
    return response.data?.data;
  },

  async refresh() {
    return performSingleFlightRefresh();
  },

  async logout() {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGOUT);
    return response.data;
  },

  async getMe() {
    const response = await api.get(API_ENDPOINTS.AUTH.ME);
    return response.data?.data;
  },

  async changePassword(payload) {
    const response = await api.patch(
      API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
      payload
    );
    return response.data;
  },
};

export default authApi;
