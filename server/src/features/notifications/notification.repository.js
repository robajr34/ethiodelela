import Notification from "./notification.model.js";

const POPULATE_INQUIRY_OPTIONS = {
  path: "inquiry",
  select: "property fullName phone email message status contactedAt closedAt createdAt",
  populate: {
    path: "property",
    select: "name price location status images",
  },
};

const notificationRepository = {
  async create(data) {
    return await Notification.create(data);
  },

  async findById(id) {
    return await Notification.findById(id)
      .populate(POPULATE_INQUIRY_OPTIONS)
      .lean();
  },

  async findByInquiryAndType(inquiryId, type = "new_inquiry") {
    return await Notification.findOne({ inquiry: inquiryId, type }).lean();
  },

  async findMany(filter = {}, options = {}) {
    const { page = 1, limit = 10, sort = { createdAt: -1 } } = options;
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .populate(POPULATE_INQUIRY_OPTIONS)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
    ]);

    return {
      notifications,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    };
  },

  async countUnread() {
    return await Notification.countDocuments({ isRead: false });
  },

  async markAsRead(id, readAt = new Date()) {
    return await Notification.findOneAndUpdate(
      { _id: id, isRead: false },
      { $set: { isRead: true, readAt } },
      { returnDocument: "after" },
    )
      .populate(POPULATE_INQUIRY_OPTIONS)
      .lean();
  },

  async markAllAsRead(readAt = new Date()) {
    return await Notification.updateMany(
      { isRead: false },
      { $set: { isRead: true, readAt } },
    );
  },

  async deleteByInquiryId(inquiryId) {
    return await Notification.deleteMany({ inquiry: inquiryId });
  },
};

export default notificationRepository;
