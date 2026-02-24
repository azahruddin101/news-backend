const { body, param, query, validationResult } = require('express-validator');

/**
 * Validation middleware for field updates
 */
const validateFieldUpdate = [
  param('id')
    .isMongoId()
    .withMessage('Invalid news article ID'),
  
  body('field')
    .isIn(['title', 'description'])
    .withMessage('Field must be either "title" or "description"'),
  
  body('value')
    .notEmpty()
    .withMessage('Value is required')
    .isString()
    .withMessage('Value must be a string')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Value cannot be empty'),
  
  body('value')
    .if(body('field').equals('title'))
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),
  
  body('value')
    .if(body('field').equals('description'))
    .isLength({ max: 10000 })
    .withMessage('Description cannot exceed 10000 characters'),

  // Check for potential HTML/script injection
  body('value')
    .custom((value) => {
      const htmlPattern = /<[^>]*>/g;
      const scriptPattern = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
      
      if (scriptPattern.test(value)) {
        throw new Error('Script tags are not allowed');
      }
      
      // Allow basic HTML tags for description field only
      if (htmlPattern.test(value)) {
        const allowedTags = ['<p>', '</p>', '<br>', '<strong>', '</strong>', '<em>', '</em>'];
        const cleanValue = value.replace(/<[^>]*>/g, (match) => {
          return allowedTags.includes(match.toLowerCase()) ? match : '';
        });
        
        if (cleanValue !== value) {
          throw new Error('Only basic HTML tags (p, br, strong, em) are allowed');
        }
      }
      
      return true;
    }),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
        error: 'VALIDATION_ERROR'
      });
    }
    next();
  }
];

/**
 * Validation middleware for AI suggestion requests
 */
const validateAISuggestionRequest = [
  param('id')
    .isMongoId()
    .withMessage('Invalid news article ID'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
        error: 'VALIDATION_ERROR'
      });
    }
    next();
  }
];

/**
 * Validation middleware for clearing AI suggestions
 */
const validateClearAISuggestions = [
  param('id')
    .isMongoId()
    .withMessage('Invalid news article ID'),
  
  query('type')
    .optional()
    .isIn(['title', 'description', 'all'])
    .withMessage('Type must be one of: title, description, all'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
        error: 'VALIDATION_ERROR'
      });
    }
    next();
  }
];

/**
 * Validation middleware for status transition requests
 */
const validateStatusTransition = [
  param('id')
    .isMongoId()
    .withMessage('Invalid news article ID'),
  
  body('status')
    .isIn(['SUBMITTED', 'AI_ENHANCING', 'ENHANCED', 'FACT_CHECKED', 'APPROVED', 'REJECTED_FACT', 'REJECTED_EDIT', 'published'])
    .withMessage('Invalid status value'),
  
  body('reason')
    .if(body('status').matches(/REJECTED/))
    .notEmpty()
    .withMessage('Rejection reason is required for rejected status')
    .isLength({ max: 500 })
    .withMessage('Rejection reason cannot exceed 500 characters'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
        error: 'VALIDATION_ERROR'
      });
    }
    next();
  }
];

/**
 * Validation middleware for news creation with AI workflow
 */
const validateNewsCreationAI = [
  body('title')
    .notEmpty()
    .withMessage('Title is required')
    .isString()
    .withMessage('Title must be a string')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  
  body('description')
    .notEmpty()
    .withMessage('Description is required')
    .isString()
    .withMessage('Description must be a string')
    .trim()
    .isLength({ min: 50, max: 10000 })
    .withMessage('Description must be between 50 and 10000 characters'),
  
  body('category')
    .isMongoId()
    .withMessage('Valid category ID is required'),
  
  body('language')
    .optional()
    .isIn(['Hindi', 'English', 'Punjabi', 'Urdu', 'Bengali'])
    .withMessage('Language must be one of: Hindi, English, Punjabi, Urdu, Bengali'),
  
  body('accessType')
    .optional()
    .isIn(['free', 'premium'])
    .withMessage('Access type must be either free or premium'),

  // Validate rawContent if provided
  body('rawContent')
    .optional()
    .isString()
    .withMessage('Raw content must be a string')
    .isLength({ max: 15000 })
    .withMessage('Raw content cannot exceed 15000 characters'),

  // Content quality checks
  body('title')
    .custom((value) => {
      // Check for clickbait patterns
      const clickbaitPatterns = [
        /you won't believe/i,
        /shocking/i,
        /doctors hate/i,
        /this one trick/i,
        /number \d+ will shock you/i
      ];
      
      const hasClickbait = clickbaitPatterns.some(pattern => pattern.test(value));
      if (hasClickbait) {
        throw new Error('Title appears to be clickbait. Please use a more professional headline.');
      }
      
      return true;
    }),

  body('description')
    .custom((value) => {
      // Check for minimum word count
      const wordCount = value.trim().split(/\s+/).length;
      if (wordCount < 20) {
        throw new Error('Description must contain at least 20 words');
      }
      
      // Check for repeated characters (spam indicator)
      const repeatedPattern = /(.)\1{4,}/g;
      if (repeatedPattern.test(value)) {
        throw new Error('Description contains excessive repeated characters');
      }
      
      return true;
    }),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
        error: 'VALIDATION_ERROR'
      });
    }
    next();
  }
];

/**
 * Validation middleware for pagination parameters
 */
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Page must be a number between 1 and 1000'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be a number between 1 and 100'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
        error: 'VALIDATION_ERROR'
      });
    }
    next();
  }
];

/**
 * Validation middleware for AI workflow status filters
 */
const validateAIStatusFilter = [
  query('statuses')
    .optional()
    .custom((value) => {
      const allowedStatuses = ['SUBMITTED', 'AI_ENHANCING', 'ENHANCED', 'FACT_CHECKED', 'APPROVED', 'REJECTED_FACT', 'REJECTED_EDIT'];
      const statusArray = Array.isArray(value) ? value : [value];
      
      for (const status of statusArray) {
        if (!allowedStatuses.includes(status)) {
          throw new Error(`Invalid status: ${status}. Must be one of: ${allowedStatuses.join(', ')}`);
        }
      }
      
      return true;
    }),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
        error: 'VALIDATION_ERROR'
      });
    }
    next();
  }
];

/**
 * Sanitize input to prevent XSS and injection attacks
 */
const sanitizeInput = (req, res, next) => {
  const sanitizeValue = (value) => {
    if (typeof value === 'string') {
      // Remove potentially dangerous characters
      return value
        .replace(/[<>]/g, '') // Remove angle brackets
        .replace(/javascript:/gi, '') // Remove javascript: protocols
        .replace(/on\w+\s*=/gi, '') // Remove event handlers
        .trim();
    }
    return value;
  };

  // Sanitize body parameters
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      req.body[key] = sanitizeValue(req.body[key]);
    });
  }

  // Sanitize query parameters
  if (req.query) {
    Object.keys(req.query).forEach(key => {
      req.query[key] = sanitizeValue(req.query[key]);
    });
  }

  next();
};

/**
 * Rate limiting for AI operations (stricter than general rate limiting)
 */
const aiRateLimit = (req, res, next) => {
  // This would integrate with your existing rate limiting system
  // For now, we'll add a simple in-memory counter per user
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
      error: 'UNAUTHORIZED'
    });
  }

  // This is a simplified implementation - in production, use Redis
  if (!global.aiRequestCounts) {
    global.aiRequestCounts = new Map();
  }

  const now = Date.now();
  const userKey = `${userId}:${Math.floor(now / (15 * 60 * 1000))}`; // 15-minute window
  const currentCount = global.aiRequestCounts.get(userKey) || 0;

  if (currentCount >= 20) { // Max 20 AI requests per 15 minutes per user
    return res.status(429).json({
      success: false,
      message: 'AI request rate limit exceeded. Please try again later.',
      error: 'AI_RATE_LIMIT_EXCEEDED'
    });
  }

  global.aiRequestCounts.set(userKey, currentCount + 1);
  next();
};

module.exports = {
  validateFieldUpdate,
  validateAISuggestionRequest,
  validateClearAISuggestions,
  validateStatusTransition,
  validateNewsCreationAI,
  validatePagination,
  validateAIStatusFilter,
  sanitizeInput,
  aiRateLimit
};