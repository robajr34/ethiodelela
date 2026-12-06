import api from "@/lib/api";
import { API_ENDPOINTS } from "@/constants/routes.constants";

const inquiryApi = {
  async createInquiry(payload) {
    const response = await api.post(API_ENDPOINTS.INQUIRIES.CREATE, payload);
    return response.data?.data;
  },

  async getInquiries(params = {}) {
    const cleaned = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        cleaned[key] = value;
      }
    }
    const response = await api.get(API_ENDPOINTS.INQUIRIES.LIST, {
      params: cleaned,
    });
    return response.data?.data;
  },

  async getInquiryById(inquiryId) {
    const response = await api.get(API_ENDPOINTS.INQUIRIES.DETAIL(inquiryId));
    return response.data?.data;
  },

  async updateInquiryStatus(inquiryId, status) {
    const response = await api.patch(
      API_ENDPOINTS.INQUIRIES.UPDATE_STATUS(inquiryId),
      { status }
    );
    return response.data?.data;
  },

  async deleteInquiry(inquiryId) {
    const response = await api.delete(
      API_ENDPOINTS.INQUIRIES.DELETE(inquiryId)
    );
    return response.data;
  },
};

export default inquiryApi;
