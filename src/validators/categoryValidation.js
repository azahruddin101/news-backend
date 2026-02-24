const { body, query, param } = require('express-validator');

const categoryValidation = {
  createCategory: [
    body('name')
      .notEmpty()
      .withMessage('Category name is required')
      .isLength({ min: 2, max: 50 })
      .withMessage('Category name must be between 2 and 50 characters')
      .trim(),
    
    body('description')
      .optional()
      .isLength({ max: 200 })
      .withMessage('Description cannot exceed 200 characters')
      .trim(),
    
    body('icon')
      .optional()
      .isString()
      .withMessage('Icon must be a string')
      .trim(),
    
    body('color')
      .optional()
      .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
      .withMessage('Please provide a valid hex color code (e.g., #FF5733 or #F53)'),
    
    body('displayOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Display order must be a non-negative integer'),
    
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean value')
  ],

  updateCategory: [
    param('id')
      .isMongoId()
      .withMessage('Invalid category ID'),
    
    body('name')
      .optional()
      .isLength({ min: 2, max: 50 })
      .withMessage('Category name must be between 2 and 50 characters')
      .trim(),
    
    body('description')
      .optional()
      .isLength({ max: 200 })
      .withMessage('Description cannot exceed 200 characters')
      .trim(),
    
    body('icon')
      .optional()
      .isString()
      .withMessage('Icon must be a string')
      .trim(),
    
    body('color')
      .optional()
      .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
      .withMessage('Please provide a valid hex color code (e.g., #FF5733 or #F53)'),
    
    body('displayOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Display order must be a non-negative integer'),
    
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean value')
  ],

  getCategoryById: [
    param('id')
      .isMongoId()
      .withMessage('Invalid category ID')
  ],

  getCategoryBySlug: [
    param('slug')
      .notEmpty()
      .withMessage('Category slug is required')
      .isLength({ min: 1, max: 100 })
      .withMessage('Slug must be between 1 and 100 characters')
      .matches(/^[a-z0-9-]+$/)
      .withMessage('Slug must contain only lowercase letters, numbers, and hyphens')
  ],

  deleteCategory: [
    param('id')
      .isMongoId()
      .withMessage('Invalid category ID')
  ],

  toggleCategoryStatus: [
    param('id')
      .isMongoId()
      .withMessage('Invalid category ID')
  ],

  reorderCategories: [
    body('categories')
      .isArray({ min: 1 })
      .withMessage('Categories array is required and must contain at least one item'),
    
    body('categories.*.categoryId')
      .isMongoId()
      .withMessage('Each category must have a valid categoryId'),
    
    body('categories.*.displayOrder')
      .isInt({ min: 0 })
      .withMessage('Each category must have a valid displayOrder (non-negative integer)')
  ],

  getAllCategories: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    
    query('sortBy')
      .optional()
      .isIn(['name', 'createdAt', 'updatedAt', 'displayOrder', 'newsCount'])
      .withMessage('sortBy must be one of: name, createdAt, updatedAt, displayOrder, newsCount'),
    
    query('sortOrder')
      .optional()
      .isIn(['asc', 'desc'])
      .withMessage('sortOrder must be either asc or desc'),
    
    query('isActive')
      .optional()
      .isIn(['true', 'false'])
      .withMessage('isActive must be either true or false'),
    
    query('search')
      .optional()
      .isLength({ min: 1, max: 100 })
      .withMessage('Search term must be between 1 and 100 characters')
      .trim()
  ],

  searchCategories: [
    query('q')
      .notEmpty()
      .withMessage('Search query is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Search query must be between 2 and 100 characters')
      .trim(),
    
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1 and 50')
  ]
};

module.exports = categoryValidation;