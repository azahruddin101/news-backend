/**
 * Subscription Routes Documentation
 * All subscription management endpoints
 */

module.exports = {
  '/api/subscriptions/plans': {
    get: {
      summary: 'Get available subscription plans',
      tags: ['Subscriptions'],
      responses: {
        200: {
          description: 'Subscription plans retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  plans: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        price: { type: 'number' },
                        duration: { type: 'string' },
                        features: { type: 'array', items: { type: 'string' } },
                        isActive: { type: 'boolean' }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  },

  '/api/subscriptions/plans/{planId}': {
    get: {
      summary: 'Get specific subscription plan details',
      tags: ['Subscriptions'],
      parameters: [
        {
          in: 'path',
          name: 'planId',
          required: true,
          schema: { 
            type: 'string',
            enum: ['basic', 'premium_monthly', 'premium_yearly', 'enterprise']
          },
          description: 'Subscription plan ID'
        }
      ],
      responses: {
        200: {
          description: 'Plan details retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  plan: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      price: { type: 'number' },
                      duration: { type: 'string' },
                      features: { type: 'array', items: { type: 'string' } },
                      description: { type: 'string' },
                      isActive: { type: 'boolean' }
                    }
                  }
                }
              }
            }
          }
        },
        404: { description: 'Plan not found' }
      }
    }
  },

  '/api/subscriptions/validate-access': {
    get: {
      summary: 'Validate content access for current user',
      tags: ['Subscriptions'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'query',
          name: 'contentType',
          schema: { type: 'string', enum: ['premium', 'free'] },
          description: 'Type of content to validate access for'
        }
      ],
      responses: {
        200: {
          description: 'Access validation result',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  hasAccess: { type: 'boolean' },
                  subscription: {
                    type: 'object',
                    properties: {
                      plan: { type: 'string' },
                      status: { type: 'string' },
                      expiresAt: { type: 'string', format: 'date-time' }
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
  },

  '/api/subscriptions/status': {
    get: {
      summary: 'Get user subscription status',
      tags: ['Subscriptions'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Subscription status retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  subscription: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      plan: { type: 'string' },
                      status: { type: 'string', enum: ['active', 'inactive', 'expired', 'cancelled'] },
                      startDate: { type: 'string', format: 'date-time' },
                      expiresAt: { type: 'string', format: 'date-time' },
                      autoRenew: { type: 'boolean' }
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
  },

  '/api/subscriptions/upgrade': {
    post: {
      summary: 'Upgrade subscription plan',
      tags: ['Subscriptions'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['planId'],
              properties: {
                planId: { 
                  type: 'string',
                  enum: ['premium_monthly', 'premium_yearly', 'enterprise'],
                  description: 'Subscription plan to upgrade to'
                },
                paymentDetails: {
                  type: 'object',
                  properties: {
                    paymentId: { type: 'string', description: 'Payment transaction ID' },
                    paymentMethod: { 
                      type: 'string',
                      enum: ['card', 'upi', 'netbanking', 'wallet'],
                      description: 'Payment method used'
                    },
                    transactionId: { type: 'string', description: 'Payment gateway transaction ID' },
                    amount: { type: 'number', description: 'Payment amount' }
                  }
                }
              }
            }
          }
        }
      },
      responses: {
        200: { description: 'Subscription upgraded successfully' },
        400: { description: 'Invalid plan or payment method' },
        401: { description: 'Unauthorized' }
      }
    }
  },

  '/api/subscriptions/downgrade': {
    post: {
      summary: 'Downgrade subscription plan',
      tags: ['Subscriptions'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['planId'],
              properties: {
                planId: { type: 'string' },
                reason: { type: 'string' }
              }
            }
          }
        }
      },
      responses: {
        200: { description: 'Subscription downgraded successfully' },
        400: { description: 'Invalid plan' },
        401: { description: 'Unauthorized' }
      }
    }
  },

  '/api/subscriptions/cancel': {
    post: {
      summary: 'Cancel subscription',
      tags: ['Subscriptions'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                reason: { type: 'string' },
                immediate: { type: 'boolean', default: false }
              }
            }
          }
        }
      },
      responses: {
        200: { description: 'Subscription cancelled successfully' },
        401: { description: 'Unauthorized' }
      }
    }
  },

  '/api/subscriptions/renew': {
    post: {
      summary: 'Renew subscription',
      tags: ['Subscriptions'],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['planId', 'paymentDetails'],
              properties: {
                planId: {
                  type: 'string',
                  enum: ['premium_monthly', 'premium_yearly', 'enterprise'],
                  description: 'Plan to renew with'
                },
                paymentDetails: {
                  type: 'object',
                  required: ['paymentId', 'amount'],
                  properties: {
                    paymentId: { type: 'string', description: 'Payment transaction ID' },
                    paymentMethod: { 
                      type: 'string',
                      enum: ['card', 'upi', 'netbanking', 'wallet'],
                      description: 'Payment method used'
                    },
                    transactionId: { type: 'string', description: 'Payment gateway transaction ID' },
                    amount: { type: 'number', description: 'Renewal payment amount' }
                  }
                }
              }
            }
          }
        }
      },
      responses: {
        200: { description: 'Subscription renewed successfully' },
        400: { description: 'Invalid payment method' },
        401: { description: 'Unauthorized' }
      }
    }
  },

  '/api/subscriptions/history': {
    get: {
      summary: 'Get subscription history',
      tags: ['Subscriptions'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'query',
          name: 'page',
          schema: { type: 'integer', default: 1 }
        },
        {
          in: 'query',
          name: 'limit',
          schema: { type: 'integer', default: 10 }
        }
      ],
      responses: {
        200: {
          description: 'Subscription history retrieved successfully',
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
                        id: { type: 'string' },
                        plan: { type: 'string' },
                        action: { type: 'string' },
                        date: { type: 'string', format: 'date-time' },
                        amount: { type: 'number' }
                      }
                    }
                  },
                  pagination: { type: 'object' }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' }
      }
    }
  },

  '/api/subscriptions/analytics': {
    get: {
      summary: 'Get subscription analytics',
      tags: ['Subscriptions'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Subscription analytics retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  analytics: {
                    type: 'object',
                    properties: {
                      totalSubscribers: { type: 'number' },
                      activeSubscribers: { type: 'number' },
                      revenue: { type: 'number' },
                      churnRate: { type: 'number' },
                      planDistribution: { type: 'object' }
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

  // Admin Routes
  '/api/subscriptions/admin/users/{userId}': {
    get: {
      summary: 'Get user subscription details (Admin)',
      tags: ['Subscriptions', 'Admin'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'path',
          name: 'userId',
          required: true,
          schema: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
          description: 'MongoDB ObjectId of the user'
        }
      ],
      responses: {
        200: {
          description: 'User subscription details retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  data: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' },
                      currentPlan: { $ref: '#/components/schemas/SubscriptionPlan' },
                      subscriptionDetails: {
                        type: 'object',
                        properties: {
                          startDate: { type: 'string', format: 'date-time' },
                          endDate: { type: 'string', format: 'date-time' },
                          daysRemaining: { type: 'number' },
                          isActive: { type: 'boolean' },
                          isPremium: { type: 'boolean' }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: 'Unauthorized' },
        403: { description: 'Insufficient permissions' },
        404: { description: 'User not found' }
      }
    }
  },

  '/api/subscriptions/admin/users/{userId}/upgrade': {
    post: {
      summary: 'Upgrade user subscription (Admin)',
      tags: ['Subscriptions', 'Admin'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'path',
          name: 'userId',
          required: true,
          schema: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
          description: 'MongoDB ObjectId of the user'
        }
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['planId'],
              properties: {
                planId: {
                  type: 'string',
                  enum: ['premium_monthly', 'premium_yearly', 'enterprise'],
                  description: 'Plan to upgrade user to'
                },
                reason: {
                  type: 'string',
                  maxLength: 200,
                  description: 'Reason for admin upgrade'
                }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'User subscription upgraded successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' },
                      plan: { $ref: '#/components/schemas/SubscriptionPlan' }
                    }
                  }
                }
              }
            }
          }
        },
        400: { description: 'Invalid plan or user already premium' },
        401: { description: 'Unauthorized' },
        403: { description: 'Insufficient permissions' },
        404: { description: 'User not found' }
      }
    }
  },

  '/api/subscriptions/admin/users/{userId}/downgrade': {
    post: {
      summary: 'Downgrade user subscription (Admin)',
      tags: ['Subscriptions', 'Admin'],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          in: 'path',
          name: 'userId',
          required: true,
          schema: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
          description: 'MongoDB ObjectId of the user'
        }
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['reason'],
              properties: {
                reason: {
                  type: 'string',
                  maxLength: 200,
                  description: 'Reason for admin downgrade'
                }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'User subscription downgraded successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' },
                      plan: { $ref: '#/components/schemas/SubscriptionPlan' }
                    }
                  }
                }
              }
            }
          }
        },
        400: { description: 'User already on free plan' },
        401: { description: 'Unauthorized' },
        403: { description: 'Insufficient permissions' },
        404: { description: 'User not found' }
      }
    }
  }
};