import api from "@/lib/api";
import { API_ENDPOINTS } from "@/constants/routes.constants";

const notificationApi = {
  async getNotifications(params = {}) {
    const cleaned = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        cleaned[key] = value;
      }
    }
    const response = await api.get(API_ENDPOINTS.NOTIFICATIONS.LIST, {
      params: cleaned,
    });
    return response.data?.data;
  },

  async getUnreadCount() {
    const response = await api.get(API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT);
    return response.data?.data?.unreadCount ?? 0;
  },

  async markAsRead(notificationId) {
    const response = await api.patch(
      API_ENDPOINTS.NOTIFICATIONS.MARK_READ(notificationId)
    );
    return response.data?.data;
  },

  async markAllAsRead() {
    const response = await api.patch(API_ENDPOINTS.NOTIFICATIONS.READ_ALL);
    return response.data?.data;
  },
};

export default notificationApi;
