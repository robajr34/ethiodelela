import mongoose from "mongoose";
import propertyRepository from "./property.repository.js";
import categoryRepo from "../categories/category.repository.js";
import env from "../../configs/env.js";
import AppError from "../../utils/appError.js";
import {
  cleanupCloudinaryImages,
  deleteCloudinaryImage,
  uploadPropertyImageBuffer,
} from "../../configs/cloudinary.js";
import { MAX_IMAGES_PER_PROPERTY } from "../../middlewares/upload.middleware.js";

const assertValidPropertyId = (propertyId) => {
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError("Invalid property ID.", 400, {
      code: "INVALID_ID",
    });
  }
};

// Allowed fields for property updates
const allowedUpdateFields = [
  "name",
  "category",
  "price",
  "isNegotiable",
  "images",
  "description",
  "specifications",
  "discount",
  "commissionAmount",
  "location",
  "additionalFeatures",
  "isFeatured",
];

const allowedCreateFields = [
  "name",
  "category",
  "price",
  "isNegotiable",
  "images",
  "description",
  "specifications",
  "discount",
  "commissionAmount",
  "location",
  "additionalFeatures",
  "isFeatured",
];

// Create property
const createProperty = async (data) => {
  const categoryExists = await categoryRepo.findById(data?.category);
  if (!categoryExists) {
    throw new AppError("Category not found.", 404, {
      code: "CATEGORY_NOT_FOUND",
    });
  }

  const propertyData = {
    status: "available",
    publishedAt: new Date(),
  };

  for (const field of allowedCreateFields) {
    if (data[field] !== undefined) {
      propertyData[field] = data[field];
    }
  }

  return await propertyRepository.create(propertyData);
};

// Get property by ID
const getPropertyById = async (propertyId) => {
  assertValidPropertyId(propertyId);
  const property = await propertyRepository.findById(propertyId);

  if (!property || property.status === "inactive") {
    throw new AppError("Property not found.", 404);
  }

  return property;
};

// Get public properties
const getProperties = async (filter = {}, options = {}) => {
  const query = {
    ...filter,
    status: "available",
  };

  if (query.category && typeof query.category === "string") {
    const childIds = await categoryRepo.findChildIds(query.category);
    if (childIds.length > 0) {
      query.category = { $in: [query.category, ...childIds] };
    }
  }

  return await propertyRepository.findMany(query, options);
};

// Get featured properties
const getFeaturedProperties = async (limit = 10) => {
  return await propertyRepository.findFeatured(limit);
};

// Get all properties for admin dashboard
const getAdminProperties = async (filter = {}, options = {}) => {
  return await propertyRepository.findManyForAdmin(filter, options);
};

// Get single property by ID for admin (includes inactive/sold and commissionAmount)
const getAdminPropertyById = async (propertyId) => {
  const property = await propertyRepository.findByIdForAdmin(propertyId);

  if (!property) {
    throw new AppError("Property not found.", 404);
  }

  return property;
};

// Update property
const updateProperty = async (propertyId, data) => {
  assertValidPropertyId(propertyId);
  const property = await propertyRepository.findById(propertyId);

  if (!property) {
    throw new AppError("Property not found.", 404);
  }

  if (property.status === "sold") {
    throw new AppError("Sold properties cannot be edited.", 400);
  }

  const updateData = {};

  for (const field of allowedUpdateFields) {
    if (data[field] !== undefined) {
      if (
        field === "location" &&
        data.location &&
        typeof data.location === "object" &&
        !Array.isArray(data.location)
      ) {
        updateData.location = {
          ...(property.location || {}),
          ...data.location,
        };
      } else {
        updateData[field] = data[field];
      }
    }
  }

  if (updateData.category !== undefined) {
    const categoryExists = await categoryRepo.findById(updateData.category);
    if (!categoryExists) {
      throw new AppError("Category not found.", 404, {
        code: "CATEGORY_NOT_FOUND",
      });
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new AppError("No valid fields provided for update.", 400);
  }

  return await propertyRepository.updateById(propertyId, updateData);
};

// Change property status
const updatePropertyStatus = async (propertyId, newStatus) => {
  assertValidPropertyId(propertyId);
  const property = await propertyRepository.findById(propertyId);

  if (!property) {
    throw new AppError("Property not found.", 404);
  }

  const allowedTransitions = {
    available: ["reserved", "sold", "inactive"],
    reserved: ["available", "sold", "inactive"],
    inactive: ["available"],
    sold: [],
  };

  if (!allowedTransitions[property.status]?.includes(newStatus)) {
    throw new AppError(
      `Cannot change status from ${property.status} to ${newStatus}.`,
      400,
    );
  }

  if (newStatus === "sold") {
    const soldProperty = await propertyRepository.markSold(
      propertyId,
      new Date(),
    );
    if (!soldProperty) {
      throw new AppError(
        "Property has already been sold or cannot transition to sold.",
        400,
      );
    }
    return soldProperty;
  }

  return await propertyRepository.updateById(propertyId, {
    status: newStatus,
  });
};

// Delete property
const deleteProperty = async (propertyId) => {
  assertValidPropertyId(propertyId);
  const property = await propertyRepository.findById(propertyId);

  if (!property) {
    throw new AppError("Property not found.", 404);
  }

  if (property.status === "sold") {
    throw new AppError("Sold properties cannot be deleted.", 400);
  }

  const deleted = await propertyRepository.deleteById(propertyId);

  const publicIds = Array.isArray(property.images)
    ? property.images.map((img) => img?.publicId).filter(Boolean)
    : [];
  const hasCloudinaryConfig = Boolean(
    (env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME) &&
      (env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_API_KEY) &&
      (env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_API_SECRET),
  );

  if (deleted && publicIds.length > 0 && hasCloudinaryConfig) {
    await cleanupCloudinaryImages(publicIds);
  }

  return deleted;
};

// Increment property statistics
const incrementPropertyStatistic = async (propertyId, field) => {
  const allowedFields = ["views", "favorites", "inquiries"];

  if (!allowedFields.includes(field)) {
    throw new AppError("Invalid statistic field.", 400);
  }

  const property = await propertyRepository.findOne({
    _id: propertyId,
    status: "available",
  });

  if (!property) {
    throw new AppError("Property not found.", 404);
  }

  return await propertyRepository.incrementField(propertyId, field);
};

// Get dashboard statistics
const getDashboardStatistics = async () => {
  return await propertyRepository.getStatistics();
};

// Check whether property exists
const checkPropertyExists = async (propertyId) => {
  const exists = await propertyRepository.exists({
    _id: propertyId,
  });

  if (!exists) {
    throw new AppError("Property not found.", 404);
  }

  return true;
};

// Upload one or more images to a property
const uploadPropertyImages = async (propertyId, files) => {
  if (!Array.isArray(files) || files.length === 0) {
    throw new AppError("At least one image file is required.", 400, {
      code: "IMAGES_REQUIRED",
    });
  }

  const property = await propertyRepository.findById(propertyId);
  if (!property) {
    throw new AppError("Property not found.", 404, {
      code: "PROPERTY_NOT_FOUND",
    });
  }

  const currentImages = Array.isArray(property.images) ? property.images : [];
  const existingIsNull = property.images === null;

  if (currentImages.length + files.length > MAX_IMAGES_PER_PROPERTY) {
    throw new AppError(
      `A property can have at most ${MAX_IMAGES_PER_PROPERTY} images (currently ${currentImages.length}).`,
      400,
      { code: "MAX_IMAGES_EXCEEDED" },
    );
  }

  const uploadResults = await Promise.allSettled(
    files.map((file) => uploadPropertyImageBuffer(file.buffer)),
  );

  const uploadedImages = [];
  let hasFailure = false;

  for (const result of uploadResults) {
    if (result.status === "fulfilled") {
      uploadedImages.push(result.value);
    } else {
      hasFailure = true;
    }
  }

  if (hasFailure) {
    await cleanupCloudinaryImages(uploadedImages.map((img) => img.publicId));
    throw new AppError("Failed to upload one or more images to storage.", 502, {
      code: "CLOUDINARY_UPLOAD_FAILED",
    });
  }

  const uploadedPublicIds = uploadedImages.map((img) => img.publicId);

  try {
    const updatedProperty = await propertyRepository.addImages(
      propertyId,
      uploadedImages,
      MAX_IMAGES_PER_PROPERTY,
      existingIsNull,
    );

    if (!updatedProperty) {
      await cleanupCloudinaryImages(uploadedPublicIds);
      throw new AppError(
        `Cannot add images: property not found or exceeds ${MAX_IMAGES_PER_PROPERTY} images limit.`,
        400,
        { code: "IMAGE_UPDATE_REJECTED" },
      );
    }

    return {
      property: updatedProperty,
      uploadedImages,
    };
  } catch (error) {
    await cleanupCloudinaryImages(uploadedPublicIds);
    throw error;
  }
};

// Remove an owned image from a property
const removePropertyImage = async (propertyId, publicId) => {
  const property = await propertyRepository.findById(propertyId);
  if (!property) {
    throw new AppError("Property not found.", 404, {
      code: "PROPERTY_NOT_FOUND",
    });
  }

  const currentImages = Array.isArray(property.images) ? property.images : [];
  const targetImage = currentImages.find((img) => img.publicId === publicId);

  if (!targetImage) {
    throw new AppError("Image does not belong to this property.", 404, {
      code: "IMAGE_NOT_FOUND",
    });
  }

  const updatedProperty = await propertyRepository.removeImage(
    propertyId,
    publicId,
  );

  if (!updatedProperty) {
    throw new AppError("Image does not belong to this property.", 404, {
      code: "IMAGE_NOT_FOUND",
    });
  }

  try {
    await deleteCloudinaryImage(publicId);
  } catch (error) {
    // Best-effort restore in MongoDB if Cloudinary deletion failed
    await propertyRepository
      .addImages(
        propertyId,
        [{ url: targetImage.url, publicId: targetImage.publicId }],
        MAX_IMAGES_PER_PROPERTY,
      )
      .catch(() => {});
    throw error;
  }

  return updatedProperty;
};

// Replace an owned image on a property (upload new -> update DB -> delete old)
const replacePropertyImage = async (propertyId, oldPublicId, file) => {
  if (!file?.buffer) {
    throw new AppError("An image file is required.", 400, {
      code: "IMAGE_REQUIRED",
    });
  }

  const property = await propertyRepository.findById(propertyId);
  if (!property) {
    throw new AppError("Property not found.", 404, {
      code: "PROPERTY_NOT_FOUND",
    });
  }

  const currentImages = Array.isArray(property.images) ? property.images : [];
  const existingImage = currentImages.find(
    (img) => img.publicId === oldPublicId,
  );

  if (!existingImage) {
    throw new AppError("Image does not belong to this property.", 404, {
      code: "IMAGE_NOT_FOUND",
    });
  }

  const newImage = await uploadPropertyImageBuffer(file.buffer);

  let updatedProperty;
  try {
    updatedProperty = await propertyRepository.replaceImage(
      propertyId,
      oldPublicId,
      newImage,
    );

    if (!updatedProperty) {
      throw new AppError("Image does not belong to this property.", 404, {
        code: "IMAGE_NOT_FOUND",
      });
    }
  } catch (error) {
    await cleanupCloudinaryImages([newImage.publicId]);
    throw error;
  }

  // Delete old image only after replacement is safely persisted in MongoDB
  await cleanupCloudinaryImages([oldPublicId]);

  return {
    property: updatedProperty,
    image: newImage,
    replacedPublicId: oldPublicId,
  };
};

const propertyService = {
  createProperty,
  getPropertyById,
  getProperties,
  getFeaturedProperties,
  getAdminProperties,
  getAdminPropertyById,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
  incrementPropertyStatistic,
  getDashboardStatistics,
  checkPropertyExists,
  uploadPropertyImages,
  removePropertyImage,
  replacePropertyImage,
};

export default propertyService;
