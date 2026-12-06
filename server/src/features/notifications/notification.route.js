import { Router } from "express";
import notificationController from "./notification.controller.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import {
  getNotificationsQueryValidator,
  notificationIdParamValidator,
} from "./notification.validation.js";

const router = Router();

router.use(authenticate, authorize("admin"));

router.get(
  "/",
  validate({ query: getNotificationsQueryValidator }),
  notificationController.getNotifications,
);

router.get("/unread-count", notificationController.getUnreadCount);

router.patch("/read-all", notificationController.markAllAsRead);

router.patch(
  "/:notificationId/read",
  validate({ params: notificationIdParamValidator }),
  notificationController.markAsRead,
);

export default router;
