const { body, param, query, validationResult } = require("express-validator");

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
        value: error.value,
      })),
    });
  }
  next();
};

const createNewsValidation = [
  body("title")
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ min: 10, max: 200 })
    .withMessage("Title must be between 10 and 200 characters")
    .trim(),

  body("description")
    .optional()
    .isLength({ min: 50, max: 10000 })
    .withMessage("Description must be between 50 and 10000 characters")
    .trim(),

  // Rich content blocks validation
  body("content")
    .optional()
    .isArray({ min: 1, max: 50 })
    .withMessage("Content must be an array with 1-50 blocks"),

  body("content.*.type")
    .if(body("content").exists())
    .isIn(["paragraph", "image"])
    .withMessage("Content type must be either paragraph or image"),

  body("content.*.data")
    .if(body("content").exists())
    .notEmpty()
    .withMessage("Content data is required")
    .isLength({ max: 15000 })
    .withMessage("Content data cannot exceed 15000 characters"),

  body("content.*.order")
    .if(body("content").exists())
    .isInt({ min: 1 })
    .withMessage("Content order must be a positive integer"),

  // Custom validation to ensure either description or content is provided
  body()
    .custom((value, { req }) => {
      const hasDescription = req.body.description && req.body.description.trim().length > 0;
      const hasContent = req.body.content && Array.isArray(req.body.content) && req.body.content.length > 0;

      if (!hasDescription && !hasContent) {
        throw new Error("Either description or content blocks must be provided");
      }
      return true;
    }),

  body("category")
    .notEmpty()
    .withMessage("Category is required")
    .isMongoId()
    .withMessage("Invalid category"),

  body("language")
    .optional()
    .isIn(["Hindi", "English", "Punjabi", "Urdu", "Bengali"])
    .withMessage("Invalid language"),

  body("accessType")
    .optional()
    .isIn(["free", "premium"])
    .withMessage("Access type must be either free or premium"),

  body("tags")
    .optional()
    .custom((value) => {
      if (Array.isArray(value)) {
        if (value.length > 10) {
          throw new Error("Maximum 10 tags allowed");
        }
        return value.every(
          (tag) => typeof tag === "string" && tag.trim().length > 0
        );
      }
      if (typeof value === "string") {
        const tags = value.split(",").map((tag) => tag.trim());
        if (tags.length > 10) {
          throw new Error("Maximum 10 tags allowed");
        }
        return tags.every((tag) => tag.length > 0);
      }
      return true;
    })
    .withMessage(
      "Tags must be an array of strings or comma-separated string, maximum 10 tags"
    ),

  body("geotag.district")
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage("District must be between 2 and 50 characters")
    .trim(),

  body("geotag.city")
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage("City must be between 2 and 50 characters")
    .trim(),

  body("geotag.state")
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage("State must be between 2 and 50 characters")
    .trim(),

  body("geotag.coordinates.latitude")
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage("Latitude must be between -90 and 90"),

  body("geotag.coordinates.longitude")
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage("Longitude must be between -180 and 180"),

  body("seo.metaTitle")
    .optional()
    .isLength({ max: 70 })
    .withMessage("Meta title cannot exceed 70 characters")
    .trim(),

  body("seo.metaDescription")
    .optional()
    .isLength({ max: 160 })
    .withMessage("Meta description cannot exceed 160 characters")
    .trim(),

  body("seo.keywords")
    .optional()
    .isArray({ max: 15 })
    .withMessage("Maximum 15 SEO keywords allowed"),

  body("monetization.enableAds")
    .optional()
    .isBoolean()
    .withMessage("Enable ads must be a boolean"),

  body("monetization.sponsoredContent")
    .optional()
    .isBoolean()
    .withMessage("Sponsored content must be a boolean"),

  handleValidationErrors,
];

const updateNewsValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),

  body("title")
    .optional()
    .isLength({ min: 10, max: 200 })
    .withMessage("Title must be between 10 and 200 characters")
    .trim(),

  body("description")
    .optional()
    .isLength({ min: 50, max: 10000 })
    .withMessage("Description must be between 50 and 10000 characters")
    .trim(),

  // Rich content blocks validation for updates
  body("content")
    .optional()
    .isArray({ min: 1, max: 50 })
    .withMessage("Content must be an array with 1-50 blocks"),

  body("content.*.type")
    .if(body("content").exists())
    .isIn(["paragraph", "image"])
    .withMessage("Content type must be either paragraph or image"),

  body("content.*.data")
    .if(body("content").exists())
    .notEmpty()
    .withMessage("Content data is required")
    .isLength({ max: 15000 })
    .withMessage("Content data cannot exceed 15000 characters"),

  body("content.*.order")
    .if(body("content").exists())
    .isInt({ min: 1 })
    .withMessage("Content order must be a positive integer"),

  body("category").optional().isMongoId().withMessage("Invalid category"),

  body("language")
    .optional()
    .isIn(["Hindi", "English", "Punjabi", "Urdu", "Bengali"])
    .withMessage("Invalid language"),

  body("accessType")
    .optional()
    .isIn(["free", "premium"])
    .withMessage("Access type must be either free or premium"),

  body("tags")
    .optional()
    .custom((value) => {
      if (Array.isArray(value)) {
        if (value.length > 10) {
          throw new Error("Maximum 10 tags allowed");
        }
        return value.every(
          (tag) => typeof tag === "string" && tag.trim().length > 0
        );
      }
      if (typeof value === "string") {
        const tags = value.split(",").map((tag) => tag.trim());
        if (tags.length > 10) {
          throw new Error("Maximum 10 tags allowed");
        }
        return tags.every((tag) => tag.length > 0);
      }
      return true;
    })
    .withMessage(
      "Tags must be an array of strings or comma-separated string, maximum 10 tags"
    ),

  body("featured")
    .optional()
    .isBoolean()
    .withMessage("Featured must be a boolean"),

  body("trending")
    .optional()
    .isBoolean()
    .withMessage("Trending must be a boolean"),

  body("breaking")
    .optional()
    .isBoolean()
    .withMessage("Breaking must be a boolean"),

  body("priority")
    .optional()
    .isIn(["low", "normal", "high", "urgent"])
    .withMessage("Priority must be one of: low, normal, high, urgent"),

  handleValidationErrors,
];

const approveRejectValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),

  body("reason")
    .optional()
    .isLength({ min: 10, max: 500 })
    .withMessage("Reason must be between 10 and 500 characters")
    .trim(),

  handleValidationErrors,
];

const queryValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),

  query("category").optional().isMongoId().withMessage("Invalid category"),

  query("language")
    .optional()
    .isIn(["Hindi", "English", "Punjabi", "Urdu", "Bengali"])
    .withMessage("Invalid language"),

  query("status")
    .optional()
    .isIn(["draft", "pending", "published", "rejected"])
    .withMessage("Invalid status"),

  query("accessType")
    .optional()
    .isIn(["free", "premium"])
    .withMessage("Invalid access type"),

  query("featured")
    .optional()
    .isIn(["true", "false"])
    .withMessage("Featured must be true or false"),

  query("trending")
    .optional()
    .isIn(["true", "false"])
    .withMessage("Trending must be true or false"),

  query("breaking")
    .optional()
    .isIn(["true", "false"])
    .withMessage("Breaking must be true or false"),

  query("district")
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage("District must be between 2 and 50 characters")
    .trim(),

  handleValidationErrors,
];

const searchValidation = [
  query("q")
    .notEmpty()
    .withMessage("Search query is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Search query must be between 2 and 100 characters")
    .trim(),

  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be between 1 and 50"),

  query("category").optional().isMongoId().withMessage("Invalid category"),

  query("language")
    .optional()
    .isIn(["Hindi", "English", "Punjabi", "Urdu", "Bengali"])
    .withMessage("Invalid language"),

  query("district")
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage("District must be between 2 and 50 characters")
    .trim(),

  handleValidationErrors,
];

const slugValidation = [
  param("slug")
    .notEmpty()
    .withMessage("Slug is required")
    .isLength({ min: 3, max: 100 })
    .withMessage("Slug must be between 3 and 100 characters")
    .matches(/^[a-z0-9-]+$/)
    .withMessage(
      "Slug must contain only lowercase letters, numbers, and hyphens"
    ),

  handleValidationErrors,
];

const metricsValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),

  body("likes")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Likes must be a non-negative integer"),

  body("shares")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Shares must be a non-negative integer"),

  handleValidationErrors,
];

const mediaValidation = [
  body("media")
    .optional()
    .isArray({ max: 10 })
    .withMessage("Maximum 10 media files allowed"),

  body("media.*.url").optional().isURL().withMessage("Invalid media URL"),

  body("media.*.type")
    .optional()
    .isIn(["image", "video"])
    .withMessage("Media type must be either image or video"),

  body("media.*.caption")
    .optional()
    .isLength({ max: 200 })
    .withMessage("Media caption cannot exceed 200 characters")
    .trim(),

  body("media.*.altText")
    .optional()
    .isLength({ max: 100 })
    .withMessage("Alt text cannot exceed 100 characters")
    .trim(),

  handleValidationErrors,
];

const coordinatesValidation = [
  query("lat")
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage("Latitude must be between -90 and 90"),

  query("lng")
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage("Longitude must be between -180 and 180"),

  query("radius")
    .optional()
    .isInt({ min: 1, max: 500 })
    .withMessage("Radius must be between 1 and 500 kilometers"),

  handleValidationErrors,
];

const enableDisableValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),
  handleValidationErrors,
];

const statusValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),
  handleValidationErrors,
];

const featuredValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),
  body("featured")
    .notEmpty()
    .withMessage("Featured field is required")
    .isBoolean()
    .withMessage("Featured must be a boolean value"),
  handleValidationErrors,
];

const trendingValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),
  body("trending")
    .notEmpty()
    .withMessage("Trending field is required")
    .isBoolean()
    .withMessage("Trending must be a boolean value"),
  handleValidationErrors,
];

const breakingValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),
  body("breaking")
    .notEmpty()
    .withMessage("Breaking field is required")
    .isBoolean()
    .withMessage("Breaking must be a boolean value"),
  handleValidationErrors,
];

const sponsoredValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),
  body("sponsored")
    .notEmpty()
    .withMessage("Sponsored field is required")
    .isBoolean()
    .withMessage("Sponsored must be a boolean value"),
  handleValidationErrors,
];

const priorityValidation = [
  param("id").isMongoId().withMessage("Invalid news ID format"),
  body("priority")
    .notEmpty()
    .withMessage("Priority field is required")
    .isIn(["low", "normal", "high", "urgent"])
    .withMessage("Priority must be one of: low, normal, high, urgent"),
  handleValidationErrors,
];

const contentValidation = [
  body("content")
    .notEmpty()
    .withMessage("Content is required")
    .isArray({ min: 1, max: 50 })
    .withMessage("Content must be an array with 1-50 blocks"),

  body("content.*.type")
    .isIn(["paragraph", "image"])
    .withMessage("Content type must be either paragraph or image"),

  body("content.*.data")
    .notEmpty()
    .withMessage("Content data is required")
    .isLength({ max: 15000 })
    .withMessage("Content data cannot exceed 15000 characters"),

  body("content.*.order")
    .isInt({ min: 1 })
    .withMessage("Content order must be a positive integer"),

  // Custom validation to ensure content blocks have unique, sequential order
  body("content")
    .custom((contentBlocks) => {
      if (!Array.isArray(contentBlocks)) return true;

      const orders = contentBlocks.map(block => block.order);
      const uniqueOrders = [...new Set(orders)];

      if (orders.length !== uniqueOrders.length) {
        throw new Error("Content blocks must have unique order numbers");
      }

      return true;
    }),

  handleValidationErrors,
];

module.exports = {
  createNewsValidation,
  updateNewsValidation,
  approveRejectValidation,
  queryValidation,
  searchValidation,
  slugValidation,
  metricsValidation,
  mediaValidation,
  coordinatesValidation,
  enableDisableValidation,
  statusValidation,
  featuredValidation,
  trendingValidation,
  breakingValidation,
  sponsoredValidation,
  priorityValidation,
  contentValidation,
  handleValidationErrors,
};
