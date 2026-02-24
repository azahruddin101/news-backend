const { body, param, query, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
        value: error.value,
      })),
    });
  }
  next();
};

// Validation for fact verification request
const verifyFactValidation = [
  body('text')
    .notEmpty()
    .withMessage('Text to fact-check is required')
    .isLength({ min: 10, max: 5000 })
    .withMessage('Text must be between 10 and 5000 characters')
    .trim()
    .customSanitizer((value) => {
      // Remove excessive whitespace and normalize
      return value.replace(/\s+/g, ' ').trim();
    }),

  body('language')
    .optional()
    .isIn(['en', 'hi'])
    .withMessage('Language must be either "en" (English) or "hi" (Hindi)')
    .toLowerCase(),

  body('newsId')
    .optional()
    .isMongoId()
    .withMessage('NewsId must be a valid MongoDB ObjectId'),

  handleValidationErrors
];

// Validation for fact-check ID parameter
const factCheckIdValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid fact-check ID format'),

  handleValidationErrors
];

// Validation for search query
const searchFactChecksValidation = [
  query('q')
    .notEmpty()
    .withMessage('Search query is required')
    .isLength({ min: 3, max: 200 })
    .withMessage('Search query must be between 3 and 200 characters')
    .trim(),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
    .toInt(),

  query('language')
    .optional()
    .isIn(['en', 'hi'])
    .withMessage('Language must be either "en" or "hi"')
    .toLowerCase(),

  handleValidationErrors
];

// Validation for getting public fact-checks
const publicFactChecksValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
    .toInt(),

  query('verificationResult')
    .optional()
    .isIn(['TRUE', 'FALSE', 'NEEDS_REVIEW', 'PARTIALLY_TRUE', 'UNVERIFIABLE', 'MISLEADING'])
    .withMessage('Invalid verification result'),

  query('language')
    .optional()
    .isIn(['en', 'hi'])
    .withMessage('Language must be either "en" or "hi"')
    .toLowerCase(),

  handleValidationErrors
];

// Validation for user's fact-checks
const myFactChecksValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
    .toInt(),

  query('status')
    .optional()
    .isIn(['pending', 'processing', 'verified', 'failed'])
    .withMessage('Invalid status'),

  handleValidationErrors
];

// Validation for fact-check statistics
const factCheckStatsValidation = [
  query('language')
    .optional()
    .isIn(['en', 'hi'])
    .withMessage('Language must be either "en" or "hi"')
    .toLowerCase(),

  query('dateFrom')
    .optional()
    .isISO8601()
    .withMessage('dateFrom must be a valid ISO 8601 date')
    .toDate(),

  query('dateTo')
    .optional()
    .isISO8601()
    .withMessage('dateTo must be a valid ISO 8601 date')
    .toDate()
    .custom((value, { req }) => {
      if (req.query.dateFrom && new Date(req.query.dateFrom) > value) {
        throw new Error('dateTo must be after dateFrom');
      }
      return true;
    }),

  handleValidationErrors
];

// Validation for fact-check moderation
const moderateFactCheckValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid fact-check ID format'),

  body('status')
    .notEmpty()
    .withMessage('Moderation status is required')
    .isIn(['unmoderated', 'approved', 'flagged', 'hidden'])
    .withMessage('Invalid moderation status'),

  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Moderation notes cannot exceed 1000 characters')
    .trim(),

  body('isPublic')
    .optional()
    .isBoolean()
    .withMessage('isPublic must be a boolean value')
    .toBoolean(),

  handleValidationErrors
];

// Validation for cleanup query
const cleanupValidation = [
  query('daysOld')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('daysOld must be between 1 and 365')
    .toInt(),

  handleValidationErrors
];

// Custom validation for text content safety
const validateTextContent = (req, res, next) => {
  const { text } = req.body;
  
  if (!text) {
    return next();
  }

  // Check for potentially harmful content patterns
  const suspiciousPatterns = [
    /\b(hack|exploit|vulnerability)\b/i,
    /\b(password|credit card|ssn)\b/i,
    /<script|javascript:|data:/i,
    /\b(kill|murder|bomb|terrorist)\b/i
  ];

  const containsSuspiciousContent = suspiciousPatterns.some(pattern => 
    pattern.test(text)
  );

  if (containsSuspiciousContent) {
    return res.status(400).json({
      success: false,
      message: 'Content contains potentially harmful or inappropriate material',
      error: 'CONTENT_REJECTED'
    });
  }

  // Check for excessive special characters (potential spam)
  // Include Hindi/Devanagari characters as valid, not special characters
  const specialCharCount = (text.match(/[^a-zA-Z0-9\s\u0900-\u097F]/g) || []).length;
  const specialCharRatio = specialCharCount / text.length;

  if (specialCharRatio > 0.3) {
    return res.status(400).json({
      success: false,
      message: 'Content contains too many special characters',
      error: 'CONTENT_REJECTED'
    });
  }

  next();
};

// Rate limiting configuration for fact-check endpoints
const rateLimitConfig = {
  verify: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 verifications per 15 minutes per IP
    message: {
      success: false,
      message: 'Too many fact-check requests. Please try again later.',
      error: 'RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
  },
  
  search: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 30, // 30 searches per 5 minutes per IP
    message: {
      success: false,
      message: 'Too many search requests. Please try again later.',
      error: 'SEARCH_RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
  },

  share: {
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 20, // 20 shares per minute per IP
    message: {
      success: false,
      message: 'Too many share requests. Please try again later.',
      error: 'SHARE_RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
  }
};

// Validation middleware for checking supported languages
const validateLanguageSupport = (req, res, next) => {
  const { language = 'en' } = req.body.language ? req.body : req.query;
  
  const supportedLanguages = ['en', 'hi'];
  
  if (language && !supportedLanguages.includes(language)) {
    return res.status(400).json({
      success: false,
      message: `Language '${language}' is not supported. Supported languages: ${supportedLanguages.join(', ')}`,
      error: 'UNSUPPORTED_LANGUAGE',
      data: {
        supportedLanguages,
        requestedLanguage: language
      }
    });
  }

  next();
};

// Validation for pagination parameters
const validatePagination = (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;
  
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);

  if (isNaN(pageNum) || pageNum < 1) {
    return res.status(400).json({
      success: false,
      message: 'Page must be a positive integer',
      error: 'INVALID_PAGINATION'
    });
  }

  if (isNaN(limitNum) || limitNum < 1 || limitNum > 50) {
    return res.status(400).json({
      success: false,
      message: 'Limit must be between 1 and 50',
      error: 'INVALID_PAGINATION'
    });
  }

  req.query.page = pageNum;
  req.query.limit = limitNum;

  next();
};

module.exports = {
  verifyFactValidation,
  factCheckIdValidation,
  searchFactChecksValidation,
  publicFactChecksValidation,
  myFactChecksValidation,
  factCheckStatsValidation,
  moderateFactCheckValidation,
  cleanupValidation,
  validateTextContent,
  validateLanguageSupport,
  validatePagination,
  rateLimitConfig,
  handleValidationErrors
};