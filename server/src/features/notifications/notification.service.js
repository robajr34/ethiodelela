import AppError from "../../utils/appError.js";
import notificationRepository from "./notification.repository.js";

const notificationService = {
  /**
   * Creates a single `new_inquiry` notification for an inquiry, avoiding duplicates.
   */
  async createNewInquiryNotification(inquiryId) {
    const existing = await notificationRepository.findByInquiryAndType(
      inquiryId,
      "new_inquiry",
    );
    if (existing) {
      return existing;
    }

    try {
      return await notificationRepository.create({
        type: "new_inquiry",
        inquiry: inquiryId,
      });
    } catch (error) {
      if (error?.code === 11000) {
        return await notificationRepository.findByInquiryAndType(
          inquiryId,
          "new_inquiry",
        );
      }
      throw error;
    }
  },

  async getNotifications(query = {}) {
    const { page = 1, limit = 10, isRead } = query;
    const filter = {};
    if (isRead !== undefined) {
      filter.isRead = isRead === "true";
    }

    return await notificationRepository.findMany(filter, {
      page: Number(page) || 1,
      limit: Number(limit) || 10,
      sort: { createdAt: -1 },
    });
  },

  async getUnreadCount() {
    const unreadCount = await notificationRepository.countUnread();
    return { unreadCount };
  },

  async markNotificationAsRead(notificationId) {
    const existing = await notificationRepository.findById(notificationId);
    if (!existing) {
      throw new AppError("Notification not found.", 404, {
        code: "NOTIFICATION_NOT_FOUND",
      });
    }

    if (existing.isRead) {
      return existing;
    }

    const updated = await notificationRepository.markAsRead(notificationId);
    return updated ?? (await notificationRepository.findById(notificationId));
  },

  async markAllNotificationsAsRead() {
    const result = await notificationRepository.markAllAsRead();
    return {
      modifiedCount: result.modifiedCount ?? 0,
    };
  },

  async deleteNotificationsForInquiry(inquiryId) {
    return await notificationRepository.deleteByInquiryId(inquiryId);
  },
};

export default notificationService;
