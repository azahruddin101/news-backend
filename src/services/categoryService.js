const Category = require('../models/Category');
const { newsLogger } = require('../utils/logger');

class CategoryService {
  async createCategory(categoryData, userId) {
    try {
      const category = new Category({
        ...categoryData,
        createdBy: userId
      });

      await category.save();
      newsLogger.audit('category', userId, 'category_created', { 
        categoryId: category._id, 
        name: category.name 
      });

      return category;
    } catch (error) {
      newsLogger.error(error, { action: 'create_category', userId });
      throw error;
    }
  }

  async getAllCategories(query = {}) {
    try {
      const { 
        isActive, 
        page = 1, 
        limit = 20, 
        sortBy = 'displayOrder',
        sortOrder = 'asc',
        search 
      } = query;

      const filter = {};
      if (typeof isActive !== 'undefined') {
        filter.isActive = isActive === 'true';
      }

      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ];
      }

      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        sort: sortOptions,
        populate: [
          { path: 'createdBy', select: 'name email' },
          { path: 'updatedBy', select: 'name email' }
        ]
      };

      const categories = await Category.paginate(filter, options);
      return categories;
    } catch (error) {
      newsLogger.error(error, { action: 'get_all_categories' });
      throw error;
    }
  }

  async getActiveCategories() {
    try {
      const categories = await Category.getActiveCategories()
        .populate('createdBy', 'name email');
      return categories;
    } catch (error) {
      newsLogger.error(error, { action: 'get_active_categories' });
      throw error;
    }
  }

  async getCategoryById(categoryId) {
    try {
      const category = await Category.findById(categoryId)
        .populate('createdBy', 'name email')
        .populate('updatedBy', 'name email');

      if (!category) {
        throw new Error('Category not found');
      }

      return category;
    } catch (error) {
      newsLogger.error(error, { action: 'get_category_by_id', categoryId });
      throw error;
    }
  }

  async getCategoryBySlug(slug) {
    try {
      const category = await Category.getCategoryBySlug(slug)
        .populate('createdBy', 'name email');

      if (!category) {
        throw new Error('Category not found');
      }

      return category;
    } catch (error) {
      newsLogger.error(error, { action: 'get_category_by_slug', slug });
      throw error;
    }
  }

  async updateCategory(categoryId, updateData, userId) {
    try {
      const category = await Category.findById(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }

      Object.assign(category, updateData, { updatedBy: userId });
      await category.save();

      newsLogger.audit('category', userId, 'category_updated', { 
        categoryId: category._id, 
        name: category.name,
        changes: Object.keys(updateData)
      });

      return category;
    } catch (error) {
      newsLogger.error(error, { action: 'update_category', categoryId, userId });
      throw error;
    }
  }

  async deleteCategory(categoryId, userId) {
    try {
      const category = await Category.findById(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }

      if (category.newsCount > 0) {
        throw new Error('Cannot delete category with existing news articles. Please reassign the news first.');
      }

      await Category.findByIdAndDelete(categoryId);

      newsLogger.audit('category', userId, 'category_deleted', { 
        categoryId, 
        name: category.name 
      });

      return { message: 'Category deleted successfully' };
    } catch (error) {
      newsLogger.error(error, { action: 'delete_category', categoryId, userId });
      throw error;
    }
  }

  async toggleCategoryStatus(categoryId, userId) {
    try {
      const category = await Category.findById(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }

      category.isActive = !category.isActive;
      category.updatedBy = userId;
      await category.save();

      newsLogger.audit('category', userId, 'category_status_toggled', { 
        categoryId: category._id, 
        name: category.name,
        newStatus: category.isActive 
      });

      return category;
    } catch (error) {
      newsLogger.error(error, { action: 'toggle_category_status', categoryId, userId });
      throw error;
    }
  }

  async reorderCategories(categoryOrders, userId) {
    try {
      const updatePromises = categoryOrders.map(({ categoryId, displayOrder }) => 
        Category.findByIdAndUpdate(
          categoryId, 
          { displayOrder, updatedBy: userId }, 
          { new: true }
        )
      );

      const updatedCategories = await Promise.all(updatePromises);

      newsLogger.audit('category', userId, 'categories_reordered', { 
        reorderedCount: categoryOrders.length 
      });

      return updatedCategories;
    } catch (error) {
      newsLogger.error(error, { action: 'reorder_categories', userId });
      throw error;
    }
  }

  async getCategoryStats() {
    try {
      const totalCategories = await Category.countDocuments();
      const activeCategories = await Category.countDocuments({ isActive: true });
      const inactiveCategories = await Category.countDocuments({ isActive: false });
      
      const topCategories = await Category.find({ isActive: true })
        .sort({ newsCount: -1 })
        .limit(5)
        .select('name newsCount');

      const recentCategories = await Category.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name createdAt isActive')
        .populate('createdBy', 'name');

      return {
        total: totalCategories,
        active: activeCategories,
        inactive: inactiveCategories,
        topCategories,
        recentCategories
      };
    } catch (error) {
      newsLogger.error(error, { action: 'get_category_stats' });
      throw error;
    }
  }

  async validateCategoryExists(categoryId) {
    try {
      const category = await Category.findOne({ _id: categoryId, isActive: true });
      return !!category;
    } catch (error) {
      newsLogger.error(error, { action: 'validate_category_exists', categoryId });
      return false;
    }
  }

  async searchCategories(searchTerm, limit = 10) {
    try {
      const categories = await Category.find({
        $and: [
          { isActive: true },
          {
            $or: [
              { name: { $regex: searchTerm, $options: 'i' } },
              { description: { $regex: searchTerm, $options: 'i' } }
            ]
          }
        ]
      })
      .sort({ newsCount: -1, name: 1 })
      .limit(limit)
      .select('name slug description newsCount');

      return categories;
    } catch (error) {
      newsLogger.error(error, { action: 'search_categories', searchTerm });
      throw error;
    }
  }
}

module.exports = new CategoryService();