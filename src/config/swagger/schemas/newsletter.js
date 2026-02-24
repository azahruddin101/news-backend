/**
 * Newsletter-related Swagger Schemas
 * Contains schema definitions for newsletter subscription functionality
 */

module.exports = {
  NewsletterSubscribeRequest: {
    type: "object",
    required: ["email"],
    properties: {
      email: {
        type: "string",
        format: "email",
        description: "Email address to subscribe",
        example: "user@example.com",
      },
      source: {
        type: "string",
        enum: ["website", "mobile_app", "admin", "import"],
        default: "website",
        description: "Source of subscription",
        example: "website",
      },
      preferences: {
        type: "object",
        properties: {
          frequency: {
            type: "string",
            enum: ["daily", "weekly", "monthly"],
            default: "weekly",
            description: "Newsletter frequency preference",
            example: "weekly",
          },
          categories: {
            type: "array",
            items: {
              type: "string",
              pattern: "^[0-9a-fA-F]{24}$",
            },
            description: "Array of category IDs for targeted newsletters",
            example: ["507f1f77bcf86cd799439011", "507f1f77bcf86cd799439012"],
          },
        },
      },
    },
  },

  NewsletterUnsubscribeRequest: {
    type: "object",
    required: ["email"],
    properties: {
      email: {
        type: "string",
        format: "email",
        description: "Email address to unsubscribe",
        example: "user@example.com",
      },
    },
  },

  NewsletterSubscribeResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Successfully subscribed to newsletter!",
      },
      data: {
        type: "object",
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "user@example.com",
          },
          subscribedAt: {
            type: "string",
            format: "date-time",
            example: "2024-01-15T10:30:00.000Z",
          },
          isActive: {
            type: "boolean",
            example: true,
          },
          preferences: {
            type: "object",
            properties: {
              frequency: {
                type: "string",
                example: "weekly",
              },
              categories: {
                type: "array",
                items: {
                  type: "string",
                },
                example: [],
              },
            },
          },
        },
      },
    },
  },

  NewsletterUnsubscribeResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Successfully unsubscribed from newsletter",
      },
      data: {
        type: "object",
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "user@example.com",
          },
          unsubscribedAt: {
            type: "string",
            format: "date-time",
            example: "2024-01-15T10:30:00.000Z",
          },
        },
      },
    },
  },

  NewsletterSubscription: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "507f1f77bcf86cd799439011",
      },
      email: {
        type: "string",
        format: "email",
        example: "user@example.com",
      },
      isActive: {
        type: "boolean",
        example: true,
      },
      subscribedAt: {
        type: "string",
        format: "date-time",
        example: "2024-01-15T10:30:00.000Z",
      },
      unsubscribedAt: {
        type: "string",
        format: "date-time",
        nullable: true,
        example: null,
      },
      source: {
        type: "string",
        enum: ["website", "mobile_app", "admin", "import"],
        example: "website",
      },
      preferences: {
        type: "object",
        properties: {
          frequency: {
            type: "string",
            enum: ["daily", "weekly", "monthly"],
            example: "weekly",
          },
          categories: {
            type: "array",
            items: {
              type: "string",
            },
            example: [],
          },
        },
      },
      createdAt: {
        type: "string",
        format: "date-time",
        example: "2024-01-15T10:30:00.000Z",
      },
      updatedAt: {
        type: "string",
        format: "date-time",
        example: "2024-01-15T10:30:00.000Z",
      },
    },
  },

  NewsletterSubscriptionsResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Newsletter subscriptions retrieved successfully",
      },
      data: {
        type: "object",
        properties: {
          subscriptions: {
            type: "array",
            items: {
              $ref: "#/components/schemas/NewsletterSubscription",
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
              totalSubscriptions: {
                type: "integer",
                example: 100,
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

  NewsletterStatsResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Newsletter statistics retrieved successfully",
      },
      data: {
        type: "object",
        properties: {
          overview: {
            type: "object",
            properties: {
              total: {
                type: "integer",
                example: 1250,
                description: "Total number of newsletter subscriptions",
              },
              active: {
                type: "integer",
                example: 1100,
                description: "Number of active subscriptions",
              },
              inactive: {
                type: "integer",
                example: 150,
                description: "Number of inactive subscriptions",
              },
              todayNew: {
                type: "integer",
                example: 5,
                description: "New subscriptions today",
              },
              weeklyNew: {
                type: "integer",
                example: 35,
                description: "New subscriptions this week",
              },
            },
          },
          bySource: {
            type: "array",
            items: {
              type: "object",
              properties: {
                _id: {
                  type: "string",
                  example: "website",
                },
                count: {
                  type: "integer",
                  example: 800,
                },
              },
            },
            description: "Subscription count by source",
          },
          byFrequency: {
            type: "array",
            items: {
              type: "object",
              properties: {
                _id: {
                  type: "string",
                  example: "weekly",
                },
                count: {
                  type: "integer",
                  example: 650,
                },
              },
            },
            description: "Subscription count by frequency preference",
          },
        },
      },
    },
  },
};