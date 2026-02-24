/**
 * Ads API Paths
 */

module.exports = {
    '/api/ads/near': {
        get: {
            tags: ['Advertisements'],
            summary: 'Get ads near location',
            parameters: [
                { name: 'lat', in: 'query', required: true, schema: { type: 'number' } },
                { name: 'lng', in: 'query', required: true, schema: { type: 'number' } }
            ],
            responses: {
                200: {
                    description: 'List of nearby active ads',
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    success: { type: 'boolean' },
                                    count: { type: 'number' },
                                    data: { type: 'array', items: { $ref: '#/components/schemas/Ad' } }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    '/api/ads/calculate-price': {
        post: {
            tags: ['Advertisements'],
            summary: 'Calculate ad price',
            security: [{ bearerAuth: [] }],
            requestBody: {
                required: true,
                content: {
                    'application/json': {
                        schema: { $ref: '#/components/schemas/AdPriceCalculation' }
                    }
                }
            },
            responses: {
                200: {
                    description: 'Calculated price',
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    success: { type: 'boolean' },
                                    data: {
                                        type: 'object',
                                        properties: { price: { type: 'number' } }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    '/api/ads': {
        post: {
            tags: ['Advertisements'],
            summary: 'Create new ad',
            security: [{ bearerAuth: [] }],
            requestBody: {
                content: {
                    'multipart/form-data': {
                        schema: { $ref: '#/components/schemas/AdCreate' }
                    }
                }
            },
            responses: {
                201: {
                    description: 'Ad created successfully',
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    success: { type: 'boolean' },
                                    data: { $ref: '#/components/schemas/Ad' }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    '/api/ads/my-ads': {
        get: {
            tags: ['Advertisements'],
            summary: 'Get current user\'s ads',
            security: [{ bearerAuth: [] }],
            responses: {
                200: {
                    description: 'User\'s ads',
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    success: { type: 'boolean' },
                                    count: { type: 'number' },
                                    data: { type: 'array', items: { $ref: '#/components/schemas/Ad' } }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    '/api/ads/{id}': {
        patch: {
            tags: ['Advertisements'],
            summary: 'Edit ad (Pending only)',
            security: [{ bearerAuth: [] }],
            parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
            requestBody: {
                content: {
                    'multipart/form-data': {
                        schema: { $ref: '#/components/schemas/AdCreate' }
                    }
                }
            },
            responses: {
                200: {
                    description: 'Ad updated',
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    success: { type: 'boolean' },
                                    data: { $ref: '#/components/schemas/Ad' }
                                }
                            }
                        }
                    }
                }
            }
        },
        delete: {
            tags: ['Advertisements'],
            summary: 'Cancel/Delete ad',
            security: [{ bearerAuth: [] }],
            parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
            responses: {
                200: {
                    description: 'Ad deleted',
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: { success: { type: 'boolean' } }
                            }
                        }
                    }
                }
            }
        }
    },
    '/api/ads/admin/all': {
        get: {
            tags: ['Admin', 'Advertisements'],
            summary: 'Get all ads (Admin)',
            security: [{ bearerAuth: [] }],
            parameters: [
                { name: 'status', in: 'query', schema: { type: 'string' } },
                { name: 'user', in: 'query', schema: { type: 'string' } },
                { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
                { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } }
            ],
            responses: {
                200: {
                    description: 'All ads',
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    success: { type: 'boolean' },
                                    count: { type: 'number' },
                                    data: { type: 'array', items: { $ref: '#/components/schemas/Ad' } }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    '/api/ads/{id}/moderate': {
        patch: {
            tags: ['Admin', 'Advertisements'],
            summary: 'Moderate ad',
            security: [{ bearerAuth: [] }],
            parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
            requestBody: {
                required: true,
                content: {
                    'application/json': {
                        schema: {
                            type: 'object',
                            properties: {
                                action: { type: 'string', enum: ['APPROVED', 'REJECTED', 'DISABLED'] },
                                reason: { type: 'string' }
                            }
                        }
                    }
                }
            },
            responses: {
                200: {
                    description: 'Ad moderated',
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    success: { type: 'boolean' },
                                    data: { $ref: '#/components/schemas/Ad' }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
};
