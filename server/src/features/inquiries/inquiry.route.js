import { Router } from "express";
import inquiryController from "./inquiry.controller.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { inquiryRateLimiter } from "../../middlewares/security.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import {
  createInquiryValidator,
  getInquiriesQueryValidator,
  inquiryIdParamValidator,
  updateInquiryStatusValidator,
} from "./inquiry.validation.js";

const router = Router();

// Public inquiry submission (no authentication required)
router.post(
  "/",
  inquiryRateLimiter,
  validate({ body: createInquiryValidator }),
  inquiryController.createInquiry,
);

// Admin inquiry management
router.get(
  "/",
  authenticate,
  authorize("admin"),
  validate({ query: getInquiriesQueryValidator }),
  inquiryController.getInquiries,
);

router.get(
  "/:inquiryId",
  authenticate,
  authorize("admin"),
  validate({ params: inquiryIdParamValidator }),
  inquiryController.getInquiryById,
);

router.patch(
  "/:inquiryId/status",
  authenticate,
  authorize("admin"),
  validate({
    params: inquiryIdParamValidator,
    body: updateInquiryStatusValidator,
  }),
  inquiryController.updateInquiryStatus,
);

router.delete(
  "/:inquiryId",
  authenticate,
  authorize("admin"),
  validate({ params: inquiryIdParamValidator }),
  inquiryController.deleteInquiry,
);

export default router;
