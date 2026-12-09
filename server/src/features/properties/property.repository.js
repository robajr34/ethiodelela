import Property from "./property.model.js";

// Create property
const create = async (data) => {
  return await Property.create(data);
};

// Find property by ID (public: excludes private commissionAmount)
const findById = async (id) => {
  return await Property.findById(id)
    .select("-commissionAmount")
    .populate("category")
    .lean();
};

// Find property by ID for admin (includes private commissionAmount)
const findByIdForAdmin = async (id) => {
  return await Property.findById(id)
    .select("+commissionAmount")
    .populate("category")
    .lean();
};

// Find one property using custom filters (public: excludes commissionAmount)
const findOne = async (filter) => {
  return await Property.findOne(filter)
    .select("-commissionAmount")
    .populate("category")
    .lean();
};

// Find multiple properties with pagination (public: excludes commissionAmount)
const findMany = async (filter = {}, options = {}) => {
  const { page = 1, limit = 10, sort = { createdAt: -1 } } = options;

  const skip = (page - 1) * limit;

  const [properties, total] = await Promise.all([
    Property.find(filter)
      .select("-commissionAmount")
      .populate("category")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Property.countDocuments(filter),
  ]);

  return {
    properties,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

// Find multiple properties for admin (includes commissionAmount)
const findManyForAdmin = async (filter = {}, options = {}) => {
  const { page = 1, limit = 10, sort = { createdAt: -1 } } = options;

  const skip = (page - 1) * limit;

  const [properties, total] = await Promise.all([
    Property.find(filter)
      .select("+commissionAmount")
      .populate("category")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Property.countDocuments(filter),
  ]);

  return {
    properties,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

// Find featured properties (public: excludes commissionAmount)
const findFeatured = async (limit = 10) => {
  return await Property.find({
    isFeatured: true,
    status: "available",
  })
    .select("-commissionAmount")
    .populate("category")
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

// Update property by ID (admin)
const updateById = async (id, data) => {
  return await Property.findByIdAndUpdate(id, data, {
    returnDocument: "after",
    runValidators: true,
  })
    .select("+commissionAmount")
    .populate("category");
};

// Atomically transition an eligible property to sold exactly once
const markSold = async (id, soldAt = new Date()) => {
  return await Property.findOneAndUpdate(
    {
      _id: id,
      status: { $in: ["available", "reserved"] },
    },
    {
      $set: {
        status: "sold",
        soldAt,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  )
    .select("+commissionAmount")
    .populate("category");
};

// Update property using a filter
const updateOne = async (filter, data) => {
  return await Property.findOneAndUpdate(filter, data, {
    returnDocument: "after",
    runValidators: true,
  })
    .select("+commissionAmount")
    .populate("category");
};

// Delete property permanently
const deleteById = async (id) => {
  return await Property.findByIdAndDelete(id);
};

// Atomically append uploaded images up to maxImages
const addImages = async (id, images, maxImages = 10, existingIsNull = false) => {
  if (existingIsNull) {
    if (images.length > maxImages) {
      return null;
    }
    return await Property.findOneAndUpdate(
      { _id: id, images: null },
      { $set: { images } },
      {
        returnDocument: "after",
        runValidators: true,
      },
    ).populate("category");
  }

  return await Property.findOneAndUpdate(
    {
      _id: id,
      $expr: {
        $lte: [
          {
            $add: [
              { $cond: [{ $isArray: "$images" }, { $size: "$images" }, 0] },
              images.length,
            ],
          },
          maxImages,
        ],
      },
    },
    {
      $push: {
        images: { $each: images },
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).populate("category");
};

// Atomically remove an owned image from property.images by publicId
const removeImage = async (id, publicId) => {
  return await Property.findOneAndUpdate(
    {
      _id: id,
      "images.publicId": publicId,
    },
    {
      $pull: {
        images: { publicId },
      },
    },
    {
      returnDocument: "after",
    },
  ).populate("category");
};

// Atomically replace an owned image in place by oldPublicId
const replaceImage = async (id, oldPublicId, newImage) => {
  return await Property.findOneAndUpdate(
    {
      _id: id,
      "images.publicId": oldPublicId,
    },
    {
      $set: {
        "images.$": newImage,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).populate("category");
};

// Count properties
const count = async (filter = {}) => {
  return await Property.countDocuments(filter);
};

// Check whether property exists
const exists = async (filter) => {
  return await Property.exists(filter);
};

// Increment property statistics atomically
const incrementField = async (id, field, value = 1) => {
  const allowedFields = ["views", "favorites", "inquiries"];

  if (!allowedFields.includes(field)) {
    throw new Error("Invalid property counter field.");
  }

  return await Property.findByIdAndUpdate(
    id,
    {
      $inc: {
        [`statistics.${field}`]: value,
      },
    },
    {
      returnDocument: "after",
    },
  );
};

// Get property dashboard statistics
const getStatistics = async () => {
  const result = await Property.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },

        available: {
          $sum: {
            $cond: [{ $eq: ["$status", "available"] }, 1, 0],
          },
        },

        reserved: {
          $sum: {
            $cond: [{ $eq: ["$status", "reserved"] }, 1, 0],
          },
        },

        sold: {
          $sum: {
            $cond: [{ $eq: ["$status", "sold"] }, 1, 0],
          },
        },

        inactive: {
          $sum: {
            $cond: [{ $eq: ["$status", "inactive"] }, 1, 0],
          },
        },

        totalViews: { $sum: "$statistics.views" },
        totalFavorites: { $sum: "$statistics.favorites" },
        totalInquiries: { $sum: "$statistics.inquiries" },
      },
    },
    {
      $project: {
        _id: 0,
        total: 1,
        available: 1,
        reserved: 1,
        sold: 1,
        inactive: 1,
        totalViews: 1,
        totalFavorites: 1,
        totalInquiries: 1,
      },
    },
  ]);

  return (
    result[0] || {
      total: 0,
      available: 0,
      reserved: 0,
      sold: 0,
      inactive: 0,
      totalViews: 0,
      totalFavorites: 0,
      totalInquiries: 0,
    }
  );
};

const propertyRepository = {
  create,
  findById,
  findByIdForAdmin,
  findOne,
  findMany,
  findManyForAdmin,
  findFeatured,
  updateById,
  markSold,
  updateOne,
  deleteById,
  addImages,
  removeImage,
  replaceImage,
  count,
  exists,
  incrementField,
  getStatistics,
};

export default propertyRepository;
