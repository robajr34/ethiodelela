import api from "@/lib/api";
import { API_ENDPOINTS } from "@/constants/routes.constants";
import inquiryApi from "./inquiry.api";
import notificationApi from "./notification.api";

const cleanParams = (params = {}) => {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

const dashboardApi = {
  async getFinancialDashboard(params = {}) {
    const response = await api.get(API_ENDPOINTS.DASHBOARD.OVERVIEW, {
      params: cleanParams(params),
    });
    return response.data?.data;
  },

  async getOverview(params = {}) {
    const [financialData, newInquiriesData, allInquiriesData, unreadCount] =
      await Promise.all([
        this.getFinancialDashboard(params),
        inquiryApi.getInquiries({ status: "new", page: 1, limit: 5 }),
        inquiryApi.getInquiries({ page: 1, limit: 1 }),
        notificationApi.getUnreadCount(),
      ]);

    return {
      filter: financialData?.filter || {
        period: params.period || "all_time",
        startDate: null,
        endDate: null,
      },
      overview: financialData?.overview || {},
      monthlySales: financialData?.monthlySales || [],
      yearlySales: financialData?.yearlySales || [],
      newInquiriesCount: newInquiriesData?.pagination?.total ?? 0,
      totalInquiriesCount: allInquiriesData?.pagination?.total ?? 0,
      recentNewInquiries: newInquiriesData?.inquiries ?? [],
      unreadNotificationsCount: unreadCount,
    };
  },
};

export default dashboardApi;
