import AppError from "../../utils/appError.js";
import logger from "../../utils/logger.js";
import propertyRepository from "../properties/property.repository.js";
import propertyService from "../properties/property.service.js";
import notificationService from "../notifications/notification.service.js";
import inquiryRepository from "./inquiry.repository.js";

const ALLOWED_STATUS_TRANSITIONS = {
  new: ["contacted", "closed", "spam"],
  contacted: ["closed", "spam"],
  spam: ["new", "closed"],
  closed: [],
};

const inquiryService = {
  /**
   * Creates a public property inquiry, generates a broker notification,
   * and atomically increments the property's inquiry statistic with rollback
   * compensation for standalone MongoDB deployments without transactions.
   */
  async createInquiry(data) {
    const property = await propertyRepository.findById(data.property);

    if (!property) {
      throw new AppError("Property not found.", 404, {
        code: "PROPERTY_NOT_FOUND",
      });
    }

    if (property.status !== "available") {
      throw new AppError(
        "This property is not available to receive inquiries.",
        400,
        { code: "PROPERTY_NOT_ELIGIBLE" },
      );
    }

    const inquiry = await inquiryRepository.create({
      property: property._id,
      fullName: data.fullName,
      phone: data.phone,
      email: data.email ?? null,
      message: data.message,
      status: "new",
      contactedAt: null,
      closedAt: null,
    });

    try {
      await notificationService.createNewInquiryNotification(inquiry._id);
    } catch (notificationErr) {
      await inquiryRepository.deleteById(inquiry._id).catch((rollbackErr) => {
        logger.error(
          { inquiryId: inquiry._id, err: rollbackErr?.message },
          "Failed to compensate inquiry after notification error",
        );
      });
      throw notificationErr;
    }

    try {
      await propertyService.incrementPropertyStatistic(property._id, "inquiries");
    } catch (counterErr) {
      await Promise.allSettled([
        notificationService.deleteNotificationsForInquiry(inquiry._id),
        inquiryRepository.deleteById(inquiry._id),
      ]);
      throw counterErr;
    }

    return await inquiryRepository.findById(inquiry._id);
  },

  async getInquiries(query = {}) {
    const { page = 1, limit = 10, status, property } = query;
    const filter = {};

    if (status) filter.status = status;
    if (property) filter.property = property;

    return await inquiryRepository.findMany(filter, {
      page: Number(page) || 1,
      limit: Number(limit) || 10,
      sort: { createdAt: -1 },
    });
  },

  async getInquiryById(inquiryId) {
    const inquiry = await inquiryRepository.findById(inquiryId);

    if (!inquiry) {
      throw new AppError("Inquiry not found.", 404, {
        code: "INQUIRY_NOT_FOUND",
      });
    }

    return inquiry;
  },

  async updateInquiryStatus(inquiryId, newStatus) {
    const existing = await inquiryRepository.findById(inquiryId);

    if (!existing) {
      throw new AppError("Inquiry not found.", 404, {
        code: "INQUIRY_NOT_FOUND",
      });
    }

    const allowed = ALLOWED_STATUS_TRANSITIONS[existing.status] ?? [];
    if (!allowed.includes(newStatus)) {
      throw new AppError(
        `Cannot transition inquiry status from ${existing.status} to ${newStatus}.`,
        400,
        { code: "INVALID_STATUS_TRANSITION" },
      );
    }

    const updateData = { status: newStatus };
    if (newStatus === "contacted" && !existing.contactedAt) {
      updateData.contactedAt = new Date();
    }
    if (newStatus === "closed") {
      updateData.closedAt = new Date();
    }

    return await inquiryRepository.updateById(inquiryId, updateData);
  },

  async deleteInquiry(inquiryId) {
    const existing = await inquiryRepository.findById(inquiryId);

    if (!existing) {
      throw new AppError("Inquiry not found.", 404, {
        code: "INQUIRY_NOT_FOUND",
      });
    }

    await notificationService.deleteNotificationsForInquiry(inquiryId);
    await inquiryRepository.deleteById(inquiryId);
  },
};

export default inquiryService;
