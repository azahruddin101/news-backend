const Joi = require('joi');

// Common ObjectId validation pattern
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

// ==========================================
// LIKE VALIDATION SCHEMAS
// ==========================================

/**
 * Validation for toggling like on news article
 * No request body needed - all data comes from authentication and URL params
 */
const toggleLikeSchema = Joi.object({});

/**
 * Validation for getting like status and details
 */
const getLikesQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .messages({
      'number.base': 'Page must be a number',
      'number.integer': 'Page must be an integer',
      'number.min': 'Page must be at least 1'
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(50)
    .default(20)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 50'
    }),
  includeUsers: Joi.boolean()
    .default(false)
    .messages({
      'boolean.base': 'includeUsers must be a boolean'
    })
});

// ==========================================
// COMMENT VALIDATION SCHEMAS
// ==========================================

/**
 * Validation for creating a new comment
 */
const createCommentSchema = Joi.object({
  content: Joi.string()
    .trim()
    .min(1)
    .max(1000)
    .required()
    .messages({
      'any.required': 'Comment content is required',
      'string.empty': 'Comment content cannot be empty',
      'string.min': 'Comment must be at least 1 character',
      'string.max': 'Comment cannot exceed 1000 characters'
    }),
  // Optional metadata for analytics
  userAgent: Joi.string()
    .max(500)
    .optional(),
  ipAddress: Joi.string()
    .max(45)
    .optional()
});

/**
 * Validation for updating/editing a comment
 */
const updateCommentSchema = Joi.object({
  content: Joi.string()
    .trim()
    .min(1)
    .max(1000)
    .required()
    .messages({
      'any.required': 'Comment content is required',
      'string.empty': 'Comment content cannot be empty',
      'string.min': 'Comment must be at least 1 character',
      'string.max': 'Comment cannot exceed 1000 characters'
    }),
  reason: Joi.string()
    .trim()
    .max(200)
    .optional()
    .messages({
      'string.max': 'Edit reason cannot exceed 200 characters'
    })
});

/**
 * Validation for creating a reply to a comment
 */
const createReplySchema = Joi.object({
  content: Joi.string()
    .trim()
    .min(1)
    .max(1000)
    .required()
    .messages({
      'any.required': 'Reply content is required',
      'string.empty': 'Reply content cannot be empty',
      'string.min': 'Reply must be at least 1 character',
      'string.max': 'Reply cannot exceed 1000 characters'
    }),
  // Optional metadata for analytics
  userAgent: Joi.string()
    .max(500)
    .optional(),
  ipAddress: Joi.string()
    .max(45)
    .optional()
});

/**
 * Validation for getting comments with pagination and filtering
 */
const getCommentsQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .messages({
      'number.base': 'Page must be a number',
      'number.integer': 'Page must be an integer',
      'number.min': 'Page must be at least 1'
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(50)
    .default(10)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 50'
    }),
  sort: Joi.string()
    .valid('newest', 'oldest', 'popular')
    .default('newest')
    .messages({
      'any.only': 'Sort must be one of: newest, oldest, popular'
    }),
  includeReplies: Joi.boolean()
    .default(false)
    .messages({
      'boolean.base': 'includeReplies must be a boolean'
    }),
  status: Joi.string()
    .valid('active', 'pending', 'approved', 'hidden', 'all')
    .default('active')
    .messages({
      'any.only': 'Status must be one of: active, pending, approved, hidden, all'
    })
});

/**
 * Validation for getting replies to a specific comment
 */
const getRepliesQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(20)
    .default(5),
  sort: Joi.string()
    .valid('newest', 'oldest')
    .default('newest')
});

/**
 * Validation for comment moderation actions
 */
const moderateCommentSchema = Joi.object({
  action: Joi.string()
    .valid('approve', 'hide', 'delete')
    .required()
    .messages({
      'any.required': 'Moderation action is required',
      'any.only': 'Action must be one of: approve, hide, delete'
    }),
  reason: Joi.string()
    .trim()
    .max(300)
    .required()
    .messages({
      'any.required': 'Moderation reason is required',
      'string.max': 'Moderation reason cannot exceed 300 characters'
    })
});

/**
 * Validation for reporting a comment
 */
const reportCommentSchema = Joi.object({
  reason: Joi.string()
    .valid(
      'spam',
      'harassment',
      'hate_speech',
      'inappropriate_content',
      'misinformation',
      'off_topic',
      'other'
    )
    .required()
    .messages({
      'any.required': 'Report reason is required',
      'any.only': 'Invalid report reason'
    }),
  details: Joi.string()
    .trim()
    .min(10)
    .max(500)
    .optional()
    .messages({
      'string.min': 'Report details must be at least 10 characters',
      'string.max': 'Report details cannot exceed 500 characters'
    })
});

// ==========================================
// PARAMETER VALIDATION SCHEMAS
// ==========================================

/**
 * Validation for news ID parameter
 */
const newsIdParamSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .required()
    .messages({
      'any.required': 'News ID is required',
      'string.pattern.base': 'News ID must be a valid MongoDB ObjectId'
    })
});

/**
 * Validation for comment ID parameter
 */
const commentIdParamSchema = Joi.object({
  commentId: Joi.string()
    .pattern(objectIdPattern)
    .required()
    .messages({
      'any.required': 'Comment ID is required',
      'string.pattern.base': 'Comment ID must be a valid MongoDB ObjectId'
    })
});

/**
 * Validation for combined news and comment ID parameters
 */
const newsCommentParamSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .required()
    .messages({
      'any.required': 'News ID is required',
      'string.pattern.base': 'News ID must be a valid MongoDB ObjectId'
    }),
  commentId: Joi.string()
    .pattern(objectIdPattern)
    .required()
    .messages({
      'any.required': 'Comment ID is required',
      'string.pattern.base': 'Comment ID must be a valid MongoDB ObjectId'
    })
});

// ==========================================
// ANALYTICS VALIDATION SCHEMAS
// ==========================================

/**
 * Validation for engagement analytics queries
 */
const engagementAnalyticsQuerySchema = Joi.object({
  startDate: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Start date must be a valid date',
      'date.format': 'Start date must be in ISO format'
    }),
  endDate: Joi.date()
    .iso()
    .min(Joi.ref('startDate'))
    .optional()
    .messages({
      'date.base': 'End date must be a valid date',
      'date.format': 'End date must be in ISO format',
      'date.min': 'End date must be after start date'
    }),
  groupBy: Joi.string()
    .valid('day', 'week', 'month')
    .default('day')
    .messages({
      'any.only': 'Group by must be one of: day, week, month'
    })
});

// ==========================================
// VALIDATION MIDDLEWARE WRAPPER
// ==========================================

/**
 * Generic validation middleware wrapper
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const data = property === 'params' ? req.params : 
                  property === 'query' ? req.query : req.body;
    
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    });

    if (error) {
      const errorDetails = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation error',
        error: 'VALIDATION_ERROR',
        details: errorDetails
      });
    }

    // Update the request object with validated data
    if (property === 'params') {
      req.params = value;
    } else if (property === 'query') {
      req.query = value;
    } else {
      req.body = value;
    }

    next();
  };
};

// ==========================================
// RATE LIMITING SCHEMAS
// ==========================================

/**
 * Rate limiting configuration for engagement endpoints
 */
const rateLimitConfig = {
  like: {
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 likes per minute
    message: {
      success: false,
      message: 'Too many like requests, please try again later',
      error: 'RATE_LIMIT_EXCEEDED'
    }
  },
  comment: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 30, // 30 comments per hour
    message: {
      success: false,
      message: 'Too many comment requests, please try again later',
      error: 'RATE_LIMIT_EXCEEDED'
    }
  },
  report: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // 5 reports per hour
    message: {
      success: false,
      message: 'Too many report requests, please try again later',
      error: 'RATE_LIMIT_EXCEEDED'
    }
  }
};

module.exports = {
  // Validation middleware
  validate,
  
  // Like schemas
  toggleLikeSchema,
  getLikesQuerySchema,
  
  // Comment schemas
  createCommentSchema,
  updateCommentSchema,
  createReplySchema,
  getCommentsQuerySchema,
  getRepliesQuerySchema,
  moderateCommentSchema,
  reportCommentSchema,
  
  // Parameter schemas
  newsIdParamSchema,
  commentIdParamSchema,
  newsCommentParamSchema,
  
  // Analytics schemas
  engagementAnalyticsQuerySchema,
  
  // Rate limiting configuration
  rateLimitConfig
};