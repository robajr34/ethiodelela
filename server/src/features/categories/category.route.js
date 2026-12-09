import { Router } from "express";
import categoryController from "./category.controller.js";
import validate from "../../middlewares/validate.middleware.js";
import {
  createCategoryValidator,
  getCategoriesQueryValidator,
  updateCategoryValidator,
} from "./category.validation.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";

const router = Router();

router.get(
  "/",
  validate({ query: getCategoriesQueryValidator }),
  categoryController.getCategories,
);

router.post(
  "/new",
  authenticate,
  authorize("admin"),
  validate({ body: createCategoryValidator }),
  categoryController.createCategory,
);
router.patch(
  "/:id",
  authenticate,
  authorize("admin"),
  validate({ body: updateCategoryValidator }),
  categoryController.updateCategory,
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  categoryController.deleteCategory,
);

export default router;
