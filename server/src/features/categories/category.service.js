import mongoose from "mongoose";
import AppError from "../../utils/appError.js";
import categoryRepo from "./category.repository.js";

const buildCategorySlug = (name) => {
  if (typeof name !== "string" || !name.trim()) {
    throw new AppError("Category name is required.", 400, {
      code: "VALIDATION_ERROR",
    });
  }

  const categoryName = name.trim();
  const slug = categoryName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!slug) {
    throw new AppError("Invalid category name.", 400, {
      code: "VALIDATION_ERROR",
    });
  }

  return { categoryName, slug };
};

const assertValidObjectId = (id, label = "category ID") => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}.`, 400, {
      code: "INVALID_ID",
    });
  }
};

const categoryService = {
  async getCategories({ includeCounts = false } = {}) {
    if (includeCounts) {
      return categoryRepo.getAllCategoriesWithCounts();
    }
    return categoryRepo.getAllCategories();
  },

  async createCategory(d) {
    const data = d.body;

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new AppError("Invalid category data.", 400, {
        code: "VALIDATION_ERROR",
      });
    }

    const { categoryName, slug } = buildCategorySlug(data.category);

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
      if (data.parent !== null) {
        const parentExists = await categoryRepo.findById(data.parent);
        if (!parentExists) {
          throw new AppError("Parent category not found.", 404, {
            code: "CATEGORY_NOT_FOUND",
          });
        }
      }
      categoryData.parent = data.parent;
    }

    return categoryRepo.createCategory(categoryData);
  },

  async updateCategory(id, data) {
    assertValidObjectId(id);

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

    if (data.category !== undefined) {
      const { categoryName, slug } = buildCategorySlug(data.category);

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

    if (data.parent !== undefined) {
      if (data.parent !== null) {
        if (String(data.parent) === String(id)) {
          throw new AppError("A category cannot be its own parent.", 400, {
            code: "VALIDATION_ERROR",
          });
        }
        const parentExists = await categoryRepo.findById(data.parent);
        if (!parentExists) {
          throw new AppError("Parent category not found.", 404, {
            code: "CATEGORY_NOT_FOUND",
          });
        }
      }
      updateData.parent = data.parent;
    }

    if (data.description !== undefined) {
      updateData.description = data.description;
    }

    if (Object.keys(updateData).length === 0) {
      throw new AppError("No valid fields provided for update.", 400, {
        code: "VALIDATION_ERROR",
      });
    }

    return categoryRepo.updateById(id, updateData);
  },

  async deleteCategory(id) {
    assertValidObjectId(id);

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
