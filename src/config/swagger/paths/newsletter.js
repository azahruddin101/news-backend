/**
 * Newsletter API Paths
 * Contains newsletter subscription and management endpoint documentation
 */

module.exports = {
  "/api/newsletter/subscribe": {
    post: {
      tags: ["Newsletter"],
      summary: "Subscribe to newsletter",
      description: "Subscribe an email address to the newsletter",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/NewsletterSubscribeRequest",
            },
          },
        },
      },
      responses: {
        201: {
          description: "Successfully subscribed to newsletter",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsletterSubscribeResponse",
              },
            },
          },
        },
        200: {
          description: "Successfully resubscribed to newsletter",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsletterSubscribeResponse",
              },
            },
          },
        },
        400: {
          description: "Validation error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        409: {
          description: "Email already subscribed",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        429: {
          description: "Too many subscription attempts",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        500: {
          description: "Server error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },

  "/api/newsletter/unsubscribe": {
    post: {
      tags: ["Newsletter"],
      summary: "Unsubscribe from newsletter",
      description: "Unsubscribe an email address from the newsletter",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/NewsletterUnsubscribeRequest",
            },
          },
        },
      },
      responses: {
        200: {
          description: "Successfully unsubscribed from newsletter",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsletterUnsubscribeResponse",
              },
            },
          },
        },
        400: {
          description: "Validation error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        404: {
          description: "Email not found in subscribers",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        500: {
          description: "Server error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },

  "/api/newsletter/subscriptions": {
    get: {
      tags: ["Newsletter"],
      summary: "Get newsletter subscriptions (Admin only)",
      description: "Retrieve paginated list of newsletter subscriptions",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          name: "page",
          in: "query",
          schema: {
            type: "integer",
            default: 1,
          },
          description: "Page number",
        },
        {
          name: "limit",
          in: "query",
          schema: {
            type: "integer",
            default: 20,
          },
          description: "Number of subscriptions per page",
        },
        {
          name: "isActive",
          in: "query",
          schema: {
            type: "boolean",
          },
          description: "Filter by active status",
        },
        {
          name: "source",
          in: "query",
          schema: {
            type: "string",
            enum: ["website", "mobile_app", "admin", "import"],
          },
          description: "Filter by subscription source",
        },
      ],
      responses: {
        200: {
          description: "Newsletter subscriptions retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsletterSubscriptionsResponse",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        403: {
          description: "Access denied - Admin role required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        500: {
          description: "Server error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },

  "/api/newsletter/stats": {
    get: {
      tags: ["Newsletter"],
      summary: "Get newsletter statistics (Admin only)",
      description: "Retrieve comprehensive newsletter statistics",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Newsletter statistics retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsletterStatsResponse",
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        403: {
          description: "Access denied - Admin role required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        500: {
          description: "Server error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },
};