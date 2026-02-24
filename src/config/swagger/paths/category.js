/**
 * Category API Paths
 * Contains all category management related endpoints including CRUD operations, search, and statistics
 */

module.exports = {
  "/api/categories": {
    get: {
      tags: ["Categories"],
      summary: "Get all categories",
      description: "Get paginated list of categories with optional filtering",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          name: "page",
          in: "query",
          description: "Page number",
          schema: {
            type: "integer",
            default: 1,
            minimum: 1,
          },
        },
        {
          name: "limit",
          in: "query",
          description: "Number of categories per page",
          schema: {
            type: "integer",
            default: 20,
            minimum: 1,
            maximum: 100,
          },
        },
        {
          name: "isActive",
          in: "query",
          description: "Filter by active status",
          schema: {
            type: "string",
            enum: ["true", "false"],
          },
        },
        {
          name: "search",
          in: "query",
          description: "Search by name or description",
          schema: {
            type: "string",
            minLength: 1,
            maxLength: 100,
          },
        },
        {
          name: "sortBy",
          in: "query",
          description: "Sort by field",
          schema: {
            type: "string",
            enum: [
              "name",
              "createdAt",
              "updatedAt",
              "displayOrder",
              "newsCount",
            ],
            default: "displayOrder",
          },
        },
        {
          name: "sortOrder",
          in: "query",
          description: "Sort order",
          schema: {
            type: "string",
            enum: ["asc", "desc"],
            default: "asc",
          },
        },
      ],
      responses: {
        200: {
          description: "Categories retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PaginatedCategories",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
      },
    },
    post: {
      tags: ["Categories"],
      summary: "Create a new category",
      description: "Create a new category (Admin/Moderator only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CategoryCreate",
            },
          },
        },
      },
      responses: {
        201: {
          description: "Category created successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CategoryResponse",
              },
            },
          },
        },
        400: {
          description: "Validation error or category name already exists",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ValidationError",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
        403: {
          description: "Forbidden - Admin/Moderator access required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
      },
    },
  },

  "/api/categories/active": {
    get: {
      tags: ["Categories"],
      summary: "Get active categories",
      description: "Get all active categories (public endpoint)",
      responses: {
        200: {
          description: "Active categories retrieved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: {
                    type: "boolean",
                    example: true,
                  },
                  message: {
                    type: "string",
                    example: "Active categories retrieved successfully",
                  },
                  data: {
                    type: "array",
                    items: {
                      $ref: "#/components/schemas/Category",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },

  "/api/categories/search": {
    get: {
      tags: ["Categories"],
      summary: "Search categories",
      description: "Search categories by name or description (public endpoint)",
      parameters: [
        {
          name: "q",
          in: "query",
          required: true,
          description: "Search query",
          schema: {
            type: "string",
            minLength: 2,
            maxLength: 100,
            example: "tech",
          },
        },
        {
          name: "limit",
          in: "query",
          description: "Number of results",
          schema: {
            type: "integer",
            default: 10,
            minimum: 1,
            maximum: 50,
          },
        },
      ],
      responses: {
        200: {
          description: "Categories search completed",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: {
                    type: "boolean",
                    example: true,
                  },
                  message: {
                    type: "string",
                    example: "Categories search completed",
                  },
                  data: {
                    type: "array",
                    items: {
                      $ref: "#/components/schemas/Category",
                    },
                  },
                  count: {
                    type: "integer",
                    example: 3,
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Invalid search query",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ValidationError",
              },
            },
          },
        },
      },
    },
  },

  "/api/categories/stats": {
    get: {
      tags: ["Categories"],
      summary: "Get category statistics",
      description: "Get category statistics (Admin/Moderator only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Category statistics retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CategoryStats",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
        403: {
          description: "Forbidden - Admin/Moderator access required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
      },
    },
  },

  "/api/categories/reorder": {
    put: {
      tags: ["Categories"],
      summary: "Reorder categories",
      description: "Reorder categories by display order (Admin/Moderator only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["categories"],
              properties: {
                categories: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      categoryId: {
                        type: "string",
                        example: "64f5a8b8c2e4f7a2c8d9e1b2",
                      },
                      displayOrder: {
                        type: "integer",
                        minimum: 0,
                        example: 1,
                      },
                    },
                    required: ["categoryId", "displayOrder"],
                  },
                  example: [
                    {
                      categoryId: "64f5a8b8c2e4f7a2c8d9e1b2",
                      displayOrder: 1,
                    },
                    {
                      categoryId: "64f5a8b8c2e4f7a2c8d9e1b3",
                      displayOrder: 2,
                    },
                  ],
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Categories reordered successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: {
                    type: "boolean",
                    example: true,
                  },
                  message: {
                    type: "string",
                    example: "Categories reordered successfully",
                  },
                  data: {
                    type: "array",
                    items: {
                      $ref: "#/components/schemas/Category",
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Validation error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ValidationError",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
        403: {
          description: "Forbidden - Admin/Moderator access required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
      },
    },
  },

  "/api/categories/{id}": {
    get: {
      tags: ["Categories"],
      summary: "Get category by ID",
      description: "Get detailed information about a specific category",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "Category ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      responses: {
        200: {
          description: "Category retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CategoryResponse",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
        404: {
          description: "Category not found",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NotFoundError",
              },
            },
          },
        },
      },
    },
    put: {
      tags: ["Categories"],
      summary: "Update a category",
      description: "Update a category (Admin/Moderator only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "Category ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CategoryUpdate",
            },
          },
        },
      },
      responses: {
        200: {
          description: "Category updated successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CategoryResponse",
              },
            },
          },
        },
        400: {
          description: "Validation error or category name already exists",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ValidationError",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
        403: {
          description: "Forbidden - Admin/Moderator access required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
        404: {
          description: "Category not found",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NotFoundError",
              },
            },
          },
        },
      },
    },
    delete: {
      tags: ["Categories"],
      summary: "Delete a category",
      description: "Delete a category (Admin only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "Category ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      responses: {
        200: {
          description: "Category deleted successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: {
                    type: "boolean",
                    example: true,
                  },
                  message: {
                    type: "string",
                    example: "Category deleted successfully",
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Category not found or has existing news articles",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
        403: {
          description: "Forbidden - Admin access required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
      },
    },
  },

  "/api/categories/slug/{slug}": {
    get: {
      tags: ["Categories"],
      summary: "Get category by slug",
      description: "Get category information by slug (public endpoint)",
      parameters: [
        {
          name: "slug",
          in: "path",
          required: true,
          description: "Category slug",
          schema: {
            type: "string",
            pattern: "^[a-z0-9-]+$",
            example: "technology",
          },
        },
      ],
      responses: {
        200: {
          description: "Category retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CategoryResponse",
              },
            },
          },
        },
        404: {
          description: "Category not found",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NotFoundError",
              },
            },
          },
        },
      },
    },
  },

  "/api/categories/{id}/toggle-status": {
    patch: {
      tags: ["Categories"],
      summary: "Toggle category status",
      description: "Toggle category active/inactive status (Admin/Moderator only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "Category ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      responses: {
        200: {
          description: "Category status toggled successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: {
                    type: "boolean",
                    example: true,
                  },
                  message: {
                    type: "string",
                    example: "Category activated successfully",
                  },
                  data: {
                    $ref: "#/components/schemas/Category",
                  },
                },
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
        403: {
          description: "Forbidden - Admin/Moderator access required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
        404: {
          description: "Category not found",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NotFoundError",
              },
            },
          },
        },
      },
    },
  },
};