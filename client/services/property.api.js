import api from "@/lib/api";
import { API_ENDPOINTS } from "@/constants/routes.constants";

const cleanParams = (params = {}) => {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

const propertyApi = {
  async getProperties(params = {}) {
    const response = await api.get(API_ENDPOINTS.PROPERTIES.LIST, {
      params: cleanParams(params),
    });
    return response.data?.data;
  },

  async getFeaturedProperties(limit = 6) {
    const response = await api.get(API_ENDPOINTS.PROPERTIES.FEATURED, {
      params: { limit },
    });
    return response.data?.data || [];
  },

  async getPropertyById(propertyId) {
    const response = await api.get(API_ENDPOINTS.PROPERTIES.DETAIL(propertyId));
    return response.data?.data;
  },

  async getAdminProperties(params = {}) {
    const response = await api.get(API_ENDPOINTS.PROPERTIES.ADMIN_ALL, {
      params: cleanParams(params),
    });
    return response.data?.data;
  },

  async getAdminPropertyById(propertyId) {
    const response = await api.get(
      API_ENDPOINTS.PROPERTIES.ADMIN_DETAIL(propertyId)
    );
    return response.data?.data;
  },

  async getDashboardStatistics() {
    const response = await api.get(API_ENDPOINTS.PROPERTIES.ADMIN_STATISTICS);
    return response.data?.data;
  },

  async createProperty(payload) {
    const response = await api.post(API_ENDPOINTS.PROPERTIES.CREATE, payload);
    return response.data?.data;
  },

  async updateProperty(propertyId, payload) {
    const response = await api.patch(
      API_ENDPOINTS.PROPERTIES.UPDATE(propertyId),
      payload
    );
    return response.data?.data;
  },

  async updatePropertyStatus(propertyId, status) {
    const response = await api.patch(
      API_ENDPOINTS.PROPERTIES.UPDATE_STATUS(propertyId),
      { status }
    );
    return response.data?.data;
  },

  async deleteProperty(propertyId) {
    const response = await api.delete(
      API_ENDPOINTS.PROPERTIES.DELETE(propertyId)
    );
    return response.data;
  },

  async uploadPropertyImages(propertyId, files) {
    const formData = new FormData();
    for (const file of files) {
      formData.append("images", file);
    }

    const response = await api.post(
      API_ENDPOINTS.PROPERTIES.IMAGES(propertyId),
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return response.data?.data;
  },

  async replacePropertyImage(propertyId, publicId, file) {
    const formData = new FormData();
    formData.append("publicId", publicId);
    formData.append("image", file);

    const response = await api.patch(
      API_ENDPOINTS.PROPERTIES.IMAGES(propertyId),
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return response.data?.data;
  },

  async removePropertyImage(propertyId, publicId) {
    const response = await api.delete(
      API_ENDPOINTS.PROPERTIES.IMAGES(propertyId),
      {
        data: { publicId },
      }
    );
    return response.data?.data;
  },
};

export default propertyApi;
