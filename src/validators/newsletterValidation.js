const Joi = require('joi');

const subscribeSchema = Joi.object({
  email: Joi.string()
    .email()
    .trim()
    .lowercase()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'string.empty': 'Email is required'
    }),
  
  source: Joi.string()
    .valid('website', 'mobile_app', 'admin', 'import')
    .default('website')
    .messages({
      'any.only': 'Source must be one of: website, mobile_app, admin, import'
    }),
  
  preferences: Joi.object({
    frequency: Joi.string()
      .valid('daily', 'weekly', 'monthly')
      .default('weekly')
      .messages({
        'any.only': 'Frequency must be one of: daily, weekly, monthly'
      }),
    
    categories: Joi.array()
      .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
      .optional()
      .messages({
        'string.pattern.base': 'Invalid category ID format'
      })
  }).optional()
});

const unsubscribeSchema = Joi.object({
  email: Joi.string()
    .email()
    .trim()
    .lowercase()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'string.empty': 'Email is required'
    })
});

const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessages = error.details.map(detail => detail.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errorMessages
      });
    }

    req.body = value;
    next();
  };
};

module.exports = {
  validate,
  subscribeSchema,
  unsubscribeSchema
};