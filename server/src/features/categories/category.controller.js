import sendResponse from "../../utils/apiResponse.js";
import categoryService from "./category.service.js";

// HTTP request/response handlers for categories belong here.
const categoryController = {
  async getCategories(req, res, next) {
    try {
      const includeCounts =
        (req.validated?.query?.includeCounts ?? req.query?.includeCounts) ===
        "true";
      const categories = await categoryService.getCategories({ includeCounts });
      sendResponse(res, 200, null, categories);
    } catch (err) {
      next(err);
    }
  },
  async createCategory(req, res, next) {
    try {
      const newCategory = await categoryService.createCategory(req.validated);
      sendResponse(res, 201, "Category created.", newCategory);
    } catch (err) {
      next(err);
    }
  },
  async updateCategory(req, res, next) {
    try {
      const updatedCategory = await categoryService.updateCategory(
        req.params.id,
        req.validated.body,
      );
      sendResponse(res, 200, "Category updated.", updatedCategory);
    } catch (err) {
      next(err);
    }
  },
  async deleteCategory(req, res, next) {
    try {
      await categoryService.deleteCategory(req.params.id);
      sendResponse(res, 200, "Category deleted.", null);
    } catch (err) {
      next(err);
    }
  },
};

export default categoryController;
