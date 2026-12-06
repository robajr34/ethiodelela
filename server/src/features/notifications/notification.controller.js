import sendResponse from "../../utils/apiResponse.js";
import notificationService from "./notification.service.js";

const notificationController = {
  async getNotifications(req, res, next) {
    try {
      const query = req.validated?.query ?? req.query;
      const result = await notificationService.getNotifications(query);
      return sendResponse(res, 200, "Notifications retrieved successfully.", result);
    } catch (err) {
      return next(err);
    }
  },

  async getUnreadCount(_req, res, next) {
    try {
      const result = await notificationService.getUnreadCount();
      return sendResponse(res, 200, "Unread notification count retrieved.", result);
    } catch (err) {
      return next(err);
    }
  },

  async markAsRead(req, res, next) {
    try {
      const { notificationId } = req.params;
      const notification = await notificationService.markNotificationAsRead(
        notificationId,
      );
      return sendResponse(res, 200, "Notification marked as read.", notification);
    } catch (err) {
      return next(err);
    }
  },

  async markAllAsRead(_req, res, next) {
    try {
      const result = await notificationService.markAllNotificationsAsRead();
      return sendResponse(res, 200, "All notifications marked as read.", result);
    } catch (err) {
      return next(err);
    }
  },
};

export default notificationController;
