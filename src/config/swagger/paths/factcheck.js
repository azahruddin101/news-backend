/**
 * Fact Check API Paths
 * Contains all fact verification related endpoints including verification, search, and moderation
 * 
 * Note: Detailed Swagger documentation is embedded in the routes file using JSDoc comments.
 * This file provides additional path definitions if needed.
 */

module.exports = {
  "/api/fact-check/verify": {
    post: {
      tags: ["Fact Check"],
      summary: "Submit text for fact verification",
      description: "Submit a text claim for AI-powered fact verification. Supports both authenticated users and guests. Rate limited to prevent abuse.",
      operationId: "verifyFact",
      security: [
        {
          bearerAuth: []
        },
        {}
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/FactCheckRequest"
            }
          }
        }
      },
      responses: {
        201: {
          description: "Fact verification completed successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: {
                    type: "boolean",
                    example: true
                  },
                  message: {
                    type: "string",
                    example: "Fact verification completed successfully"
                  },
                  data: {
                    $ref: "#/components/schemas/FactCheck"
                  }
                }
              }
            }
          }
        },
        400: {
          description: "Invalid input or validation error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        },
        429: {
          description: "Rate limit exceeded",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        },
        503: {
          description: "Fact verification service unavailable",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        }
      }
    }
  },

  "/api/fact-check": {
    get: {
      tags: ["Fact Check"],
      summary: "Get public fact-checks",
      description: "Retrieve public fact-checks with filtering options. Only shows approved and unmoderated fact-checks.",
      operationId: "getPublicFactChecks",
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
          description: "Number of results per page"
        },
        {
          in: "query",
          name: "verificationResult",
          schema: {
            type: "string",
            enum: ["TRUE", "FALSE", "NEEDS_REVIEW", "PARTIALLY_TRUE", "UNVERIFIABLE", "MISLEADING"]
          },
          description: "Filter by verification result"
        },
        {
          in: "query",
          name: "language",
          schema: {
            type: "string",
            enum: ["en", "hi"]
          },
          description: "Filter by language"
        }
      ],
      responses: {
        200: {
          description: "Public fact-checks retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/FactCheckListResponse"
              }
            }
          }
        },
        400: {
          description: "Invalid query parameters",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        }
      }
    }
  },

  "/api/fact-check/search": {
    get: {
      tags: ["Fact Check"],
      summary: "Search fact-checks",
      description: "Search through fact-checks using text search. Rate limited to prevent abuse.",
      operationId: "searchFactChecks",
      parameters: [
        {
          in: "query",
          name: "q",
          required: true,
          schema: {
            type: "string",
            minLength: 3,
            maxLength: 200
          },
          description: "Search query"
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
          description: "Number of results per page"
        },
        {
          in: "query",
          name: "language",
          schema: {
            type: "string",
            enum: ["en", "hi"]
          },
          description: "Filter by language"
        }
      ],
      responses: {
        200: {
          description: "Search completed successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/FactCheckSearchResponse"
              }
            }
          }
        },
        400: {
          description: "Invalid search query",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        },
        429: {
          description: "Search rate limit exceeded",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        }
      }
    }
  },

  "/api/fact-check/languages": {
    get: {
      tags: ["Fact Check"],
      summary: "Get supported languages",
      description: "Get list of languages supported by the fact-checking service",
      operationId: "getSupportedLanguages",
      responses: {
        200: {
          description: "Supported languages retrieved successfully",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/SupportedLanguages"
              }
            }
          }
        }
      }
    }
  }
};