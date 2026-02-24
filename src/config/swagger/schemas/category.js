/**
 * Category-related Swagger Schemas
 * Contains all category management related schemas including CRUD operations and analytics
 */

module.exports = {
  Category: {
    type: "object",
    properties: {
      id: {
        type: "string",
        example: "64f5a8b8c2e4f7a2c8d9e1b2",
      },
      name: {
        type: "string",
        example: "Technology",
      },
      slug: {
        type: "string",
        example: "technology",
      },
      description: {
        type: "string",
        example: "Latest technology news and updates",
      },
      icon: {
        type: "string",
        example: "📱",
      },
      color: {
        type: "string",
        example: "#FF5733",
      },
      isActive: {
        type: "boolean",
        example: true,
      },
      displayOrder: {
        type: "number",
        example: 1,
      },
      newsCount: {
        type: "number",
        example: 25,
      },
      createdBy: {
        $ref: "#/components/schemas/User",
      },
      updatedBy: {
        $ref: "#/components/schemas/User",
      },
      createdAt: {
        type: "string",
        format: "date-time",
      },
      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  CategoryCreate: {
    type: "object",
    required: ["name"],
    properties: {
      name: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        example: "Technology",
      },
      description: {
        type: "string",
        maxLength: 200,
        example: "Latest technology news and updates",
      },
      icon: {
        type: "string",
        example: "📱",
      },
      color: {
        type: "string",
        pattern: "^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$",
        example: "#FF5733",
      },
      displayOrder: {
        type: "number",
        minimum: 0,
        example: 1,
      },
      isActive: {
        type: "boolean",
        default: true,
        example: true,
      },
    },
  },

  CategoryUpdate: {
    type: "object",
    properties: {
      name: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        example: "Updated Technology",
      },
      description: {
        type: "string",
        maxLength: 200,
        example: "Updated description for technology category",
      },
      icon: {
        type: "string",
        example: "💻",
      },
      color: {
        type: "string",
        pattern: "^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$",
        example: "#33FF57",
      },
      displayOrder: {
        type: "number",
        minimum: 0,
        example: 2,
      },
      isActive: {
        type: "boolean",
        example: true,
      },
    },
  },

  CategoryResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Category retrieved successfully",
      },
      data: {
        $ref: "#/components/schemas/Category",
      },
    },
  },

  PaginatedCategories: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Categories retrieved successfully",
      },
      data: {
        type: "object",
        properties: {
          docs: {
            type: "array",
            items: {
              $ref: "#/components/schemas/Category",
            },
          },
          totalDocs: {
            type: "integer",
            example: 20,
          },
          limit: {
            type: "integer",
            example: 10,
          },
          page: {
            type: "integer",
            example: 1,
          },
          totalPages: {
            type: "integer",
            example: 2,
          },
          hasNextPage: {
            type: "boolean",
            example: true,
          },
          hasPrevPage: {
            type: "boolean",
            example: false,
          },
        },
      },
    },
  },

  CategoryStats: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Category statistics retrieved successfully",
      },
      data: {
        type: "object",
        properties: {
          total: {
            type: "integer",
            example: 15,
          },
          active: {
            type: "integer",
            example: 12,
          },
          inactive: {
            type: "integer",
            example: 3,
          },
          topCategories: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                  example: "Politics",
                },
                newsCount: {
                  type: "integer",
                  example: 45,
                },
              },
            },
          },
          recentCategories: {
            type: "array",
            items: {
              $ref: "#/components/schemas/Category",
            },
          },
        },
      },
    },
  },
};