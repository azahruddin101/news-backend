/**
 * Common Swagger Schemas
 * Contains shared response patterns, error schemas, and common data structures
 */

module.exports = {
  Error: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Error message",
      },
      errors: {
        type: "array",
        items: {
          type: "object",
          properties: {
            field: {
              type: "string",
              example: "email",
            },
            message: {
              type: "string",
              example: "Email is required",
            },
          },
        },
      },
    },
  },

  ErrorResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Error message",
      },
      error: {
        type: "string",
        example: "ERROR_CODE",
      },
      details: {
        type: "string",
        description: "Additional error details (optional)",
      },
    },
  },

  SuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Operation completed successfully",
      },
      data: {
        type: "object",
        description: "Response data varies by endpoint",
      },
    },
  },

  ValidationError: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Validation failed",
      },
      errors: {
        type: "array",
        items: {
          type: "object",
          properties: {
            field: {
              type: "string",
              example: "email",
            },
            message: {
              type: "string",
              example: "Please provide a valid email address",
            },
            value: {
              type: "string",
              example: "invalid-email",
            },
          },
        },
      },
    },
  },

  UnauthorizedError: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Access denied. Please provide a valid token.",
      },
      error: {
        type: "string",
        example: "UNAUTHORIZED",
      },
    },
  },

  ForbiddenError: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Insufficient permissions to perform this action.",
      },
      error: {
        type: "string",
        example: "FORBIDDEN",
      },
    },
  },

  NotFoundError: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Resource not found",
      },
      error: {
        type: "string",
        example: "NOT_FOUND",
      },
    },
  },

  PaginationMeta: {
    type: "object",
    properties: {
      currentPage: {
        type: "integer",
        example: 1,
      },
      totalPages: {
        type: "integer",
        example: 10,
      },
      totalItems: {
        type: "integer",
        example: 100,
      },
      limit: {
        type: "integer",
        example: 10,
      },
      hasNext: {
        type: "boolean",
        example: true,
      },
      hasPrev: {
        type: "boolean",
        example: false,
      },
    },
  },

  Pagination: {
    type: "object",
    properties: {
      currentPage: {
        type: "integer",
        example: 1,
      },
      totalPages: {
        type: "integer",
        example: 10,
      },
      totalDocs: {
        type: "integer",
        example: 100,
      },
      limit: {
        type: "integer",
        example: 10,
      },
      hasNext: {
        type: "boolean",
        example: true,
      },
      hasPrev: {
        type: "boolean",
        example: false,
      },
    },
  },

  FileUpload: {
    type: "object",
    properties: {
      fieldname: {
        type: "string",
        example: "media",
      },
      originalname: {
        type: "string",
        example: "news-image.jpg",
      },
      encoding: {
        type: "string",
        example: "7bit",
      },
      mimetype: {
        type: "string",
        example: "image/jpeg",
      },
      destination: {
        type: "string",
        example: "./uploads/news/images",
      },
      filename: {
        type: "string",
        example: "image_1640995200000_a1b2c3d4.jpg",
      },
      path: {
        type: "string",
        example: "./uploads/news/images/image_1640995200000_a1b2c3d4.jpg",
      },
      size: {
        type: "integer",
        example: 1024000,
      },
    },
  },

  HealthCheck: {
    type: "object",
    properties: {
      status: {
        type: "string",
        example: "OK",
      },
      timestamp: {
        type: "string",
        format: "date-time",
        example: "2024-01-15T10:30:00.000Z",
      },
      uptime: {
        type: "number",
        example: 3600.5,
        description: "Server uptime in seconds",
      },
      version: {
        type: "string",
        example: "1.0.0",
      },
      environment: {
        type: "string",
        example: "development",
      },
    },
  },
};