import Category from "./category.model.js";

// Database operations for categories belong here.
const categoryRepo = {
  async getAllCategories() {
    const c = await Category.find().lean();
    return c;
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
      new: true,
      runValidators: true,
    });

    return updatedCategory;
  },
  async deleteById(id) {
    await Category.findByIdAndDelete(id);
  },
};

export default categoryRepo;
