/**
 * Base Swagger Configuration
 * Contains core API information, servers, and security definitions
 */

module.exports = {
  openapi: "3.0.0",
  info: {
    title: "News Portal API",
    version: "1.0.0",
    description: "A comprehensive News Portal API with user management, role-based access control, and content management",
    contact: {
      name: "API Support",
      email: "support@newsportal.com",
    },
    license: {
      name: "MIT",
      url: "https://opensource.org/licenses/MIT",
    },
  },
  servers: [
    {
      url: "/",
      description: "Current server (auto-detected)",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Enter JWT token",
      },
    },
    responses: {
      UnauthorizedError: {
        description: "Authentication required",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/UnauthorizedError"
            }
          }
        }
      },
      ForbiddenError: {
        description: "Insufficient permissions",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ForbiddenError"
            }
          }
        }
      },
      NotFoundError: {
        description: "Resource not found",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/NotFoundError"
            }
          }
        }
      },
      ValidationError: {
        description: "Validation error",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ValidationError"
            }
          }
        }
      },
      RateLimitError: {
        description: "Rate limit exceeded",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/RateLimitError"
            }
          }
        }
      }
    },
  },
};