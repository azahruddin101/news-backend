/**
 * AI Routes Documentation
 * All AI-related API endpoints for news content enhancement
 */

module.exports = {
  '/api/ai/news/{id}/suggest-title': {
    post: {
      summary: 'Generate title suggestions for news article or direct content',
      description: 'Supports two modes: (1) ID Mode - provide news article ID to enhance stored content, (2) Direct Content Mode - provide title in request body with any placeholder ID (e.g., "generate")',
      tags: ['AI'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'path',
          name: 'id',
          required: true,
          schema: { type: 'string' },
          description: 'News article ID or "generate" for direct content mode'
        }
      ],
      requestBody: {
        description: 'Optional request body for direct content mode',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                title: {
                  type: 'string',
                  description: 'Title text to enhance (enables direct content mode)',
                  example: 'Government announces new policy changes'
                },
                description: {
                  type: 'string',
                  description: 'Optional description for additional context'
                },
                language: {
                  type: 'string',
                  description: 'Language for AI generation',
                  enum: ['English', 'Hindi', 'Punjabi', 'Urdu', 'Bengali']
                },
                category: {
                  type: 'string',
                  description: 'News category for context'
                }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'Title suggestions generated successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  suggestions: {
                    type: 'array',
                    items: { type: 'string' }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        404: { description: 'News article not found (only in ID mode)' }
      }
    }
  },

  '/api/ai/news/{id}/suggest-description': {
    post: {
      summary: 'Generate description suggestions for news article or direct content',
      description: 'Supports two modes: (1) ID Mode - provide news article ID to enhance stored content, (2) Direct Content Mode - provide description in request body with any placeholder ID (e.g., "generate")',
      tags: ['AI'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'path',
          name: 'id',
          required: true,
          schema: { type: 'string' },
          description: 'News article ID or "generate" for direct content mode'
        }
      ],
      requestBody: {
        description: 'Optional request body for direct content mode',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                description: {
                  type: 'string',
                  description: 'Description text to enhance (enables direct content mode)',
                  example: 'The government has announced major policy reforms affecting education and healthcare.'
                },
                title: {
                  type: 'string',
                  description: 'Optional title for additional context'
                },
                language: {
                  type: 'string',
                  description: 'Language for AI generation',
                  enum: ['English', 'Hindi', 'Punjabi', 'Urdu', 'Bengali']
                },
                category: {
                  type: 'string',
                  description: 'News category for context'
                }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'Description suggestions generated successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  suggestions: {
                    type: 'array',
                    items: { type: 'string' }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        404: { description: 'News article not found (only in ID mode)' }
      }
    }
  },

  '/api/ai/news/{id}/suggestions': {
    get: {
      summary: 'Get AI suggestions for news article',
      tags: ['AI'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'path',
          name: 'id',
          required: true,
          schema: { type: 'string' },
          description: 'News article ID'
        }
      ],
      responses: {
        200: {
          description: 'AI suggestions retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  suggestions: {
                    type: 'object',
                    properties: {
                      titles: { type: 'array', items: { type: 'string' } },
                      descriptions: { type: 'array', items: { type: 'string' } }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        404: { description: 'News article not found' }
      }
    },
    delete: {
      summary: 'Clear AI suggestions for news article',
      tags: ['AI'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'path',
          name: 'id',
          required: true,
          schema: { type: 'string' },
          description: 'News article ID'
        }
      ],
      responses: {
        200: { description: 'AI suggestions cleared successfully' },
        401: { description: 'Unauthorized' },
        404: { description: 'News article not found' }
      }
    }
  },

  '/api/ai/news/{id}/edit-history': {
    get: {
      summary: 'Get edit history for news article',
      tags: ['AI'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'path',
          name: 'id',
          required: true,
          schema: { type: 'string' },
          description: 'News article ID'
        }
      ],
      responses: {
        200: {
          description: 'Edit history retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  history: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        timestamp: { type: 'string', format: 'date-time' },
                        field: { type: 'string' },
                        oldValue: { type: 'string' },
                        newValue: { type: 'string' },
                        editedBy: { type: 'string' }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        404: { description: 'News article not found' }
      }
    }
  },

  '/api/ai/usage-stats': {
    get: {
      summary: 'Get AI usage statistics',
      tags: ['AI'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'AI usage statistics retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  stats: {
                    type: 'object',
                    properties: {
                      totalRequests: { type: 'number' },
                      titleSuggestions: { type: 'number' },
                      descriptionSuggestions: { type: 'number' },
                      dailyUsage: { type: 'number' },
                      monthlyUsage: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' }
      }
    }
  }
};