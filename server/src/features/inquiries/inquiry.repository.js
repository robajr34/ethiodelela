import Inquiry from "./inquiry.model.js";

const POPULATE_PROPERTY_FIELDS = "name price location status images";

const inquiryRepository = {
  async create(data) {
    return await Inquiry.create(data);
  },

  async findById(id) {
    return await Inquiry.findById(id)
      .populate("property", POPULATE_PROPERTY_FIELDS)
      .lean();
  },

  async findMany(filter = {}, options = {}) {
    const { page = 1, limit = 10, sort = { createdAt: -1 } } = options;
    const skip = (page - 1) * limit;

    const [inquiries, total] = await Promise.all([
      Inquiry.find(filter)
        .populate("property", POPULATE_PROPERTY_FIELDS)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Inquiry.countDocuments(filter),
    ]);

    return {
      inquiries,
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

  async updateById(id, data) {
    return await Inquiry.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
    })
      .populate("property", POPULATE_PROPERTY_FIELDS)
      .lean();
  },

  async deleteById(id) {
    return await Inquiry.findByIdAndDelete(id);
  },
};

export default inquiryRepository;
