import propertyApi from "./property.api";
import inquiryApi from "./inquiry.api";
import notificationApi from "./notification.api";

const dashboardApi = {
  async getOverview() {
    const [propertyStats, newInquiriesData, allInquiriesData, unreadCount] =
      await Promise.all([
        propertyApi.getDashboardStatistics(),
        inquiryApi.getInquiries({ status: "new", page: 1, limit: 5 }),
        inquiryApi.getInquiries({ page: 1, limit: 1 }),
        notificationApi.getUnreadCount(),
      ]);

    return {
      propertyStats,
      newInquiriesCount: newInquiriesData?.pagination?.total ?? 0,
      totalInquiriesCount: allInquiriesData?.pagination?.total ?? 0,
      recentNewInquiries: newInquiriesData?.inquiries ?? [],
      unreadNotificationsCount: unreadCount,
    };
  },
};

export default dashboardApi;
