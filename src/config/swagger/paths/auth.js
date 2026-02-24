/**
 * Authentication API Paths
 * Contains all authentication and user management related endpoints
 */

module.exports = {
  "/api/auth/register": {
    post: {
      tags: ["Authentication"],
      summary: "Register a new user",
      description: "Register a new user account. Users are automatically active, while other roles require admin approval.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/UserRegistration",
            },
          },
        },
      },
      responses: {
        201: {
          description: "User registered successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/AuthResponse",
              },
            },
          },
        },
        400: {
          description: "Validation error or user already exists",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
        429: {
          description: "Too many registration attempts",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/login": {
    post: {
      tags: ["Authentication"],
      summary: "Login user",
      description: "Authenticate user and receive JWT token",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/UserLogin",
            },
          },
        },
      },
      responses: {
        200: {
          description: "Login successful",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/AuthResponse",
              },
            },
          },
        },
        401: {
          description: "Invalid credentials or account issues",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
        429: {
          description: "Too many login attempts",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/logout": {
    post: {
      tags: ["Authentication"],
      summary: "Logout user",
      description: "Logout user (client-side token invalidation)",
      responses: {
        200: {
          description: "Logout successful",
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
                    example: "Logged out successfully",
                  },
                },
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/me": {
    get: {
      tags: ["Authentication"],
      summary: "Get current user",
      description: "Get current authenticated user information",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "User data retrieved",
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
                    example: "User data retrieved successfully",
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
        401: {
          description: "Unauthorized - Invalid or missing token",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/profile": {
    get: {
      tags: ["Authentication"],
      summary: "Get user profile",
      description: "Get detailed user profile information",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Profile retrieved",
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
                    example: "Profile retrieved successfully",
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
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
    put: {
      tags: ["Authentication"],
      summary: "Update user profile",
      description: "Update user profile information",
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
              properties: {
                name: {
                  type: "string",
                  example: "John Doe Updated",
                },
                phone: {
                  type: "string",
                  example: "+1234567890",
                },
                bio: {
                  type: "string",
                  example: "Updated bio",
                },
                profileImage: {
                  type: "string",
                  example: "https://example.com/new-avatar.jpg",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Profile updated successfully",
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
                    example: "Profile updated successfully",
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
          description: "Validation error",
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
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/change-password": {
    put: {
      tags: ["Authentication"],
      summary: "Change password",
      description: "Change user password",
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
              required: [
                "currentPassword",
                "newPassword",
                "confirmNewPassword",
              ],
              properties: {
                currentPassword: {
                  type: "string",
                  example: "OldPassword@123",
                },
                newPassword: {
                  type: "string",
                  pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)",
                  example: "NewPassword@123",
                },
                confirmNewPassword: {
                  type: "string",
                  example: "NewPassword@123",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Password changed successfully",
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
                    example: "Password changed successfully",
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Validation error or incorrect current password",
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
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/delete-account": {
    delete: {
      tags: ["Authentication"],
      summary: "Delete user account",
      description: "Delete current user account (soft delete)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Account deleted successfully",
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
                    example: "Account deleted successfully",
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
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/forgot-password": {
    post: {
      tags: ["Authentication"],
      summary: "Forgot password",
      description: "Generate password reset token for user (no email sent - token returned in response)",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["email"],
              properties: {
                email: {
                  type: "string",
                  format: "email",
                  example: "user@example.com",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Password reset token generated successfully",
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
                    example: "Password reset token generated successfully",
                  },
                  data: {
                    type: "object",
                    properties: {
                      resetToken: {
                        type: "string",
                        example: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6",
                      },
                      expiresIn: {
                        type: "string",
                        example: "15 minutes",
                      },
                      instructions: {
                        type: "string",
                        example: "Use this token with the reset password endpoint to change your password",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "User not found or account issue",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
        429: {
          description: "Too many requests",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/reset-password": {
    post: {
      tags: ["Authentication"],
      summary: "Reset password",
      description: "Reset user password using reset token",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["token", "newPassword", "confirmPassword"],
              properties: {
                token: {
                  type: "string",
                  example: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6",
                },
                newPassword: {
                  type: "string",
                  pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)",
                  example: "NewPassword@123",
                },
                confirmPassword: {
                  type: "string",
                  example: "NewPassword@123",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Password reset successful",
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
                    example: "Password reset successful. You can now login with your new password.",
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Invalid token, validation error, or account issue",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
        429: {
          description: "Too many requests",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },

  "/api/auth/verify-reset-token": {
    post: {
      tags: ["Authentication"],
      summary: "Verify reset token",
      description: "Verify if password reset token is valid and get token information",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["token"],
              properties: {
                token: {
                  type: "string",
                  example: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Reset token is valid",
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
                    example: "Reset token is valid",
                  },
                  data: {
                    type: "object",
                    properties: {
                      valid: {
                        type: "boolean",
                        example: true,
                      },
                      email: {
                        type: "string",
                        example: "user@example.com",
                      },
                      expiresAt: {
                        type: "string",
                        format: "date-time",
                      },
                      timeRemaining: {
                        type: "string",
                        example: "12 minutes",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Invalid or expired token",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
      },
    },
  },
};