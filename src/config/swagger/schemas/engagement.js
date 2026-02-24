/**
 * Engagement System Schemas
 * Comprehensive schemas for likes and comments functionality
 */

module.exports = {
  // ==========================================
  // LIKE SCHEMAS
  // ==========================================

  Like: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description: 'Unique like ID',
        example: '64f8b2c3e1234567890abcde'
      },
      user: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'User ID who liked',
            example: '64f8b2c3e1234567890abcdf'
          },
          name: {
            type: 'string',
            description: 'User name',
            example: 'John Doe'
          },
          role: {
            type: 'string',
            enum: ['USER', 'REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'],
            description: 'User role',
            example: 'USER'
          }
        }
      },
      news: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'News article ID',
            example: '64f8b2c3e1234567890abce0'
          },
          title: {
            type: 'string',
            description: 'News article title',
            example: 'Breaking: Major Technology Breakthrough'
          },
          slug: {
            type: 'string',
            description: 'News article slug',
            example: 'breaking-major-technology-breakthrough'
          }
        }
      },
      likedAt: {
        type: 'string',
        format: 'date-time',
        description: 'When the like was created',
        example: '2024-07-28T10:30:00.000Z'
      },
      createdAt: {
        type: 'string',
        format: 'date-time',
        description: 'Like creation timestamp',
        example: '2024-07-28T10:30:00.000Z'
      }
    },
    required: ['id', 'user', 'news', 'likedAt', 'createdAt']
  },

  LikeStatus: {
    type: 'object',
    properties: {
      liked: {
        type: 'boolean',
        description: 'Whether user has liked the article',
        example: true
      },
      likeCount: {
        type: 'integer',
        description: 'Total number of likes on the article',
        example: 42
      },
      likedAt: {
        type: 'string',
        format: 'date-time',
        nullable: true,
        description: 'When user liked the article (null if not liked)',
        example: '2024-07-28T10:30:00.000Z'
      }
    },
    required: ['liked', 'likeCount']
  },

  LikeToggleResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true
      },
      message: {
        type: 'string',
        example: 'Article liked successfully'
      },
      data: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['liked', 'unliked', 'no_change'],
            description: 'Action performed',
            example: 'liked'
          },
          liked: {
            type: 'boolean',
            description: 'Current like status',
            example: true
          },
          likeCount: {
            type: 'integer',
            description: 'Updated like count',
            example: 43
          },
          news: {
            type: 'object',
            properties: {
              id: { type: 'string', example: '64f8b2c3e1234567890abce0' },
              title: { type: 'string', example: 'Breaking News Article' },
              slug: { type: 'string', example: 'breaking-news-article' },
              likes: { type: 'integer', example: 43 }
            }
          }
        }
      }
    }
  },

  LikesListResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true
      },
      message: {
        type: 'string',
        example: 'Likes retrieved successfully'
      },
      data: {
        type: 'object',
        properties: {
          likes: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/Like'
            }
          },
          pagination: {
            $ref: '#/components/schemas/PaginationMeta'
          },
          userLiked: {
            type: 'boolean',
            description: 'Whether current user has liked (if authenticated)',
            example: false
          },
          news: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              slug: { type: 'string' }
            }
          }
        }
      }
    }
  },

  LikeAnalytics: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true
      },
      message: {
        type: 'string',
        example: 'Like analytics retrieved successfully'
      },
      data: {
        type: 'object',
        properties: {
          totalLikes: {
            type: 'integer',
            description: 'Total likes in time period',
            example: 156
          },
          timeline: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                _id: {
                  type: 'string',
                  description: 'Date/time period',
                  example: '2024-07-28'
                },
                count: {
                  type: 'integer',
                  description: 'Likes in this period',
                  example: 12
                }
              }
            }
          },
          recentLikes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                user: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    role: { type: 'string' }
                  }
                },
                likedAt: {
                  type: 'string',
                  format: 'date-time'
                }
              }
            }
          },
          news: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              slug: { type: 'string' }
            }
          }
        }
      }
    }
  },

  // ==========================================
  // COMMENT SCHEMAS
  // ==========================================

  Comment: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description: 'Unique comment ID',
        example: '64f8b2c3e1234567890abce1'
      },
      content: {
        type: 'string',
        description: 'Comment content',
        maxLength: 1000,
        example: 'This is a great article! Thanks for sharing this information.'
      },
      user: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'User ID who commented',
            example: '64f8b2c3e1234567890abcdf'
          },
          name: {
            type: 'string',
            description: 'User name',
            example: 'Jane Smith'
          },
          role: {
            type: 'string',
            enum: ['USER', 'REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'],
            description: 'User role',
            example: 'USER'
          },
          profileImage: {
            type: 'string',
            nullable: true,
            description: 'User profile image URL',
            example: '/uploads/profiles/user123.jpg'
          }
        }
      },
      news: {
        type: 'string',
        description: 'News article ID',
        example: '64f8b2c3e1234567890abce0'
      },
      parentComment: {
        type: 'string',
        nullable: true,
        description: 'Parent comment ID for replies',
        example: '64f8b2c3e1234567890abce2'
      },
      threadLevel: {
        type: 'integer',
        minimum: 0,
        maximum: 3,
        description: 'Thread depth level (0=top-level, 1-3=replies)',
        example: 0
      },
      status: {
        type: 'string',
        enum: ['active', 'pending', 'approved', 'hidden', 'deleted', 'reported'],
        description: 'Comment moderation status',
        example: 'active'
      },
      likeCount: {
        type: 'integer',
        minimum: 0,
        description: 'Number of likes on this comment',
        example: 5
      },
      replyCount: {
        type: 'integer',
        minimum: 0,
        description: 'Number of replies to this comment',
        example: 2
      },
      isEdited: {
        type: 'boolean',
        description: 'Whether comment has been edited',
        example: false
      },
      lastEditedAt: {
        type: 'string',
        format: 'date-time',
        nullable: true,
        description: 'When comment was last edited',
        example: null
      },
      createdAt: {
        type: 'string',
        format: 'date-time',
        description: 'Comment creation timestamp',
        example: '2024-07-28T11:15:00.000Z'
      },
      updatedAt: {
        type: 'string',
        format: 'date-time',
        description: 'Comment last update timestamp',
        example: '2024-07-28T11:15:00.000Z'
      },
      replies: {
        type: 'array',
        description: 'Nested replies (if included)',
        items: {
          $ref: '#/components/schemas/Comment'
        }
      },
      hasMoreReplies: {
        type: 'boolean',
        description: 'Whether there are more replies to load',
        example: false
      }
    },
    required: ['id', 'content', 'user', 'news', 'threadLevel', 'status', 'likeCount', 'replyCount', 'isEdited', 'createdAt', 'updatedAt']
  },

  CommentCreateRequest: {
    type: 'object',
    properties: {
      content: {
        type: 'string',
        minLength: 1,
        maxLength: 1000,
        description: 'Comment content',
        example: 'This is a very insightful article. Thank you for sharing!'
      },
      userAgent: {
        type: 'string',
        maxLength: 500,
        description: 'Optional user agent for analytics',
        example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      ipAddress: {
        type: 'string',
        maxLength: 45,
        description: 'Optional IP address for analytics',
        example: '192.168.1.1'
      }
    },
    required: ['content']
  },

  CommentUpdateRequest: {
    type: 'object',
    properties: {
      content: {
        type: 'string',
        minLength: 1,
        maxLength: 1000,
        description: 'Updated comment content',
        example: 'This is an updated version of my comment with additional thoughts.'
      },
      reason: {
        type: 'string',
        maxLength: 200,
        description: 'Optional reason for editing',
        example: 'Fixed typos and added clarification'
      }
    },
    required: ['content']
  },

  CommentResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true
      },
      message: {
        type: 'string',
        example: 'Comment created successfully'
      },
      data: {
        type: 'object',
        properties: {
          comment: {
            $ref: '#/components/schemas/Comment'
          }
        }
      }
    }
  },

  CommentsListResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true
      },
      message: {
        type: 'string',
        example: 'Comments retrieved successfully'
      },
      data: {
        type: 'object',
        properties: {
          comments: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/Comment'
            }
          },
          pagination: {
            $ref: '#/components/schemas/PaginationMeta'
          },
          news: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              slug: { type: 'string' },
              commentCount: { type: 'integer' }
            }
          }
        }
      }
    }
  },

  CommentModerationRequest: {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: ['approve', 'hide', 'delete'],
        description: 'Moderation action to perform',
        example: 'approve'
      },
      reason: {
        type: 'string',
        maxLength: 300,
        description: 'Reason for moderation action',
        example: 'Comment approved after review - meets community guidelines'
      }
    },
    required: ['action', 'reason']
  },

  CommentModerationResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true
      },
      message: {
        type: 'string',
        example: 'Comment approved successfully'
      },
      data: {
        type: 'object',
        properties: {
          comment: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string' },
              moderatedBy: { type: 'string' },
              moderatedAt: { type: 'string', format: 'date-time' },
              reason: { type: 'string' }
            }
          }
        }
      }
    }
  },

  CommentThread: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true
      },
      message: {
        type: 'string',
        example: 'Comment thread retrieved successfully'
      },
      data: {
        type: 'object',
        properties: {
          thread: {
            allOf: [
              { $ref: '#/components/schemas/Comment' },
              {
                type: 'object',
                properties: {
                  replies: {
                    type: 'array',
                    description: 'Complete nested reply structure',
                    items: {
                      $ref: '#/components/schemas/Comment'
                    }
                  }
                }
              }
            ]
          }
        }
      }
    }
  },

  // ==========================================
  // ENGAGEMENT ANALYTICS SCHEMAS
  // ==========================================

  EngagementMetrics: {
    type: 'object',
    properties: {
      newsId: {
        type: 'string',
        description: 'News article ID',
        example: '64f8b2c3e1234567890abce0'
      },
      metrics: {
        type: 'object',
        properties: {
          likes: {
            type: 'integer',
            description: 'Total likes count',
            example: 45
          },
          comments: {
            type: 'integer',
            description: 'Total comments count',
            example: 12
          },
          views: {
            type: 'integer',
            description: 'Total views count',
            example: 1250
          },
          shares: {
            type: 'integer',
            description: 'Total shares count',
            example: 8
          }
        }
      },
      userEngagement: {
        type: 'object',
        nullable: true,
        description: 'User-specific engagement (if authenticated)',
        properties: {
          liked: {
            type: 'boolean',
            example: true
          },
          likedAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            example: '2024-07-28T10:30:00.000Z'
          },
          commented: {
            type: 'boolean',
            example: false
          },
          lastCommentAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            example: null
          }
        }
      },
      engagementRate: {
        type: 'number',
        description: 'Engagement rate percentage',
        example: 5.2
      },
      lastUpdated: {
        type: 'string',
        format: 'date-time',
        description: 'When metrics were last calculated',
        example: '2024-07-28T12:00:00.000Z'
      }
    }
  },

  EngagementTrends: {
    type: 'object',
    properties: {
      newsId: {
        type: 'string',
        example: '64f8b2c3e1234567890abce0'
      },
      timeRange: {
        type: 'object',
        properties: {
          startDate: {
            type: 'string',
            format: 'date-time',
            example: '2024-07-01T00:00:00.000Z'
          },
          endDate: {
            type: 'string',
            format: 'date-time',
            example: '2024-07-28T23:59:59.000Z'
          }
        }
      },
      granularity: {
        type: 'string',
        enum: ['hour', 'day', 'week'],
        example: 'day'
      },
      trends: {
        type: 'object',
        properties: {
          likes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                date: { type: 'string', example: '2024-07-28' },
                count: { type: 'integer', example: 5 }
              }
            }
          },
          comments: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                date: { type: 'string', example: '2024-07-28' },
                count: { type: 'integer', example: 2 }
              }
            }
          }
        }
      }
    }
  },

  // ==========================================
  // ERROR SCHEMAS
  // ==========================================

  EngagementError: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: false
      },
      message: {
        type: 'string',
        example: 'Engagement operation failed'
      },
      error: {
        type: 'string',
        enum: [
          'NEWS_NOT_FOUND',
          'COMMENT_NOT_FOUND',
          'PREMIUM_REQUIRED',
          'RATE_LIMIT_EXCEEDED',
          'VALIDATION_ERROR',
          'AUTHENTICATION_REQUIRED',
          'INSUFFICIENT_PERMISSIONS',
          'MAX_THREAD_DEPTH',
          'COMMENT_INACTIVE'
        ],
        example: 'NEWS_NOT_FOUND'
      },
      details: {
        type: 'string',
        description: 'Additional error details',
        example: 'The requested news article could not be found'
      }
    }
  },

  RateLimitError: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: false
      },
      message: {
        type: 'string',
        example: 'Too many requests, please try again later'
      },
      error: {
        type: 'string',
        example: 'RATE_LIMIT_EXCEEDED'
      },
      retryAfter: {
        type: 'integer',
        description: 'Seconds until rate limit resets',
        example: 60
      }
    }
  }
};