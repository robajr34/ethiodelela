import AppError from "../../utils/appError.js";
import categoryRepo from "./category.repository.js";

const categoryService = {
  async getCategories() {
    return categoryRepo.getAllCategories();
  },

  async createCategory(d) {
    const data = d.body;

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new AppError("Invalid category data.", 400, {
        code: "VALIDATION_ERROR",
      });
    }

    if (typeof data.category !== "string" || !data.category.trim()) {
      throw new AppError("Category name is required.", 400, {
        code: "VALIDATION_ERROR",
      });
    }

    const categoryName = data.category.trim();

    const slug = categoryName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!slug) {
      throw new AppError("Invalid category name.", 400, {
        code: "VALIDATION_ERROR",
      });
    }

    const existingCategory = await categoryRepo.findOne({ slug });

    if (existingCategory) {
      throw new AppError("Category already exists.", 409, {
        code: "CATEGORY_EXISTS",
      });
    }

    const categoryData = {
      category: categoryName,
      slug,
    };

    if (data.description !== undefined) {
      categoryData.description = data.description;
    }

    if (data.parent !== undefined) {
      categoryData.parent = data.parent;
    }

    return categoryRepo.createCategory(categoryData);
  },

  async updateCategory(id, data) {
    const existingCategory = await categoryRepo.findById(id);

    if (!existingCategory) {
      throw new AppError("Category not found.", 404, {
        code: "CATEGORY_NOT_FOUND",
      });
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new AppError("Invalid update data.", 400, {
        code: "VALIDATION_ERROR",
      });
    }

    const updateData = {};

    // Update category name and generate slug.
    if (data.category !== undefined) {
      if (typeof data.category !== "string" || !data.category.trim()) {
        throw new AppError("Category name is required.", 400, {
          code: "VALIDATION_ERROR",
        });
      }

      const categoryName = data.category.trim();

      const slug = categoryName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

      if (!slug) {
        throw new AppError("Invalid category name.", 400, {
          code: "VALIDATION_ERROR",
        });
      }

      const duplicate = await categoryRepo.findOne({
        slug,
        _id: { $ne: id },
      });

      if (duplicate) {
        throw new AppError("Category already exists.", 409, {
          code: "CATEGORY_EXISTS",
        });
      }

      updateData.category = categoryName;
      updateData.slug = slug;
    }

    // Update only explicitly permitted fields.
    if (data.description !== undefined) {
      updateData.description = data.description;
    }

    // Prevent empty updates.
    if (Object.keys(updateData).length === 0) {
      throw new AppError("No valid fields provided for update.", 400, {
        code: "VALIDATION_ERROR",
      });
    }

    return categoryRepo.updateById(id, updateData, {
      returnDocument: "after",
      runValidators: true,
    });
  },

  async deleteCategory(id) {
    const cExist = await categoryRepo.findById(id);

    if (!cExist) {
      throw new AppError("Category not found.", 404, {
        code: "CATEGORY_NOT_FOUND",
      });
    }

    await categoryRepo.deleteById(id);
  },
};

export default categoryService;
