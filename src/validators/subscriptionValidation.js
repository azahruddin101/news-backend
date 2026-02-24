const Joi = require('joi');

// Validation schemas for subscription endpoints

const upgradeSubscriptionSchema = Joi.object({
  planId: Joi.string()
    .valid('premium_monthly', 'premium_yearly', 'enterprise')
    .required()
    .messages({
      'any.required': 'Plan ID is required',
      'any.only': 'Plan ID must be one of: premium_monthly, premium_yearly, enterprise'
    }),
  paymentDetails: Joi.object({
    paymentId: Joi.string()
      .optional()
      .messages({
        'string.base': 'Payment ID must be a string'
      }),
    paymentMethod: Joi.string()
      .valid('card', 'upi', 'netbanking', 'wallet')
      .optional()
      .messages({
        'any.only': 'Payment method must be one of: card, upi, netbanking, wallet'
      }),
    transactionId: Joi.string()
      .optional()
      .messages({
        'string.base': 'Transaction ID must be a string'
      }),
    amount: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.base': 'Amount must be a number',
        'number.min': 'Amount must be non-negative'
      })
  }).optional()
});

const downgradeSubscriptionSchema = Joi.object({
  reason: Joi.string()
    .max(200)
    .optional()
    .messages({
      'string.base': 'Reason must be a string',
      'string.max': 'Reason cannot exceed 200 characters'
    })
});

const cancelSubscriptionSchema = Joi.object({
  reason: Joi.string()
    .max(200)
    .required()
    .messages({
      'any.required': 'Cancellation reason is required',
      'string.base': 'Reason must be a string',
      'string.max': 'Reason cannot exceed 200 characters'
    })
});

const renewSubscriptionSchema = Joi.object({
  planId: Joi.string()
    .valid('premium_monthly', 'premium_yearly', 'enterprise')
    .required()
    .messages({
      'any.required': 'Plan ID is required',
      'any.only': 'Plan ID must be one of: premium_monthly, premium_yearly, enterprise'
    }),
  paymentDetails: Joi.object({
    paymentId: Joi.string()
      .required()
      .messages({
        'any.required': 'Payment ID is required for renewal',
        'string.base': 'Payment ID must be a string'
      }),
    paymentMethod: Joi.string()
      .valid('card', 'upi', 'netbanking', 'wallet')
      .optional()
      .messages({
        'any.only': 'Payment method must be one of: card, upi, netbanking, wallet'
      }),
    transactionId: Joi.string()
      .optional()
      .messages({
        'string.base': 'Transaction ID must be a string'
      }),
    amount: Joi.number()
      .min(0)
      .required()
      .messages({
        'any.required': 'Amount is required for renewal',
        'number.base': 'Amount must be a number',
        'number.min': 'Amount must be non-negative'
      })
  }).required()
});

const subscriptionHistoryQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .optional()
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
    .optional()
    .default(10)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 50'
    })
});

const validateContentAccessSchema = Joi.object({
  contentType: Joi.string()
    .valid('free', 'premium')
    .optional()
    .default('premium')
    .messages({
      'any.only': 'Content type must be either free or premium'
    })
});

const subscriptionAnalyticsQuerySchema = Joi.object({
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
    })
});

// Admin-specific validation schemas

const adminUpgradeSubscriptionSchema = Joi.object({
  planId: Joi.string()
    .valid('premium_monthly', 'premium_yearly', 'enterprise')
    .required()
    .messages({
      'any.required': 'Plan ID is required',
      'any.only': 'Plan ID must be one of: premium_monthly, premium_yearly, enterprise'
    }),
  reason: Joi.string()
    .max(200)
    .optional()
    .messages({
      'string.base': 'Reason must be a string',
      'string.max': 'Reason cannot exceed 200 characters'
    })
});

const adminDowngradeSubscriptionSchema = Joi.object({
  reason: Joi.string()
    .max(200)
    .required()
    .messages({
      'any.required': 'Reason is required for admin downgrade',
      'string.base': 'Reason must be a string',
      'string.max': 'Reason cannot exceed 200 characters'
    })
});

const userIdParamSchema = Joi.object({
  userId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'any.required': 'User ID is required',
      'string.pattern.base': 'User ID must be a valid MongoDB ObjectId'
    })
});

const planIdParamSchema = Joi.object({
  planId: Joi.string()
    .valid('basic', 'premium_monthly', 'premium_yearly', 'enterprise')
    .required()
    .messages({
      'any.required': 'Plan ID is required',
      'any.only': 'Plan ID must be one of: basic, premium_monthly, premium_yearly, enterprise'
    })
});

// Validation middleware wrapper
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

module.exports = {
  // Validation middleware
  validate,
  
  // User subscription schemas
  upgradeSubscriptionSchema,
  downgradeSubscriptionSchema,
  cancelSubscriptionSchema,
  renewSubscriptionSchema,
  subscriptionHistoryQuerySchema,
  validateContentAccessSchema,
  
  // Admin schemas
  subscriptionAnalyticsQuerySchema,
  adminUpgradeSubscriptionSchema,
  adminDowngradeSubscriptionSchema,
  
  // Parameter schemas
  userIdParamSchema,
  planIdParamSchema
};