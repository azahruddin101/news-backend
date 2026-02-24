const { body, query, param } = require('express-validator');

// Valid content types
const VALID_TYPES = ['partner_logos', 'top_ticker', 'bottom_ticker'];

const dynamicContentValidation = {
  // Validate type parameter
  validateType: [
    param('type')
      .isIn(VALID_TYPES)
      .withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}`)
  ],

  // Validate ID parameter
  validateId: [
    param('id')
      .isMongoId()
      .withMessage('Invalid content ID')
  ],

  // Create content validation
  createContent: [
    param('type')
      .isIn(VALID_TYPES)
      .withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}`),
    
    body('content')
      .notEmpty()
      .withMessage('Content is required')
      .isObject()
      .withMessage('Content must be an object'),
    
    body('displayOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Display order must be a non-negative integer'),
    
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean value')
  ],

  // Update content validation (PUT)
  updateContent: [
    param('id')
      .isMongoId()
      .withMessage('Invalid content ID'),
    
    body('content')
      .optional()
      .isObject()
      .withMessage('Content must be an object'),
    
    body('displayOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Display order must be a non-negative integer'),
    
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean value')
  ],

  // Patch content validation (PATCH)
  patchContent: [
    param('id')
      .isMongoId()
      .withMessage('Invalid content ID'),
    
    body('content')
      .optional()
      .isObject()
      .withMessage('Content must be an object'),
    
    body('displayOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Display order must be a non-negative integer'),
    
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean value')
  ],

  // Get all by type validation
  getAllByType: [
    param('type')
      .isIn(VALID_TYPES)
      .withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}`),
    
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
      .isIn(['displayOrder', 'createdAt', 'updatedAt'])
      .withMessage('sortBy must be one of: displayOrder, createdAt, updatedAt'),
    
    query('sortOrder')
      .optional()
      .isIn(['asc', 'desc'])
      .withMessage('sortOrder must be either asc or desc'),
    
    query('isActive')
      .optional()
      .isIn(['true', 'false'])
      .withMessage('isActive must be either true or false')
  ],

  // Reorder validation
  reorderContent: [
    param('type')
      .isIn(VALID_TYPES)
      .withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}`),
    
    body('items')
      .isArray({ min: 1 })
      .withMessage('Items array is required and must contain at least one item'),
    
    body('items.*.id')
      .isMongoId()
      .withMessage('Each item must have a valid id'),
    
    body('items.*.displayOrder')
      .isInt({ min: 0 })
      .withMessage('Each item must have a valid displayOrder (non-negative integer)')
  ],

  // Bulk create validation
  bulkCreate: [
    param('type')
      .isIn(VALID_TYPES)
      .withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}`),
    
    body('items')
      .isArray({ min: 1 })
      .withMessage('Items array is required and must contain at least one item'),
    
    body('items.*.content')
      .notEmpty()
      .withMessage('Each item must have content')
      .isObject()
      .withMessage('Each item content must be an object'),
    
    body('items.*.displayOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Display order must be a non-negative integer'),
    
    body('items.*.isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean value')
  ],

  // Replace all validation
  replaceAll: [
    param('type')
      .isIn(VALID_TYPES)
      .withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}`),
    
    body('items')
      .isArray({ min: 0 })
      .withMessage('Items must be an array'),
    
    body('items.*.content')
      .notEmpty()
      .withMessage('Each item must have content')
      .isObject()
      .withMessage('Each item content must be an object'),
    
    body('items.*.displayOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Display order must be a non-negative integer'),
    
    body('items.*.isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean value')
  ]
};

module.exports = dynamicContentValidation;
