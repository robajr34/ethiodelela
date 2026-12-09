import Category from "./category.model.js";
import Property from "../properties/property.model.js";

// Database operations for categories belong here.
const categoryRepo = {
  async getAllCategories() {
    return await Category.find().sort({ category: 1 }).lean();
  },

  async getAllCategoriesWithCounts() {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ category: 1 }).lean(),
      Property.aggregate([
        { $match: { status: "available" } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(
      counts.map((entry) => [String(entry._id), entry.count]),
    );

    return categories.map((cat) => ({
      ...cat,
      availableCount: countMap.get(String(cat._id)) ?? 0,
    }));
  },

  async findChildIds(parentId) {
    const children = await Category.find({
      parent: parentId,
      isActive: { $ne: false },
    })
      .select("_id")
      .lean();
    return children.map((child) => child._id);
  },

  async createCategory(data) {
    const newCategory = await Category.create(data);
    return newCategory;
  },

  async findById(id) {
    const category = await Category.findById(id);
    return category;
  },

  async findOne(prop) {
    const category = await Category.findOne(prop);
    return category;
  },

  async updateById(id, data) {
    const updatedCategory = await Category.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
    });

    return updatedCategory;
  },

  async deleteById(id) {
    await Category.findByIdAndDelete(id);
  },
};

export default categoryRepo;
