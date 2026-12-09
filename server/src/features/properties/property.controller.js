import propertyService from "./property.service.js";
import sendResponse from "../../utils/apiResponse.js";

// Create property (Admin)
const createProperty = async (req, res, next) => {
  try {
    const property = await propertyService.createProperty(req.body);

    return sendResponse(res, 201, "Property created successfully.", property);
  } catch (error) {
    next(error);
  }
};

// Get all public properties
const getProperties = async (req, res, next) => {
  try {
    const query = req.validated?.query ?? req.query;
    const {
      page,
      limit,
      sort,
      category,
      price,
      minPrice,
      maxPrice,
      isFeatured,
      region,
      city,
      subCity,
      "location.region": locationRegion,
      "location.city": locationCity,
      "location.subCity": locationSubCity,
    } = query;

    const filters = {};
    if (category) filters.category = category;
    if (isFeatured !== undefined) filters.isFeatured = isFeatured === "true";

    if (price !== undefined) {
      filters.price = price;
    } else if (minPrice !== undefined || maxPrice !== undefined) {
      filters.price = {
        ...(minPrice !== undefined && { $gte: minPrice }),
        ...(maxPrice !== undefined && { $lte: maxPrice }),
      };
    }

    const resolvedRegion = locationRegion || region;
    const resolvedCity = locationCity || city;
    const resolvedSubCity = locationSubCity || subCity;
    if (resolvedRegion) filters["location.region"] = resolvedRegion;
    if (resolvedCity) filters["location.city"] = resolvedCity;
    if (resolvedSubCity) filters["location.subCity"] = resolvedSubCity;

    const result = await propertyService.getProperties(filters, {
      page: Number(page) || 1,
      limit: Number(limit) || 10,
      sort: sort ? { createdAt: sort === "oldest" ? 1 : -1 } : undefined,
    });

    return sendResponse(res, 200, "Properties retrieved successfully.", result);
  } catch (error) {
    next(error);
  }
};

// Get property by ID
const getPropertyById = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    const property = await propertyService.getPropertyById(propertyId);

    return sendResponse(res, 200, "Property retrieved successfully.", property);
  } catch (error) {
    next(error);
  }
};

// Get featured properties
const getFeaturedProperties = async (req, res, next) => {
  try {
    const query = req.validated?.query ?? req.query;
    const limit = Number(query.limit) || 10;

    const properties = await propertyService.getFeaturedProperties(limit);

    return sendResponse(
      res,
      200,
      "Featured properties retrieved successfully.",
      properties,
    );
  } catch (error) {
    next(error);
  }
};

// Get all properties (Admin)
const getAdminProperties = async (req, res, next) => {
  try {
    const query = req.validated?.query ?? req.query;
    const { page, limit, status, category } = query;

    const result = await propertyService.getAdminProperties(
      {
        ...(status && { status }),
        ...(category && { category }),
      },
      {
        page: Number(page) || 1,
        limit: Number(limit) || 10,
      },
    );

    return sendResponse(
      res,
      200,
      "Admin properties retrieved successfully.",
      result,
    );
  } catch (error) {
    next(error);
  }
};

// Get single property by ID (Admin)
const getAdminPropertyById = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const property = await propertyService.getAdminPropertyById(propertyId);

    return sendResponse(
      res,
      200,
      "Admin property retrieved successfully.",
      property,
    );
  } catch (error) {
    next(error);
  }
};

// Update property (Admin)
const updateProperty = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    const property = await propertyService.updateProperty(propertyId, req.body);

    return sendResponse(res, 200, "Property updated successfully.", property);
  } catch (error) {
    next(error);
  }
};

// Update property status (Admin)
const updatePropertyStatus = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { status } = req.body;

    const property = await propertyService.updatePropertyStatus(
      propertyId,
      status,
    );

    return sendResponse(
      res,
      200,
      "Property status updated successfully.",
      property,
    );
  } catch (error) {
    next(error);
  }
};

// Delete property (Admin)
const deleteProperty = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    await propertyService.deleteProperty(propertyId);

    return sendResponse(res, 200, "Property deleted successfully.");
  } catch (error) {
    next(error);
  }
};

// Increment property statistics
const incrementPropertyStatistic = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { field } = req.body;

    const property = await propertyService.incrementPropertyStatistic(
      propertyId,
      field,
    );

    return sendResponse(
      res,
      200,
      "Property statistic updated successfully.",
      property,
    );
  } catch (error) {
    next(error);
  }
};

// Get dashboard statistics (Admin)
const getDashboardStatistics = async (req, res, next) => {
  try {
    const statistics = await propertyService.getDashboardStatistics();

    return sendResponse(
      res,
      200,
      "Dashboard statistics retrieved successfully.",
      statistics,
    );
  } catch (error) {
    next(error);
  }
};

// Upload property images (Admin)
const uploadPropertyImages = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const result = await propertyService.uploadPropertyImages(
      propertyId,
      req.files,
    );

    return sendResponse(res, 200, "Property images uploaded successfully.", result);
  } catch (error) {
    next(error);
  }
};

// Remove a property image (Admin)
const removePropertyImage = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { publicId } = req.body;

    const property = await propertyService.removePropertyImage(
      propertyId,
      publicId,
    );

    return sendResponse(res, 200, "Property image removed successfully.", property);
  } catch (error) {
    next(error);
  }
};

// Replace a property image (Admin)
const replacePropertyImage = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { publicId } = req.body;

    const result = await propertyService.replacePropertyImage(
      propertyId,
      publicId,
      req.file,
    );

    return sendResponse(res, 200, "Property image replaced successfully.", result);
  } catch (error) {
    next(error);
  }
};

const propertyController = {
  createProperty,
  getProperties,
  getPropertyById,
  getFeaturedProperties,
  getAdminProperties,
  getAdminPropertyById,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
  incrementPropertyStatistic,
  getDashboardStatistics,
  uploadPropertyImages,
  removePropertyImage,
  replacePropertyImage,
};

export default propertyController;
