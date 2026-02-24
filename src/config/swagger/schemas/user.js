/**
 * User-related Swagger Schemas
 * Contains all user management related schemas including authentication
 */

module.exports = {
  User: {
    type: "object",
    properties: {
      id: {
        type: "string",
        example: "64f5a8b8c2e4f7a2c8d9e1b2",
      },
      name: {
        type: "string",
        example: "John Doe",
      },
      email: {
        type: "string",
        format: "email",
        example: "john@example.com",
      },
      role: {
        type: "string",
        enum: ["USER", "REPORTER", "EDITOR", "MODERATOR", "ADMIN"],
        example: "USER",
      },
      status: {
        type: "string",
        enum: ["active", "pending", "disabled"],
        example: "active",
      },
      phone: {
        type: "string",
        example: "+1234567890",
      },
      bio: {
        type: "string",
        example: "A passionate journalist",
      },
      profileImage: {
        type: "string",
        example: "https://example.com/avatar.jpg",
      },
      lastLogin: {
        type: "string",
        format: "date-time",
      },
      emailVerified: {
        type: "boolean",
        example: true,
      },
      // Subscription fields
      subscription: {
        type: "string",
        enum: ["free", "premium"],
        example: "free",
        description: "Current subscription level"
      },
      subscriptionType: {
        type: "string",
        enum: ["guest", "freemium", "premium"],
        example: "freemium",
        description: "Subscription category"
      },
      subscriptionStatus: {
        type: "string",
        enum: ["active", "expired", "cancelled", "pending"],
        example: "active",
        description: "Current subscription status"
      },
      subscriptionPlan: {
        type: "object",
        properties: {
          planId: {
            type: "string",
            enum: ["basic", "premium_monthly", "premium_yearly", "enterprise"],
            example: "basic"
          },
          planName: {
            type: "string",
            example: "Free Plan"
          },
          price: {
            type: "number",
            example: 0
          },
          duration: {
            type: "number",
            example: 0,
            description: "Duration in months"
          }
        }
      },
      subscriptionExpiry: {
        type: "string",
        format: "date-time",
        description: "When the subscription expires"
      },
      contentViewLimits: {
        type: "object",
        properties: {
          dailyViews: {
            type: "number",
            example: 0,
            description: "Views used today"
          },
          maxDailyViews: {
            type: "number",
            example: 20,
            description: "Maximum daily views allowed"
          },
          lastResetDate: {
            type: "string",
            format: "date-time",
            description: "When daily count was last reset"
          }
        }
      },
      premiumFeatures: {
        type: "object",
        properties: {
          adFreeExperience: {
            type: "boolean",
            example: false
          },
          offlineReading: {
            type: "boolean",
            example: false
          },
          exclusiveContent: {
            type: "boolean",
            example: false
          },
          prioritySupport: {
            type: "boolean",
            example: false
          }
        }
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

  UserRegistration: {
    type: "object",
    required: ["name", "email", "password", "confirmPassword"],
    properties: {
      name: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        example: "John Doe",
      },
      email: {
        type: "string",
        format: "email",
        example: "john@example.com",
      },
      password: {
        type: "string",
        minLength: 6,
        pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)",
        example: "Password@123",
      },
      confirmPassword: {
        type: "string",
        example: "Password@123",
      },
      role: {
        type: "string",
        enum: ["USER", "REPORTER", "EDITOR", "MODERATOR"],
        default: "USER",
        example: "USER",
      },
      phone: {
        type: "string",
        pattern: "^\\+?[\\d\\s\\-\\(\\)]+$",
        example: "+1234567890",
      },
      bio: {
        type: "string",
        maxLength: 500,
        example: "A passionate journalist",
      },
    },
  },

  UserLogin: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: {
        type: "string",
        format: "email",
        example: "john@example.com",
      },
      password: {
        type: "string",
        example: "Password@123",
      },
    },
  },

  AuthResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Login successful",
      },
      data: {
        type: "object",
        properties: {
          user: {
            $ref: "#/components/schemas/User",
          },
          token: {
            type: "string",
            example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
          },
        },
      },
    },
  },

  PaginatedUsers: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Users retrieved successfully",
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
          pagination: {
            type: "object",
            properties: {
              currentPage: {
                type: "integer",
                example: 1,
              },
              totalPages: {
                type: "integer",
                example: 5,
              },
              totalUsers: {
                type: "integer",
                example: 50,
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
        },
      },
    },
  },

  // Subscription-specific schemas
  SubscriptionPlan: {
    type: "object",
    properties: {
      planId: {
        type: "string",
        enum: ["basic", "premium_monthly", "premium_yearly", "enterprise"],
        example: "premium_monthly"
      },
      planName: {
        type: "string",
        example: "Premium Monthly"
      },
      price: {
        type: "number",
        example: 199,
        description: "Price in INR"
      },
      duration: {
        type: "number",
        example: 1,
        description: "Duration in months"
      },
      features: {
        type: "array",
        items: { type: "string" },
        example: ["Unlimited article access", "Ad-free experience", "Premium exclusive content"]
      },
      limits: {
        type: "object",
        properties: {
          dailyViews: {
            type: "number",
            example: -1,
            description: "Daily view limit (-1 = unlimited)"
          },
          premiumContent: {
            type: "boolean",
            example: true
          },
          adFree: {
            type: "boolean",
            example: true
          }
        }
      }
    }
  },

  SubscriptionHistory: {
    type: "object",
    properties: {
      action: {
        type: "string",
        enum: ["upgrade", "downgrade", "cancel", "renew", "expire"],
        example: "upgrade"
      },
      fromPlan: {
        type: "string",
        example: "free"
      },
      toPlan: {
        type: "string",
        example: "premium_monthly"
      },
      amount: {
        type: "number",
        example: 199
      },
      paymentId: {
        type: "string",
        example: "pay_123456789"
      },
      timestamp: {
        type: "string",
        format: "date-time"
      },
      reason: {
        type: "string",
        example: "User upgraded to premium plan"
      }
    }
  },

  ContentAccessValidation: {
    type: "object",
    properties: {
      canAccess: {
        type: "boolean",
        example: true
      },
      reason: {
        type: "string",
        enum: ["GUEST_USER", "DAILY_LIMIT_EXCEEDED", "PREMIUM_REQUIRED"],
        example: "PREMIUM_REQUIRED"
      },
      message: {
        type: "string",
        example: "Premium subscription required to access this content"
      },
      limits: {
        type: "object",
        properties: {
          dailyViews: { type: "number", example: 15 },
          maxDailyViews: { type: "number", example: 20 },
          resetTime: { type: "string", format: "date-time" }
        }
      }
    }
  }
};