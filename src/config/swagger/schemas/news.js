/**
 * News-related Swagger Schemas
 * Contains all news management related schemas including media, geolocation, SEO, and responses
 */

module.exports = {
  News: {
    type: "object",
    properties: {
      id: {
        type: "string",
        example: "64f5a8b8c2e4f7a2c8d9e1b2",
      },
      title: {
        type: "string",
        example: "Breaking News: Major Event Happening",
      },
      slug: {
        type: "string",
        example: "breaking-news-major-event-happening",
      },
      description: {
        type: "string",
        example: "This is a detailed description of the news article...",
      },
      category: {
        type: "string",
        description: "Category ObjectId. Use /categories endpoint to fetch valid category IDs.",
        example: "60f7c2b8e1d2c81234567890",
      },
      tags: {
        type: "array",
        items: {
          type: "string",
        },
        example: ["politics", "government", "policy"],
      },
      language: {
        type: "string",
        enum: ["Hindi", "English", "Punjabi", "Urdu", "Bengali"],
        example: "Hindi",
      },
      accessType: {
        type: "string",
        enum: ["free", "premium"],
        example: "free",
      },
      media: {
        type: "array",
        items: {
          $ref: "#/components/schemas/MediaItem",
        },
      },
      geotag: {
        $ref: "#/components/schemas/Geotag",
      },
      submissionLocation: {
        $ref: "#/components/schemas/SubmissionLocation",
      },
      status: {
        type: "string",
        enum: ["draft", "pending", "published", "rejected"],
        example: "published",
      },
      publishingDate: {
        type: "string",
        format: "date-time",
      },
      seo: {
        $ref: "#/components/schemas/SEO",
      },
      reporter: {
        $ref: "#/components/schemas/User",
      },
      editor: {
        $ref: "#/components/schemas/User",
      },
      views: {
        type: "integer",
        example: 1250,
      },
      likes: {
        type: "integer",
        example: 45,
      },
      shares: {
        type: "integer",
        example: 23,
      },
      featured: {
        type: "boolean",
        example: false,
      },
      trending: {
        type: "boolean",
        example: true,
      },
      breaking: {
        type: "boolean",
        example: false,
      },
      sponsored: {
        type: "boolean",
        example: false,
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

  NewsSubmission: {
    type: "object",
    required: ["title", "description", "category"],
    properties: {
      title: {
        type: "string",
        minLength: 10,
        maxLength: 200,
        example: "Breaking News: Major Event Happening",
      },
      description: {
        type: "string",
        minLength: 50,
        maxLength: 10000,
        example: "This is a detailed description of the news article that provides comprehensive information about the event...",
      },
      category: {
        type: "string",
        description: "Category ObjectId. Use /categories endpoint to fetch valid category IDs.",
        example: "60f7c2b8e1d2c81234567890",
      },
      tags: {
        type: "array",
        items: {
          type: "string",
        },
        maxItems: 10,
        example: ["politics", "government", "policy"],
      },
      language: {
        type: "string",
        enum: ["Hindi", "English", "Punjabi", "Urdu", "Bengali"],
        default: "Hindi",
        example: "Hindi",
      },
      accessType: {
        type: "string",
        enum: ["free", "premium"],
        default: "free",
        example: "free",
      },
      geotag: {
        $ref: "#/components/schemas/GeotagInput",
      },
      seo: {
        $ref: "#/components/schemas/SEOInput",
      },
      monetization: {
        $ref: "#/components/schemas/Monetization",
      },
    },
  },

  MediaItem: {
    type: "object",
    properties: {
      url: {
        type: "string",
        example: "/uploads/news/images/image_1640995200000_a1b2c3d4.jpg",
      },
      type: {
        type: "string",
        enum: ["image", "video"],
        example: "image",
      },
      caption: {
        type: "string",
        maxLength: 200,
        example: "Caption for the media item",
      },
      altText: {
        type: "string",
        maxLength: 100,
        example: "Alternative text for accessibility",
      },
      filename: {
        type: "string",
        example: "image_1640995200000_a1b2c3d4.jpg",
      },
      originalname: {
        type: "string",
        example: "breaking-news-photo.jpg",
      },
      size: {
        type: "integer",
        example: 1024000,
      },
    },
  },

  Geotag: {
    type: "object",
    properties: {
      district: {
        type: "string",
        example: "New Delhi",
      },
      city: {
        type: "string",
        example: "Delhi",
      },
      state: {
        type: "string",
        example: "Delhi",
      },
      coordinates: {
        type: "object",
        properties: {
          latitude: {
            type: "number",
            example: 28.6139,
          },
          longitude: {
            type: "number",
            example: 77.209,
          },
        },
      },
    },
  },

  GeotagInput: {
    type: "object",
    properties: {
      district: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        example: "New Delhi",
      },
      city: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        example: "Delhi",
      },
      state: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        example: "Delhi",
      },
      coordinates: {
        type: "object",
        properties: {
          latitude: {
            type: "number",
            minimum: -90,
            maximum: 90,
            example: 28.6139,
          },
          longitude: {
            type: "number",
            minimum: -180,
            maximum: 180,
            example: 77.209,
          },
        },
      },
    },
  },

  SubmissionLocation: {
    type: "object",
    properties: {
      ip: {
        type: "string",
        example: "203.192.12.34",
      },
      country: {
        type: "string",
        example: "India",
      },
      region: {
        type: "string",
        example: "Delhi",
      },
      city: {
        type: "string",
        example: "New Delhi",
      },
      coordinates: {
        type: "object",
        properties: {
          latitude: {
            type: "number",
            example: 28.6139,
          },
          longitude: {
            type: "number",
            example: 77.209,
          },
        },
      },
      timezone: {
        type: "string",
        example: "Asia/Kolkata",
      },
    },
  },

  SEO: {
    type: "object",
    properties: {
      metaTitle: {
        type: "string",
        maxLength: 70,
        example: "Breaking News: Major Event - News Portal",
      },
      metaDescription: {
        type: "string",
        maxLength: 160,
        example: "Comprehensive coverage of the major event happening today with detailed analysis and expert opinions.",
      },
      keywords: {
        type: "array",
        items: {
          type: "string",
        },
        maxItems: 15,
        example: ["news", "breaking", "politics", "government"],
      },
      canonicalUrl: {
        type: "string",
        example: "https://newsportal.com/news/breaking-news-major-event-happening",
      },
    },
  },

  SEOInput: {
    type: "object",
    properties: {
      metaTitle: {
        type: "string",
        maxLength: 70,
        example: "Breaking News: Major Event - News Portal",
      },
      metaDescription: {
        type: "string",
        maxLength: 160,
        example: "Comprehensive coverage of the major event happening today.",
      },
      keywords: {
        type: "array",
        items: {
          type: "string",
        },
        maxItems: 15,
        example: ["news", "breaking", "politics"],
      },
    },
  },

  Monetization: {
    type: "object",
    properties: {
      enableAds: {
        type: "boolean",
        default: false,
        example: false,
      },
      sponsoredContent: {
        type: "boolean",
        default: false,
        example: false,
      },
    },
  },

  NewsResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "News retrieved successfully",
      },
      data: {
        type: "object",
        properties: {
          news: {
            $ref: "#/components/schemas/News",
          },
        },
      },
    },
  },

  PaginatedNews: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "News articles retrieved successfully",
      },
      data: {
        type: "object",
        properties: {
          news: {
            type: "array",
            items: {
              $ref: "#/components/schemas/News",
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
              totalNews: {
                type: "integer",
                example: 50,
              },
              hasNext: {
                type: "boolean",
                example: true,
              },
              hasPrev: {
                type: "boolean",
                example: false,
              },
              limit: {
                type: "integer",
                example: 10,
              },
            },
          },
        },
      },
    },
  },

  NewsStats: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "News statistics retrieved successfully",
      },
      data: {
        type: "object",
        properties: {
          stats: {
            type: "object",
            properties: {
              statusStats: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    _id: {
                      type: "string",
                      example: "published",
                    },
                    count: {
                      type: "integer",
                      example: 45,
                    },
                    totalViews: {
                      type: "integer",
                      example: 12500,
                    },
                    totalLikes: {
                      type: "integer",
                      example: 890,
                    },
                    totalShares: {
                      type: "integer",
                      example: 234,
                    },
                  },
                },
              },
              categoryStats: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    _id: {
                      type: "string",
                      example: "Politics",
                    },
                    count: {
                      type: "integer",
                      example: 15,
                    },
                  },
                },
              },
              accessTypeStats: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    _id: {
                      type: "string",
                      example: "free",
                    },
                    count: {
                      type: "integer",
                      example: 40,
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
};