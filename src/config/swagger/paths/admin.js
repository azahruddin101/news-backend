/**
 * Admin API Paths
 * Contains all administrative endpoints for user management and dashboard statistics
 */

module.exports = {
  "/api/admin/dashboard/stats": {
    get: {
      tags: ["Admin"],
      summary: "Get dashboard statistics",
      description: "Get admin dashboard statistics (Admin only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Dashboard statistics",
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
                    example: "Dashboard stats retrieved successfully",
                  },
                  data: {
                    type: "object",
                    properties: {
                      stats: {
                        type: "object",
                        properties: {
                          totalUsers: {
                            type: "integer",
                            example: 100,
                          },
                          activeUsers: {
                            type: "integer",
                            example: 85,
                          },
                          pendingUsers: {
                            type: "integer",
                            example: 10,
                          },
                          disabledUsers: {
                            type: "integer",
                            example: 5,
                          },
                          usersByRole: {
                            type: "object",
                            properties: {
                              USER: {
                                type: "integer",
                                example: 70,
                              },
                              REPORTER: {
                                type: "integer",
                                example: 15,
                              },
                              EDITOR: {
                                type: "integer",
                                example: 8,
                              },
                              MODERATOR: {
                                type: "integer",
                                example: 5,
                              },
                              ADMIN: {
                                type: "integer",
                                example: 2,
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

  "/api/admin/users": {
    get: {
      tags: ["Admin"],
      summary: "Get all users",
      description: "Get paginated list of all users with optional filtering (Admin only)",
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
          description: "Number of users per page",
          schema: {
            type: "integer",
            default: 10,
            minimum: 1,
            maximum: 100,
          },
        },
        {
          name: "role",
          in: "query",
          description: "Filter by user role",
          schema: {
            type: "string",
            enum: ["USER", "REPORTER", "EDITOR", "MODERATOR", "ADMIN"],
          },
        },
        {
          name: "status",
          in: "query",
          description: "Filter by user status",
          schema: {
            type: "string",
            enum: ["active", "pending", "disabled"],
          },
        },
        {
          name: "search",
          in: "query",
          description: "Search by name or email",
          schema: {
            type: "string",
            minLength: 2,
            maxLength: 50,
          },
        },
      ],
      responses: {
        200: {
          description: "Users retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PaginatedUsers",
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

  "/api/admin/users/pending": {
    get: {
      tags: ["Admin"],
      summary: "Get pending user accounts",
      description: "Get all pending user accounts awaiting approval (Admin only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Pending accounts retrieved",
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
                    example: "Pending accounts retrieved successfully",
                  },
                  data: {
                    type: "object",
                    properties: {
                      users: {
                        type: "array",
                        items: {
                          $ref: "#/components/schemas/User",
                        },
                      },
                      count: {
                        type: "integer",
                        example: 5,
                      },
                    },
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

  "/api/admin/users/{id}": {
    get: {
      tags: ["Admin"],
      summary: "Get user by ID",
      description: "Get detailed information about a specific user (Admin only)",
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
          description: "User ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      responses: {
        200: {
          description: "User retrieved successfully",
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
                    example: "User retrieved successfully",
                  },
                  data: {
                    type: "object",
                    properties: {
                      user: {
                        $ref: "#/components/schemas/User",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "User not found",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NotFoundError",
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

  "/api/admin/users/{id}/approve": {
    post: {
      tags: ["Admin"],
      summary: "Approve pending user account",
      description: "Approve a pending user account (Admin only)",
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
          description: "User ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      responses: {
        200: {
          description: "Account approved successfully",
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
                    example: "Account approved successfully",
                  },
                  data: {
                    type: "object",
                    properties: {
                      user: {
                        $ref: "#/components/schemas/User",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "User not found or not pending approval",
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

  "/api/admin/users/{id}/reject": {
    post: {
      tags: ["Admin"],
      summary: "Reject pending user account",
      description: "Reject and delete a pending user account (Admin only)",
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
          description: "User ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                reason: {
                  type: "string",
                  maxLength: 200,
                  example: "Account rejected due to policy violation",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Account rejected successfully",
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
                    example: "Account rejected and removed",
                  },
                  data: {
                    type: "object",
                    properties: {
                      reason: {
                        type: "string",
                        example: "Account rejected due to policy violation",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "User not found or not pending approval",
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

  "/api/admin/users/{id}/disable": {
    post: {
      tags: ["Admin"],
      summary: "Disable user account",
      description: "Disable an active user account (Admin only)",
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
          description: "User ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                reason: {
                  type: "string",
                  maxLength: 200,
                  example: "Account disabled due to policy violation",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Account disabled successfully",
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
                    example: "Account disabled successfully",
                  },
                  data: {
                    type: "object",
                    properties: {
                      user: {
                        $ref: "#/components/schemas/User",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "User not found or cannot disable admin account",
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

  "/api/admin/users/{id}/enable": {
    post: {
      tags: ["Admin"],
      summary: "Enable disabled user account",
      description: "Re-enable a disabled user account (Admin only)",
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
          description: "User ID",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
            example: "64f5a8b8c2e4f7a2c8d9e1b2",
          },
        },
      ],
      responses: {
        200: {
          description: "Account enabled successfully",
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
                    example: "Account enabled successfully",
                  },
                  data: {
                    type: "object",
                    properties: {
                      user: {
                        $ref: "#/components/schemas/User",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "User not found or not disabled",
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

  "/api/admin/create-admin": {
    post: {
      tags: ["Admin"],
      summary: "Create new admin account",
      description: "Create a new admin account (Existing Admin only)",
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
              required: ["name", "email", "password"],
              properties: {
                name: {
                  type: "string",
                  minLength: 2,
                  maxLength: 50,
                  example: "Admin User",
                },
                email: {
                  type: "string",
                  format: "email",
                  example: "admin@example.com",
                },
                password: {
                  type: "string",
                  minLength: 8,
                  pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])",
                  example: "AdminPass123!",
                },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "Admin account created successfully",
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
                    example: "Admin account created successfully",
                  },
                  data: {
                    type: "object",
                    properties: {
                      admin: {
                        $ref: "#/components/schemas/User",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Validation error or admin already exists",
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
};