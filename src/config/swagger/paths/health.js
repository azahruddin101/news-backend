/**
 * Health and Root API Paths
 * Contains health check and root endpoint documentation
 */

module.exports = {
  "/": {
    get: {
      tags: ["Health"],
      summary: "API Root",
      description: "Get basic API information",
      responses: {
        200: {
          description: "API information",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  message: {
                    type: "string",
                    example: "News Portal API is running!",
                  },
                  version: {
                    type: "string",
                    example: "1.0.0",
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  
  "/api/health": {
    get: {
      tags: ["Health"],
      summary: "Health Check",
      description: "Check API health status",
      responses: {
        200: {
          description: "API health status",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/HealthCheck",
              },
            },
          },
        },
      },
    },
  },

  "/api/health/database": {
    get: {
      tags: ["Health"],
      summary: "Database Health Check",
      description: "Check database connection and pool statistics",
      responses: {
        200: {
          description: "Database health status with connection pool information",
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
                    example: "Database connection is healthy",
                  },
                  data: {
                    type: "object",
                    properties: {
                      status: {
                        type: "string",
                        example: "connected",
                      },
                      readyState: {
                        type: "number",
                        example: 1,
                        description: "0=disconnected, 1=connected, 2=connecting, 3=disconnecting",
                      },
                      host: {
                        type: "string",
                        example: "localhost",
                      },
                      port: {
                        type: "number",
                        example: 27017,
                      },
                      database: {
                        type: "string",
                        example: "newsportal",
                      },
                      collections: {
                        type: "number",
                        example: 7,
                        description: "Number of collections in database",
                      },
                      models: {
                        type: "number",
                        example: 7,
                        description: "Number of Mongoose models registered",
                      },
                      timestamp: {
                        type: "string",
                        format: "date-time",
                        example: "2024-01-15T10:30:00.000Z",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        503: {
          description: "Database connection error",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: {
                    type: "boolean",
                    example: false,
                  },
                  message: {
                    type: "string",
                    example: "Database connection is not available",
                  },
                  error: {
                    type: "string",
                    example: "DATABASE_UNAVAILABLE",
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};