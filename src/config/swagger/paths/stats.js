/**
 * Role Stats Routes Documentation
 * Statistics endpoints for different user roles
 */

module.exports = {
  '/api/stats/reporter': {
    get: {
      summary: 'Get reporter statistics',
      tags: ['Statistics'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Reporter statistics retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  stats: {
                    type: 'object',
                    properties: {
                      totalArticles: { type: 'number' },
                      publishedArticles: { type: 'number' },
                      pendingArticles: { type: 'number' },
                      rejectedArticles: { type: 'number' },
                      totalViews: { type: 'number' },
                      totalLikes: { type: 'number' },
                      averageRating: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        403: { description: 'Insufficient permissions' }
      }
    }
  },

  '/api/stats/editor': {
    get: {
      summary: 'Get editor statistics',
      tags: ['Statistics'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Editor statistics retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  stats: {
                    type: 'object',
                    properties: {
                      articlesReviewed: { type: 'number' },
                      articlesApproved: { type: 'number' },
                      articlesRejected: { type: 'number' },
                      averageReviewTime: { type: 'number' },
                      pendingReviews: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        403: { description: 'Insufficient permissions' }
      }
    }
  },

  '/api/stats/moderator': {
    get: {
      summary: 'Get moderator statistics',
      tags: ['Statistics'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Moderator statistics retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  stats: {
                    type: 'object',
                    properties: {
                      totalModerations: { type: 'number' },
                      userActionsModerated: { type: 'number' },
                      contentModerated: { type: 'number' },
                      flaggedContentReviewed: { type: 'number' },
                      averageResponseTime: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        403: { description: 'Insufficient permissions' }
      }
    }
  },

  '/api/stats/admin': {
    get: {
      summary: 'Get enhanced admin statistics',
      tags: ['Statistics'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Admin statistics retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  stats: {
                    type: 'object',
                    properties: {
                      totalUsers: { type: 'number' },
                      activeUsers: { type: 'number' },
                      totalArticles: { type: 'number' },
                      publishedArticles: { type: 'number' },
                      pendingArticles: { type: 'number' },
                      totalViews: { type: 'number' },
                      systemHealth: { type: 'string' },
                      serverUptime: { type: 'number' },
                      storageUsed: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        403: { description: 'Insufficient permissions' }
      }
    }
  },

  '/api/stats/ai-overview': {
    get: {
      summary: 'Get AI usage overview statistics',
      tags: ['Statistics'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'AI usage overview retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  overview: {
                    type: 'object',
                    properties: {
                      totalAIRequests: { type: 'number' },
                      titleGenerations: { type: 'number' },
                      descriptionGenerations: { type: 'number' },
                      averageResponseTime: { type: 'number' },
                      successRate: { type: 'number' },
                      costPerRequest: { type: 'number' },
                      monthlyCost: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        403: { description: 'Insufficient permissions' }
      }
    }
  }
};