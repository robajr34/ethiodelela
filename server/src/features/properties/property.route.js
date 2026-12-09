import express from "express";
import propertyController from "./property.controller.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import {
  uploadPropertyImages,
  uploadSinglePropertyImage,
} from "../../middlewares/upload.middleware.js";
import {
  createPropertyValidator,
  getAdminPropertiesQueryValidator,
  getFeaturedQueryValidator,
  getPropertiesQueryValidator,
  propertyIdParamValidator,
  removePropertyImageRequestSchema,
  replacePropertyImageBodyValidator,
  updatePropertyStatusValidator,
  updatePropertyValidator,
} from "./property.validation.js";

const router = express.Router();

// ==================== PUBLIC ROUTES ====================

router.get(
  "/",
  validate({ query: getPropertiesQueryValidator }),
  propertyController.getProperties,
);

router.get(
  "/featured",
  validate({ query: getFeaturedQueryValidator }),
  propertyController.getFeaturedProperties,
);

// ==================== ADMIN ROUTES ====================

router.get(
  "/admin/all",
  authenticate,
  authorize("admin"),
  validate({ query: getAdminPropertiesQueryValidator }),
  propertyController.getAdminProperties,
);

router.get(
  "/admin/statistics",
  authenticate,
  authorize("admin"),
  propertyController.getDashboardStatistics,
);

router.get(
  "/admin/:propertyId",
  authenticate,
  authorize("admin"),
  validate({ params: propertyIdParamValidator }),
  propertyController.getAdminPropertyById,
);

router.post(
  "/",
  authenticate,
  authorize("admin"),
  validate({ body: createPropertyValidator }),
  propertyController.createProperty,
);

router.patch(
  "/:propertyId",
  authenticate,
  authorize("admin"),
  validate({ body: updatePropertyValidator }),
  propertyController.updateProperty,
);

router.patch(
  "/:propertyId/status",
  authenticate,
  authorize("admin"),
  validate({ body: updatePropertyStatusValidator }),
  propertyController.updatePropertyStatus,
);

router.delete(
  "/:propertyId",
  authenticate,
  authorize("admin"),
  propertyController.deleteProperty,
);

router.post(
  "/:propertyId/images",
  authenticate,
  authorize("admin"),
  validate({ params: propertyIdParamValidator }),
  uploadPropertyImages,
  propertyController.uploadPropertyImages,
);

router.patch(
  "/:propertyId/images",
  authenticate,
  authorize("admin"),
  validate({ params: propertyIdParamValidator }),
  uploadSinglePropertyImage,
  validate({ body: replacePropertyImageBodyValidator }),
  propertyController.replacePropertyImage,
);

router.delete(
  "/:propertyId/images",
  authenticate,
  authorize("admin"),
  validate(removePropertyImageRequestSchema),
  propertyController.removePropertyImage,
);

// ==================== PUBLIC PROPERTY DETAIL ====================

router.get("/:propertyId", propertyController.getPropertyById);

export default router;
