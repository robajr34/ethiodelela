import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const notificationIdParamValidator = z.object({
  notificationId: z
    .string("Notification ID is required.")
    .regex(objectIdRegex, "Invalid notification ID."),
});

export const getNotificationsQueryValidator = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    isRead: z.enum(["true", "false"]).optional(),
  })
  .strict();
