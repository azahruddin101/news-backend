/**
 * Fact Check related Swagger Schemas
 * Contains all fact verification related schemas including sources, analytics, and responses
 */

module.exports = {
  FactCheck: {
    type: "object",
    properties: {
      id: {
        type: "string",
        example: "64f5a8b8c2e4f7a2c8d9e1b2",
        description: "Unique identifier for the fact-check"
      },
      text: {
        type: "string",
        example: "Air India flight crash 260 people died",
        description: "The original text that was fact-checked"
      },
      language: {
        type: "string",
        enum: ["en", "hi"],
        example: "en",
        description: "Language of the text (en=English, hi=Hindi)"
      },
      status: {
        type: "string",
        enum: ["pending", "processing", "verified", "failed"],
        example: "verified",
        description: "Current status of the fact-check"
      },
      credibilityScore: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        example: 20,
        description: "Credibility score from 0-100"
      },
      verificationResult: {
        type: "string",
        enum: ["TRUE", "FALSE", "NEEDS_REVIEW", "PARTIALLY_TRUE", "UNVERIFIABLE", "MISLEADING"],
        example: "NEEDS_REVIEW",
        description: "Result of the fact verification"
      },
      verificationSummary: {
        type: "string",
        example: "Needs Further Review",
        description: "Human-readable verification status"
      },
      reliability: {
        type: "string",
        enum: ["high", "medium", "low", "very_low", "unknown"],
        example: "low",
        description: "Overall reliability assessment"
      },
      aiAnalysis: {
        type: "string",
        example: "The claim \"Air India flight crash 260 people died\" is too vague to verify...",
        description: "AI-generated analysis of the claim"
      },
      sources: {
        type: "array",
        items: {
          $ref: "#/components/schemas/FactCheckSource"
        },
        description: "Sources used for verification"
      },
      confidence: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        example: 40,
        description: "Confidence level of the verification"
      },
      processingTime: {
        type: "integer",
        example: 1514,
        description: "Time taken to process the fact-check (in milliseconds)"
      },
      submittedAt: {
        type: "string",
        format: "date-time",
        example: "2025-07-29T01:41:55.915Z",
        description: "When the fact-check was submitted"
      },
      verifiedAt: {
        type: "string",
        format: "date-time",
        example: "2025-07-29T01:41:57.455Z",
        description: "When the fact-check was completed"
      },
      viewCount: {
        type: "integer",
        minimum: 0,
        example: 42,
        description: "Number of times this fact-check has been viewed"
      },
      shareCount: {
        type: "integer",
        minimum: 0,
        example: 5,
        description: "Number of times this fact-check has been shared"
      },
      isPublic: {
        type: "boolean",
        example: true,
        description: "Whether this fact-check is publicly visible"
      },
      moderationStatus: {
        type: "string",
        enum: ["unmoderated", "approved", "flagged", "hidden"],
        example: "unmoderated",
        description: "Moderation status of the fact-check"
      },
      newsId: {
        type: "string",
        nullable: true,
        example: "507f1f77bcf86cd799439011",
        description: "Optional news article ID for tracking fact-checks"
      },
      news: {
        type: "object",
        nullable: true,
        properties: {
          id: {
            type: "string",
            example: "507f1f77bcf86cd799439011"
          },
          title: {
            type: "string",
            example: "Breaking News: Major Development"
          },
          slug: {
            type: "string",
            example: "breaking-news-major-development"
          }
        },
        description: "News article details if newsId is provided"
      },
      user: {
        type: "object",
        nullable: true,
        properties: {
          id: {
            type: "string",
            example: "64f5a8b8c2e4f7a2c8d9e1b3"
          },
          name: {
            type: "string",
            example: "John Doe"
          },
          role: {
            type: "string",
            example: "USER"
          }
        },
        description: "User who submitted the fact-check (null for guests)"
      }
    }
  },

  FactCheckSource: {
    type: "object",
    properties: {
      url: {
        type: "string",
        format: "uri",
        example: "https://www.pmindia.gov.in/",
        description: "URL of the source"
      },
      name: {
        type: "string",
        example: "Government of India Website",
        description: "Name of the source"
      },
      excerpt: {
        type: "string",
        example: "The official website of the Prime Minister of India...",
        description: "Relevant excerpt from the source"
      },
      relevance: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        example: 100,
        description: "Relevance score of the source"
      }
    }
  },

  FactCheckStats: {
    type: "object",
    properties: {
      totalFactChecks: {
        type: "integer",
        example: 150,
        description: "Total number of fact-checks"
      },
      trueCount: {
        type: "integer",
        example: 45,
        description: "Number of claims verified as true"
      },
      falseCount: {
        type: "integer",
        example: 32,
        description: "Number of claims verified as false"
      },
      needsReviewCount: {
        type: "integer",
        example: 73,
        description: "Number of claims that need review"
      },
      averageCredibilityScore: {
        type: "number",
        format: "float",
        example: 34.5,
        description: "Average credibility score"
      },
      averageConfidence: {
        type: "number",
        format: "float",
        example: 67.2,
        description: "Average confidence level"
      },
      averageProcessingTime: {
        type: "number",
        format: "float",
        example: 2150.5,
        description: "Average processing time in milliseconds"
      }
    }
  },

  FactCheckAnalytics: {
    type: "object",
    properties: {
      id: {
        type: "string",
        example: "64f5a8b8c2e4f7a2c8d9e1b2"
      },
      text: {
        type: "string",
        example: "Air India flight crash 260 people died"
      },
      language: {
        type: "string",
        example: "en"
      },
      status: {
        type: "string",
        example: "verified"
      },
      verificationResult: {
        type: "string",
        example: "NEEDS_REVIEW"
      },
      credibilityScore: {
        type: "integer",
        example: 20
      },
      confidence: {
        type: "integer",
        example: 40
      },
      processingTime: {
        type: "integer",
        example: 1514
      },
      viewCount: {
        type: "integer",
        example: 42
      },
      shareCount: {
        type: "integer",
        example: 5
      },
      submittedAt: {
        type: "string",
        format: "date-time",
        example: "2025-07-29T01:41:55.915Z"
      },
      verifiedAt: {
        type: "string",
        format: "date-time",
        example: "2025-07-29T01:41:57.455Z"
      },
      reliability: {
        type: "string",
        example: "low"
      },
      sourcesCount: {
        type: "integer",
        example: 3,
        description: "Number of sources used for verification"
      },
      user: {
        type: "object",
        nullable: true,
        properties: {
          id: {
            type: "string"
          },
          name: {
            type: "string"
          },
          role: {
            type: "string"
          }
        }
      },
      moderationStatus: {
        type: "string",
        example: "unmoderated"
      }
    }
  },

  FactCheckRequest: {
    type: "object",
    required: ["text"],
    properties: {
      text: {
        type: "string",
        minLength: 10,
        maxLength: 5000,
        example: "Air India flight crash 260 people died",
        description: "Text to fact-check"
      },
      language: {
        type: "string",
        enum: ["en", "hi"],
        default: "en",
        example: "en",
        description: "Language of the text"
      },
      newsId: {
        type: "string",
        example: "507f1f77bcf86cd799439011",
        description: "Optional news article ID for tracking fact-checks"
      }
    }
  },

  FactCheckModeration: {
    type: "object",
    required: ["status"],
    properties: {
      status: {
        type: "string",
        enum: ["unmoderated", "approved", "flagged", "hidden"],
        example: "approved",
        description: "New moderation status"
      },
      notes: {
        type: "string",
        maxLength: 1000,
        example: "Content reviewed and approved for public display",
        description: "Moderation notes"
      },
      isPublic: {
        type: "boolean",
        example: true,
        description: "Whether the fact-check should be publicly visible"
      }
    }
  },

  FactCheckListResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true
      },
      message: {
        type: "string",
        example: "Fact-checks retrieved successfully"
      },
      data: {
        type: "object",
        properties: {
          factChecks: {
            type: "array",
            items: {
              $ref: "#/components/schemas/FactCheck"
            }
          },
          pagination: {
            $ref: "#/components/schemas/Pagination"
          }
        }
      }
    }
  },

  FactCheckSearchResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true
      },
      message: {
        type: "string",
        example: "Search completed successfully"
      },
      data: {
        type: "object",
        properties: {
          query: {
            type: "string",
            example: "Air India crash"
          },
          factChecks: {
            type: "array",
            items: {
              $ref: "#/components/schemas/FactCheck"
            }
          },
          pagination: {
            $ref: "#/components/schemas/Pagination"
          }
        }
      }
    }
  },

  SupportedLanguages: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true
      },
      message: {
        type: "string",
        example: "Supported languages retrieved successfully"
      },
      data: {
        type: "object",
        properties: {
          languages: {
            type: "array",
            items: {
              type: "object",
              properties: {
                code: {
                  type: "string",
                  example: "en"
                },
                name: {
                  type: "string",
                  example: "English"
                },
                nativeName: {
                  type: "string",
                  example: "English"
                }
              }
            }
          },
          default: {
            type: "string",
            example: "en"
          }
        }
      }
    }
  }
};