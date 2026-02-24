/**
 * News API Paths
 * Contains all news management related endpoints including CRUD operations, approval workflow, and analytics
 */

const e = require("express");

module.exports = {
  "/api/news": {
    get: {
      tags: ["News Management"],
      summary: "Get published news articles",
      description: "Retrieve published news articles with filtering and pagination. Supports category filtering by name, slug, or ObjectId.",
      parameters: [
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1,
          },
          description: "Page number for pagination",
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            default: 10,
          },
          description: "Number of items per page",
        },
        {
          in: "query",
          name: "category",
          schema: {
            type: "string",
          },
          description: "Filter by category name, slug, or ObjectId (e.g., 'Sports', 'sports', or ObjectId)",
        },
        {
          in: "query",
          name: "language",
          schema: {
            type: "string",
            enum: ["Hindi", "English", "Punjabi", "Urdu", "Bengali"],
          },
          description: "Filter by language (leave blank for all languages)",
        },
        {
          in: "query",
          name: "district",
          schema: {
            type: "string",
          },
          description: "Filter by district name",
          example: "Mumbai",
        },
        {
          in: "query",
          name: "featured",
          schema: {
            type: "boolean",
          },
          description: "Filter featured articles only",
        },
        {
          in: "query",
          name: "trending",
          schema: {
            type: "boolean",
          },
          description: "Filter trending articles only",
          example: true,
        },
        {
          in: "query",
          name: "breaking",
          schema: {
            type: "boolean",
          },
          description: "Filter breaking news articles only",
          example: true,
        },
        {
          in: "query",
          name: "isActive",
          schema: {
            type: "boolean",
          },
          description: "Filter by active/disabled state (EDITOR/MODERATOR/ADMIN only) - true for enabled, false for disabled",
        },
      ],
      responses: {
        200: {
          description: "News articles retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PaginatedNews",
              },
            },
          },
        },
        400: {
          description: "Invalid parameters",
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

  "/api/news/submit": {
    post: {
      tags: ["News Management"],
      summary: "Submit a new news article",
      description: "Submit a new news article for review and approval. Supports media upload and comprehensive metadata.",
      security: [
        {
          bearerAuth: [],
        },
      ],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              allOf: [
                {
                  $ref: "#/components/schemas/NewsSubmission",
                },
                {
                  type: "object",
                  properties: {
                    media: {
                      type: "array",
                      items: {
                        type: "string",
                        format: "binary",
                      },
                      description: "Media files (images/videos) for the news article",
                      maxItems: 10,
                    },
                  },
                },
              ],
            },
          },
        },
      },
      responses: {
        201: {
          description: "News article submitted successfully",
          content: {
            "application/json": {
              schema: {
                allOf: [
                  {
                    $ref: "#/components/schemas/SuccessResponse",
                  },
                  {
                    type: "object",
                    properties: {
                      data: {
                        type: "object",
                        properties: {
                          news: {
                            $ref: "#/components/schemas/News",
                          },
                          seoScore: {
                            type: "number",
                            example: 85.5,
                          },
                          readingTime: {
                            type: "string",
                            example: "3 min read",
                          },
                        },
                      },
                    },
                  },
                ],
              },
            },
          },
        },
        400: {
          description: "Validation error or submission failed",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ValidationError",
              },
            },
          },
        },
        401: {
          description: "Unauthorized - Invalid or missing token",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError",
              },
            },
          },
        },
        403: {
          description: "Forbidden - Insufficient permissions",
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

  "/api/news/my-posts": {
    get: {
      tags: ["News Management"],
      summary: "Get user's news articles",
      description: "Retrieve news articles submitted by the current user with filtering options",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1,
          },
          description: "Page number for pagination",
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            default: 10,
          },
          description: "Number of items per page",
        },
        {
          in: "query",
          name: "status",
          schema: {
            type: "string",
            enum: ["draft", "pending", "published", "rejected"],
          },
          description: "Filter by article status",
        },
        {
          in: "query",
          name: "category",
          schema: {
            type: "string",
          },
          description: "Filter by category ObjectId",
        },
      ],
      responses: {
        200: {
          description: "User's news articles retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PaginatedNews",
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
  },

  "/api/news/{id}/update": {
    put: {
      tags: ["News Management"],
      summary: "Update news article",
      description: "Update an existing news article. Only the owner, editors, and admins can update articles.",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
          },
          description: "News article ID",
        },
      ],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              allOf: [
                {
                  $ref: "#/components/schemas/NewsSubmission",
                },
                {
                  type: "object",
                  properties: {
                    media: {
                      type: "array",
                      items: {
                        type: "string",
                        format: "binary",
                      },
                      description: "Additional media files",
                    },
                  },
                },
              ],
            },
          },
        },
      },
      responses: {
        200: {
          description: "News article updated successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsResponse",
              },
            },
          },
        },
        400: {
          description: "Validation error or update failed",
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
          description: "Forbidden - Cannot update this article",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
        404: {
          description: "News article not found",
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

  "/api/news/pending": {
    get: {
      tags: ["News Management"],
      summary: "Get pending news articles",
      description: "Retrieve all pending news articles for review. Only editors and admins can access this endpoint.",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1,
          },
          description: "Page number for pagination",
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            default: 10,
          },
          description: "Number of items per page",
        },
        {
          in: "query",
          name: "category",
          schema: {
            type: "string",
          },
          description: "Filter by category",
        },
        {
          in: "query",
          name: "district",
          schema: {
            type: "string",
          },
          description: "Filter by district",
        },
        {
          in: "query",
          name: "language",
          schema: {
            type: "string",
            enum: ["Hindi", "English", "Punjabi", "Urdu", "Bengali"],
          },
          description: "Filter by language",
        },
      ],
      responses: {
        200: {
          description: "Pending news articles retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PaginatedNews",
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
          description: "Forbidden - Editor or Admin role required",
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

  "/api/news/{id}/approve": {
    post: {
      tags: ["News Management"],
      summary: "Approve news article",
      description: "Approve a pending news article for publication. Only editors and admins can approve articles.",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
          },
          description: "News article ID",
        },
      ],
      responses: {
        200: {
          description: "News article approved and published successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsResponse",
              },
            },
          },
        },
        400: {
          description: "Cannot approve this article or article not found",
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
          description: "Forbidden - Editor or Admin role required",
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

  "/api/news/{id}/reject": {
    post: {
      tags: ["News Management"],
      summary: "Reject news article",
      description: "Reject a pending news article with optional reason. Only editors and admins can reject articles.",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
          },
          description: "News article ID",
        },
      ],
      requestBody: {
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                reason: {
                  type: "string",
                  minLength: 10,
                  maxLength: 500,
                  example: "Article content needs more verification and sources",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "News article rejected successfully",
          content: {
            "application/json": {
              schema: {
                allOf: [
                  {
                    $ref: "#/components/schemas/SuccessResponse",
                  },
                  {
                    type: "object",
                    properties: {
                      data: {
                        type: "object",
                        properties: {
                          news: {
                            $ref: "#/components/schemas/News",
                          },
                          reason: {
                            type: "string",
                            example: "Article content needs more verification",
                          },
                        },
                      },
                    },
                  },
                ],
              },
            },
          },
        },
        400: {
          description: "Cannot reject this article or validation error",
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
          description: "Forbidden - Editor or Admin role required",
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

  "/api/news/search": {
    get: {
      tags: ["News Management"],
      summary: "Search news articles",
      description: "Search published news articles by keyword with filtering options",
      parameters: [
        {
          in: "query",
          name: "q",
          required: true,
          schema: {
            type: "string",
            minLength: 2,
            maxLength: 100,
          },
          description: "Search query (minimum 2 characters)",
          example: "breaking news",
        },
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1,
          },
          description: "Page number for pagination",
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 50,
            default: 10,
          },
          description: "Number of items per page",
        },
        {
          in: "query",
          name: "category",
          schema: {
            type: "string",
          },
          description: "Filter by category",
        },
        {
          in: "query",
          name: "language",
          schema: {
            type: "string",
            enum: ["Hindi", "English", "Punjabi", "Urdu", "Bengali"],
          },
          description: "Filter by language",
        },
        {
          in: "query",
          name: "district",
          schema: {
            type: "string",
          },
          description: "Filter by district",
        },
      ],
      responses: {
        200: {
          description: "Search completed successfully",
          content: {
            "application/json": {
              schema: {
                allOf: [
                  {
                    $ref: "#/components/schemas/SuccessResponse",
                  },
                  {
                    type: "object",
                    properties: {
                      data: {
                        type: "object",
                        properties: {
                          query: {
                            type: "string",
                            example: "breaking news",
                          },
                          news: {
                            type: "array",
                            items: {
                              $ref: "#/components/schemas/News",
                            },
                          },
                          pagination: {
                            $ref: "#/components/schemas/PaginationMeta",
                          },
                        },
                      },
                    },
                  },
                ],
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

  "/api/news/premium": {
    get: {
      tags: ["News Management"],
      summary: "Get premium news articles",
      description: "Retrieve premium news articles. Requires premium subscription.",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1,
          },
          description: "Page number for pagination",
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            default: 10,
          },
          description: "Number of items per page",
        },
        {
          in: "query",
          name: "category",
          schema: {
            type: "string",
          },
          description: "Filter by category",
        },
        {
          in: "query",
          name: "district",
          schema: {
            type: "string",
          },
          description: "Filter by district",
        },
        {
          in: "query",
          name: "language",
          schema: {
            type: "string",
            enum: ["Hindi", "English", "Punjabi", "Urdu", "Bengali"],
          },
          description: "Filter by language",
        },
      ],
      responses: {
        200: {
          description: "Premium news retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PaginatedNews",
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
          description: "Premium subscription required",
          content: {
            "application/json": {
              schema: {
                allOf: [
                  {
                    $ref: "#/components/schemas/ForbiddenError",
                  },
                  {
                    type: "object",
                    properties: {
                      message: {
                        example: "Premium subscription required to access this content",
                      },
                      error: {
                        example: "PREMIUM_REQUIRED",
                      },
                    },
                  },
                ],
              },
            },
          },
        },
      },
    },
  },

  "/api/news/stats": {
    get: {
      tags: ["News Management"],
      summary: "Get news statistics",
      description: "Get news statistics for the current user or specified reporter (admin/editor only)",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "query",
          name: "reporterId",
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
          },
          description: "Get stats for specific reporter (admin/editor only)",
        },
      ],
      responses: {
        200: {
          description: "News statistics retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsStats",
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
  },

  "/api/news/{id}/metrics": {
    put: {
      tags: ["News Management"],
      summary: "Update news metrics",
      description: "Update article metrics (views, likes, shares) through user interactions",
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
          },
          description: "News article ID",
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                likes: {
                  type: "integer",
                  minimum: 0,
                  description: "New likes count",
                },
                shares: {
                  type: "integer",
                  minimum: 0,
                  description: "New shares count",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "News metrics updated successfully",
          content: {
            "application/json": {
              schema: {
                allOf: [
                  {
                    $ref: "#/components/schemas/SuccessResponse",
                  },
                  {
                    type: "object",
                    properties: {
                      data: {
                        type: "object",
                        properties: {
                          news: {
                            type: "object",
                            properties: {
                              id: {
                                type: "string",
                                example: "64f5a8b8c2e4f7a2c8d9e1b2",
                              },
                              views: {
                                type: "integer",
                                example: 1251,
                              },
                              likes: {
                                type: "integer",
                                example: 46,
                              },
                              shares: {
                                type: "integer",
                                example: 24,
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                ],
              },
            },
          },
        },
        400: {
          description: "Invalid metrics data or article not found",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/Error",
              },
            },
          },
        },
        404: {
          description: "News article not found",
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

  "/api/news/{slug}": {
    get: {
      tags: ["News Management"],
      summary: "Get news article by slug",
      description: "Retrieve a published news article by its slug with SEO data and related information",
      parameters: [
        {
          in: "path",
          name: "slug",
          required: true,
          schema: {
            type: "string",
            minLength: 3,
            maxLength: 100,
            pattern: "^[a-z0-9-]+$",
          },
          description: "Article slug (URL-friendly identifier)",
          example: "breaking-news-major-event-happening",
        },
      ],
      responses: {
        200: {
          description: "News article retrieved successfully",
          content: {
            "application/json": {
              schema: {
                allOf: [
                  {
                    $ref: "#/components/schemas/SuccessResponse",
                  },
                  {
                    type: "object",
                    properties: {
                      data: {
                        type: "object",
                        properties: {
                          news: {
                            $ref: "#/components/schemas/News",
                          },
                          seo: {
                            type: "object",
                            properties: {
                              structuredData: {
                                type: "object",
                                description: "JSON-LD structured data for SEO",
                              },
                              openGraph: {
                                type: "object",
                                description: "Open Graph meta tags",
                              },
                              twitterCard: {
                                type: "object",
                                description: "Twitter Card meta tags",
                              },
                              readingTime: {
                                type: "string",
                                example: "3 min read",
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                ],
              },
            },
          },
        },
        403: {
          description: "Premium content requires subscription",
          content: {
            "application/json": {
              schema: {
                allOf: [
                  {
                    $ref: "#/components/schemas/ForbiddenError",
                  },
                  {
                    type: "object",
                    properties: {
                      error: {
                        example: "PREMIUM_CONTENT_REQUIRED",
                      },
                    },
                  },
                ],
              },
            },
          },
        },
        404: {
          description: "News article not found",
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

  // ==========================================
  // LIKE ENDPOINTS
  // ==========================================

  "/api/news/{id}/like": {
    post: {
      tags: ["News Engagement"],
      summary: "Toggle like on news article",
      description: "Like or unlike a news article. If already liked, removes the like. If not liked, adds a like. No request body required.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID (MongoDB ObjectId)",
          example: "64f8b2c3e1234567890abce0"
        }
      ],
      responses: {
        200: {
          description: "Like toggled successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LikeToggleResponse"
              }
            }
          }
        },
        401: {
          description: "Authentication required",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UnauthorizedError"
              }
            }
          }
        },
        403: {
          description: "Premium subscription required for this content",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/EngagementError"
              }
            }
          }
        },
        404: {
          description: "News article not found",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/EngagementError"
              }
            }
          }
        },
        429: {
          description: "Rate limit exceeded",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RateLimitError"
              }
            }
          }
        }
      }
    }
  },

  "/api/news/{id}/like/status": {
    get: {
      tags: ["News Engagement"],
      summary: "Get like status for current user",
      description: "Check if the current user has liked the news article and get total like count",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        }
      ],
      responses: {
        200: {
          description: "Like status retrieved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Like status retrieved successfully" },
                  data: {
                    $ref: "#/components/schemas/LikeStatus"
                  }
                }
              }
            }
          }
        },
        401: { $ref: "#/components/responses/UnauthorizedError" },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    }
  },

  "/api/news/{id}/likes": {
    get: {
      tags: ["News Engagement"],
      summary: "Get likes for news article",
      description: "Retrieve paginated list of likes for a news article with optional user details",
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1
          },
          description: "Page number for pagination"
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 50,
            default: 20
          },
          description: "Number of likes per page"
        },
        {
          in: "query",
          name: "includeUsers",
          schema: {
            type: "boolean",
            default: false
          },
          description: "Include user details in response"
        }
      ],
      responses: {
        200: {
          description: "Likes retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LikesListResponse"
              }
            }
          }
        },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    }
  },

  "/api/news/{id}/likes/analytics": {
    get: {
      tags: ["News Engagement"],
      summary: "Get like analytics (Admin/Editor only)",
      description: "Retrieve detailed analytics for likes on a news article including trends and user insights",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "query",
          name: "startDate",
          schema: {
            type: "string",
            format: "date"
          },
          description: "Start date for analytics (YYYY-MM-DD)"
        },
        {
          in: "query",
          name: "endDate",
          schema: {
            type: "string",
            format: "date"
          },
          description: "End date for analytics (YYYY-MM-DD)"
        },
        {
          in: "query",
          name: "groupBy",
          schema: {
            type: "string",
            enum: ["day", "week", "month"],
            default: "day"
          },
          description: "Group analytics by time period"
        }
      ],
      responses: {
        200: {
          description: "Like analytics retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LikeAnalytics"
              }
            }
          }
        },
        401: { $ref: "#/components/responses/UnauthorizedError" },
        403: { $ref: "#/components/responses/ForbiddenError" },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    }
  },

  // ==========================================
  // COMMENT ENDPOINTS
  // ==========================================

  "/api/news/{id}/comments": {
    get: {
      tags: ["News Engagement"],
      summary: "Get comments for news article",
      description: "Retrieve paginated comments for a news article with optional nested replies",
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1
          },
          description: "Page number for pagination"
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 50,
            default: 10
          },
          description: "Number of comments per page"
        },
        {
          in: "query",
          name: "sort",
          schema: {
            type: "string",
            enum: ["newest", "oldest", "popular"],
            default: "newest"
          },
          description: "Sort order for comments"
        },
        {
          in: "query",
          name: "includeReplies",
          schema: {
            type: "boolean",
            default: false
          },
          description: "Include first few replies for each comment"
        },
        {
          in: "query",
          name: "status",
          schema: {
            type: "string",
            enum: ["active", "pending", "approved", "hidden", "all"],
            default: "active"
          },
          description: "Filter comments by status"
        }
      ],
      responses: {
        200: {
          description: "Comments retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CommentsListResponse"
              }
            }
          }
        },
        403: {
          description: "Premium subscription required for this content",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/EngagementError"
              }
            }
          }
        },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    },
    post: {
      tags: ["News Engagement"],
      summary: "Create comment on news article",
      description: "Add a new comment to a news article. Requires authentication and respects premium content access.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CommentCreateRequest"
            }
          }
        }
      },
      responses: {
        201: {
          description: "Comment created successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CommentResponse"
              }
            }
          }
        },
        400: {
          description: "Validation error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ValidationError"
              }
            }
          }
        },
        401: { $ref: "#/components/responses/UnauthorizedError" },
        403: {
          description: "Premium subscription required or article not published",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/EngagementError"
              }
            }
          }
        },
        404: { $ref: "#/components/responses/NotFoundError" },
        429: { $ref: "#/components/responses/RateLimitError" }
      }
    }
  },

  "/api/news/{id}/comments/{commentId}/reply": {
    post: {
      tags: ["News Engagement"],
      summary: "Reply to a comment",
      description: "Create a reply to an existing comment. Supports up to 3 levels of nesting.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "path",
          name: "commentId",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "Parent comment ID"
        }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CommentCreateRequest"
            }
          }
        }
      },
      responses: {
        201: {
          description: "Reply created successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Reply created successfully" },
                  data: {
                    type: "object",
                    properties: {
                      reply: {
                        $ref: "#/components/schemas/Comment"
                      },
                      parentComment: {
                        type: "object",
                        properties: {
                          id: { type: "string" },
                          replyCount: { type: "integer" }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        400: {
          description: "Maximum reply depth reached or validation error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/EngagementError"
              }
            }
          }
        },
        401: { $ref: "#/components/responses/UnauthorizedError" },
        403: { $ref: "#/components/responses/ForbiddenError" },
        404: { $ref: "#/components/responses/NotFoundError" },
        429: { $ref: "#/components/responses/RateLimitError" }
      }
    }
  },

  "/api/news/{id}/comments/{commentId}/replies": {
    get: {
      tags: ["News Engagement"],
      summary: "Get replies to a comment",
      description: "Retrieve paginated replies for a specific comment",
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "path",
          name: "commentId",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "Parent comment ID"
        },
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1
          }
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 20,
            default: 5
          }
        },
        {
          in: "query",
          name: "sort",
          schema: {
            type: "string",
            enum: ["newest", "oldest"],
            default: "newest"
          }
        }
      ],
      responses: {
        200: {
          description: "Replies retrieved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Replies retrieved successfully" },
                  data: {
                    type: "object",
                    properties: {
                      replies: {
                        type: "array",
                        items: {
                          $ref: "#/components/schemas/Comment"
                        }
                      },
                      pagination: {
                        $ref: "#/components/schemas/PaginationMeta"
                      },
                      parentComment: {
                        type: "object",
                        properties: {
                          id: { type: "string" },
                          content: { type: "string" },
                          replyCount: { type: "integer" }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    }
  },

  "/api/news/{id}/comments/{commentId}": {
    put: {
      tags: ["News Engagement"],
      summary: "Update/Edit comment",
      description: "Edit a comment. Only comment owner or admins/moderators can edit comments.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "path",
          name: "commentId",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "Comment ID to update"
        }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CommentUpdateRequest"
            }
          }
        }
      },
      responses: {
        200: {
          description: "Comment updated successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CommentResponse"
              }
            }
          }
        },
        400: { $ref: "#/components/responses/ValidationError" },
        401: { $ref: "#/components/responses/UnauthorizedError" },
        403: {
          description: "Cannot edit this comment",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/EngagementError"
              }
            }
          }
        },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    },
    delete: {
      tags: ["News Engagement"],
      summary: "Delete comment",
      description: "Soft delete a comment. Only comment owner or admins/moderators can delete comments.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "path",
          name: "commentId",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "Comment ID to delete"
        }
      ],
      responses: {
        200: {
          description: "Comment deleted successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Comment deleted successfully" },
                  data: {
                    type: "object",
                    properties: {
                      commentId: { type: "string" },
                      status: { type: "string", example: "deleted" }
                    }
                  }
                }
              }
            }
          }
        },
        401: { $ref: "#/components/responses/UnauthorizedError" },
        403: { $ref: "#/components/responses/ForbiddenError" },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    }
  },

  "/api/news/{id}/comments/{commentId}/moderate": {
    post: {
      tags: ["News Engagement"],
      summary: "Moderate comment (Admin/Moderator only)",
      description: "Perform moderation actions on comments including approve, hide, or delete",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "path",
          name: "commentId",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "Comment ID to moderate"
        }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CommentModerationRequest"
            }
          }
        }
      },
      responses: {
        200: {
          description: "Comment moderated successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CommentModerationResponse"
              }
            }
          }
        },
        400: { $ref: "#/components/responses/ValidationError" },
        401: { $ref: "#/components/responses/UnauthorizedError" },
        403: { $ref: "#/components/responses/ForbiddenError" },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    }
  },

  "/api/news/{id}/comments/{commentId}/thread": {
    get: {
      tags: ["News Engagement"],
      summary: "Get comment thread with nested replies",
      description: "Retrieve a complete comment thread with all nested replies up to 3 levels deep",
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "News article ID"
        },
        {
          in: "path",
          name: "commentId",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$"
          },
          description: "Root comment ID"
        }
      ],
      responses: {
        200: {
          description: "Comment thread retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CommentThread"
              }
            }
          }
        },
        404: { $ref: "#/components/responses/NotFoundError" }
      }
    }
  },

  // ==========================================
  // USER ENGAGEMENT ENDPOINTS
  // ==========================================

  "/api/news/likes/my-likes": {
    get: {
      tags: ["News Engagement"],
      summary: "Get current user's liked articles",
      description: "Retrieve paginated list of articles liked by the current user",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1
          },
          description: "Page number for pagination"
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 50,
            default: 10
          },
          description: "Number of items per page"
        }
      ],
      responses: {
        200: {
          description: "User likes retrieved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "User likes retrieved successfully" },
                  data: {
                    type: "object",
                    properties: {
                      likes: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            id: { type: "string" },
                            likedAt: { type: "string", format: "date-time" },
                            news: {
                              type: "object",
                              properties: {
                                id: { type: "string" },
                                title: { type: "string" },
                                slug: { type: "string" },
                                publishingDate: { type: "string", format: "date-time" }
                              }
                            }
                          }
                        }
                      },
                      pagination: {
                        $ref: "#/components/schemas/PaginationMeta"
                      }
                    }
                  }
                }
              }
            }
          }
        },
        401: { $ref: "#/components/responses/UnauthorizedError" }
      }
    },
    delete: {
      tags: ["News Engagement"],
      summary: "Remove all user's likes (GDPR compliance)",
      description: "Remove all likes from the current user for GDPR compliance or user preference",
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: "All likes removed successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "All likes removed successfully" },
                  data: {
                    type: "object",
                    properties: {
                      removedCount: { type: "integer", example: 15 }
                    }
                  }
                }
              }
            }
          }
        },
        401: { $ref: "#/components/responses/UnauthorizedError" }
      }
    }
  },

  "/api/news/comments/my-comments": {
    get: {
      tags: ["News Engagement"],
      summary: "Get current user's comments",
      description: "Retrieve paginated list of comments made by the current user",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "query",
          name: "page",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1
          },
          description: "Page number for pagination"
        },
        {
          in: "query",
          name: "limit",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 50,
            default: 10
          },
          description: "Number of items per page"
        },
        {
          in: "query",
          name: "status",
          schema: {
            type: "string",
            enum: ["active", "pending", "hidden", "all"],
            default: "active"
          },
          description: "Filter comments by status"
        }
      ],
      responses: {
        200: {
          description: "User comments retrieved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "User comments retrieved successfully" },
                  data: {
                    type: "object",
                    properties: {
                      comments: {
                        type: "array",
                        items: {
                          allOf: [
                            { $ref: "#/components/schemas/Comment" },
                            {
                              type: "object",
                              properties: {
                                news: {
                                  type: "object",
                                  properties: {
                                    id: { type: "string" },
                                    title: { type: "string" },
                                    slug: { type: "string" },
                                    publishingDate: { type: "string", format: "date-time" }
                                  }
                                }
                              }
                            }
                          ]
                        }
                      },
                      pagination: {
                        $ref: "#/components/schemas/PaginationMeta"
                      }
                    }
                  }
                }
              }
            }
          }
        },
        401: { $ref: "#/components/responses/UnauthorizedError" }
      }
    }
  },

  "/api/news/{id}": {
    patch: {
      tags: ["News Management"],
      summary: "Partially update news article",
      description: "Partially update an existing news article with provided fields. Only the owner, editors, and admins can update articles.",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
          },
          description: "News article ID",
        },
      ],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              properties: {
                title: {
                  type: "string",
                  minLength: 10,
                  maxLength: 200,
                  description: "Article title",
                  example: "Updated Breaking News Title",
                },
                description: {
                  type: "string",
                  minLength: 50,
                  maxLength: 10000,
                  description: "Article content/description",
                  example: "Updated detailed description of the news article...",
                },
                category: {
                  type: "string",
                  pattern: "^[0-9a-fA-F]{24}$",
                  description: "Category ObjectId",
                },
                language: {
                  type: "string",
                  enum: ["Hindi", "English", "Punjabi", "Urdu", "Bengali"],
                  description: "Article language",
                },
                accessType: {
                  type: "string",
                  enum: ["free", "premium"],
                  description: "Access type for the article",
                },
                tags: {
                  oneOf: [
                    {
                      type: "array",
                      items: {
                        type: "string",
                      },
                      maxItems: 10,
                    },
                    {
                      type: "string",
                      description: "Comma-separated tags",
                    },
                  ],
                  description: "Article tags (array or comma-separated string)",
                  example: ["politics", "breaking", "important"],
                },
                featured: {
                  type: "boolean",
                  description: "Mark article as featured",
                },
                trending: {
                  type: "boolean",
                  description: "Mark article as trending",
                },
                priority: {
                  type: "string",
                  enum: ["low", "normal", "high", "urgent"],
                  description: "Article priority level",
                },
                media: {
                  type: "array",
                  items: {
                    type: "string",
                    format: "binary",
                  },
                  description: "Additional media files to add",
                  maxItems: 10,
                },
              },
            },
          },
          "application/json": {
            schema: {
              type: "object",
              properties: {
                title: {
                  type: "string",
                  minLength: 10,
                  maxLength: 200,
                  description: "Article title",
                  example: "Updated Breaking News Title",
                },
                description: {
                  type: "string",
                  minLength: 50,
                  maxLength: 10000,
                  description: "Article content/description",
                  example: "Updated detailed description of the news article...",
                },
                category: {
                  type: "string",
                  pattern: "^[0-9a-fA-F]{24}$",
                  description: "Category ObjectId",
                },
                language: {
                  type: "string",
                  enum: ["Hindi", "English", "Punjabi", "Urdu", "Bengali"],
                  description: "Article language",
                },
                accessType: {
                  type: "string",
                  enum: ["free", "premium"],
                  description: "Access type for the article",
                },
                tags: {
                  oneOf: [
                    {
                      type: "array",
                      items: {
                        type: "string",
                      },
                      maxItems: 10,
                    },
                    {
                      type: "string",
                      description: "Comma-separated tags",
                    },
                  ],
                  description: "Article tags (array or comma-separated string)",
                  example: ["politics", "breaking", "important"],
                },
                featured: {
                  type: "boolean",
                  description: "Mark article as featured",
                },
                trending: {
                  type: "boolean",
                  description: "Mark article as trending",
                },
                priority: {
                  type: "string",
                  enum: ["low", "normal", "high", "urgent"],
                  description: "Article priority level",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "News article updated successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/NewsResponse",
              },
            },
          },
        },
        400: {
          description: "Validation error or update failed",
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
          description: "Forbidden - Cannot update this article",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
        404: {
          description: "News article not found",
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
      tags: ["News Management"],
      summary: "Delete news article",
      description: "Delete a news article. Only the owner, editors, and admins can delete articles. Published articles cannot be deleted by reporters.",
      security: [
        {
          bearerAuth: [],
        },
      ],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: {
            type: "string",
            pattern: "^[0-9a-fA-F]{24}$",
          },
          description: "News article ID",
        },
      ],
      responses: {
        200: {
          description: "News article deleted successfully",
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
                    example: "News article deleted successfully",
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Cannot delete this article or article not found",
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
          description: "Forbidden - Cannot delete this article",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ForbiddenError",
              },
            },
          },
        },
        404: {
          description: "News article not found",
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

  "/api/news/{id}/enable": {
    post: {
      tags: ["News Management"],
      summary: "Enable news article",
      description: "Enable a news article making it visible to users. Requires Moderator or Admin role.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: { type: "string" },
          description: "News article ID"
        }
      ],
      responses: {
        200: {
          description: "News article enabled successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "News article enabled successfully" },
                  data: {
                    type: "object",
                    properties: {
                      news: {
                        $ref: "#/components/schemas/News"
                      }
                    }
                  }
                }
              }
            }
          }
        },
        400: {
          description: "Bad request - News cannot be enabled",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: false },
                  message: { type: "string", example: "News article cannot be enabled - it was rejected" },
                  error: { type: "string", example: "ENABLE_NOT_ALLOWED" }
                }
              }
            }
          }
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UnauthorizedError" }
            }
          }
        },
        403: {
          description: "Insufficient permissions - Moderator/Admin required",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ForbiddenError" }
            }
          }
        },
        404: {
          description: "News article not found",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/NotFoundError" }
            }
          }
        },
        500: {
          description: "Internal server error",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/InternalServerError" }
            }
          }
        }
      }
    }
  },

  "/api/news/{id}/disable": {
    post: {
      tags: ["News Management"],
      summary: "Disable news article",
      description: "Disable a news article hiding it from users. Requires Moderator or Admin role.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: { type: "string" },
          description: "News article ID"
        }
      ],
      responses: {
        200: {
          description: "News article disabled successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "News article disabled successfully" },
                  data: {
                    type: "object",
                    properties: {
                      news: {
                        $ref: "#/components/schemas/News"
                      }
                    }
                  }
                }
              }
            }
          }
        },
        400: {
          description: "Bad request - News cannot be disabled",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: false },
                  message: { type: "string", example: "News article cannot be disabled - it is still in draft" },
                  error: { type: "string", example: "DISABLE_NOT_ALLOWED" }
                }
              }
            }
          }
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UnauthorizedError" }
            }
          }
        },
        403: {
          description: "Insufficient permissions - Moderator/Admin required",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ForbiddenError" }
            }
          }
        },
        404: {
          description: "News article not found",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/NotFoundError" }
            }
          }
        },
        500: {
          description: "Internal server error",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/InternalServerError" }
            }
          }
        }
      }
    }
  },

  "/api/news/{id}/status": {
    get: {
      tags: ["News Management"],
      summary: "Get news article status",
      description: "Get comprehensive status information for a news article. Accessible by Admin, Moderator, Editor, or article owner.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: { type: "string" },
          description: "News article ID"
        }
      ],
      responses: {
        200: {
          description: "News status retrieved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "News status retrieved successfully" },
                  data: {
                    type: "object",
                    properties: {
                      status: {
                        type: "object",
                        properties: {
                          id: { type: "string", example: "60d5ecb74e6b0c2f8c8b4567" },
                          title: { type: "string", example: "Breaking News Title" },
                          status: { 
                            type: "string", 
                            enum: ["draft", "pending", "published", "rejected", "SUBMITTED", "FACT_CHECKED", "AI_ENHANCING", "ENHANCED", "APPROVED", "REJECTED_FACT", "REJECTED_EDIT"],
                            example: "published"
                          },
                          isActive: { type: "boolean", example: true },
                          createdAt: { type: "string", format: "date-time" },
                          updatedAt: { type: "string", format: "date-time" },
                          publishingDate: { type: "string", format: "date-time" },
                          approvedAt: { type: "string", format: "date-time" },
                          rejectedAt: { type: "string", format: "date-time" },
                          rejectionReason: { type: "string" }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        401: {
          description: "Unauthorized",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UnauthorizedError" }
            }
          }
        },
        403: {
          description: "Insufficient permissions - Not authorized to view this news status",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: false },
                  message: { type: "string", example: "Not authorized to view this news status" },
                  error: { type: "string", example: "UNAUTHORIZED_ACCESS" }
                }
              }
            }
          }
        },
        404: {
          description: "News article not found",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/NotFoundError" }
            }
          }
        },
        500: {
          description: "Internal server error",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/InternalServerError" }
            }
          }
        }
      }
    }
  }
};