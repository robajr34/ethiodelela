import api from "@/lib/api";
import { API_ENDPOINTS } from "@/constants/routes.constants";

const categoryApi = {
  async getCategories() {
    const response = await api.get(API_ENDPOINTS.CATEGORIES.LIST);
    return response.data?.data || [];
  },

  async createCategory(payload) {
    const response = await api.post(API_ENDPOINTS.CATEGORIES.CREATE, payload);
    return response.data?.data;
  },

  async updateCategory(id, payload) {
    const response = await api.patch(
      API_ENDPOINTS.CATEGORIES.UPDATE(id),
      payload
    );
    return response.data?.data;
  },

  async deleteCategory(id) {
    const response = await api.delete(API_ENDPOINTS.CATEGORIES.DELETE(id));
    return response.data;
  },
};

export default categoryApi;
