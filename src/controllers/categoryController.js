const categoryService = require('../services/categoryService');
const { validationResult } = require('express-validator');

const categoryController = {
  async createCategory(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const category = await categoryService.createCategory(req.body, req.user.id);

      res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: category
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'Category name already exists'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to create category',
        error: error.message
      });
    }
  },

  async getAllCategories(req, res) {
    try {
      const categories = await categoryService.getAllCategories(req.query);

      res.status(200).json({
        success: true,
        message: 'Categories retrieved successfully',
        data: categories
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve categories',
        error: error.message
      });
    }
  },

  async getActiveCategories(req, res) {
    try {
      const categories = await categoryService.getActiveCategories();

      res.status(200).json({
        success: true,
        message: 'Active categories retrieved successfully',
        data: categories
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve active categories',
        error: error.message
      });
    }
  },

  async getCategoryById(req, res) {
    try {
      const category = await categoryService.getCategoryById(req.params.id);

      res.status(200).json({
        success: true,
        message: 'Category retrieved successfully',
        data: category
      });
    } catch (error) {
      if (error.message === 'Category not found') {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve category',
        error: error.message
      });
    }
  },

  async getCategoryBySlug(req, res) {
    try {
      const category = await categoryService.getCategoryBySlug(req.params.slug);

      res.status(200).json({
        success: true,
        message: 'Category retrieved successfully',
        data: category
      });
    } catch (error) {
      if (error.message === 'Category not found') {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve category',
        error: error.message
      });
    }
  },

  async updateCategory(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const category = await categoryService.updateCategory(
        req.params.id, 
        req.body, 
        req.user.id
      );

      res.status(200).json({
        success: true,
        message: 'Category updated successfully',
        data: category
      });
    } catch (error) {
      if (error.message === 'Category not found') {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'Category name already exists'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to update category',
        error: error.message
      });
    }
  },

  async deleteCategory(req, res) {
    try {
      const result = await categoryService.deleteCategory(req.params.id, req.user.id);

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      if (error.message === 'Category not found') {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      if (error.message.includes('Cannot delete category with existing news')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to delete category',
        error: error.message
      });
    }
  },

  async toggleCategoryStatus(req, res) {
    try {
      const category = await categoryService.toggleCategoryStatus(req.params.id, req.user.id);

      res.status(200).json({
        success: true,
        message: `Category ${category.isActive ? 'activated' : 'deactivated'} successfully`,
        data: category
      });
    } catch (error) {
      if (error.message === 'Category not found') {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to toggle category status',
        error: error.message
      });
    }
  },

  async reorderCategories(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const updatedCategories = await categoryService.reorderCategories(
        req.body.categories, 
        req.user.id
      );

      res.status(200).json({
        success: true,
        message: 'Categories reordered successfully',
        data: updatedCategories
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to reorder categories',
        error: error.message
      });
    }
  },

  async getCategoryStats(req, res) {
    try {
      const stats = await categoryService.getCategoryStats();

      res.status(200).json({
        success: true,
        message: 'Category statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve category statistics',
        error: error.message
      });
    }
  },

  async searchCategories(req, res) {
    try {
      const { q: searchTerm, limit = 10 } = req.query;

      if (!searchTerm || searchTerm.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Search term must be at least 2 characters long'
        });
      }

      const categories = await categoryService.searchCategories(
        searchTerm.trim(), 
        parseInt(limit)
      );

      res.status(200).json({
        success: true,
        message: 'Categories search completed',
        data: categories,
        count: categories.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to search categories',
        error: error.message
      });
    }
  }
};

module.exports = categoryController;