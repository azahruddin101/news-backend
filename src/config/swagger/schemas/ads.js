/**
 * Ads Schemas
 */

module.exports = {
    Ad: {
        type: 'object',
        properties: {
            _id: { type: 'string', example: '60d5ec271f3a2c0015f12345' },
            userId: { type: 'string', example: '60d5ec271f3a2c0015f11111' },
            posterUrl: { type: 'string', example: 'https://example.com/ads/poster.jpg' },
            location: {
                type: 'object',
                properties: {
                    type: { type: 'string', example: 'Point' },
                    coordinates: {
                        type: 'array',
                        items: { type: 'number' },
                        example: [77.5946, 12.9716]
                    }
                }
            },
            radius: { type: 'number', example: 5 },
            price: { type: 'number', example: 500 },
            startTime: { type: 'string', format: 'date-time', example: '2023-01-01T10:00:00Z' },
            endTime: { type: 'string', format: 'date-time', example: '2023-01-10T10:00:00Z' },
            status: {
                type: 'string',
                enum: ['PENDING', 'APPROVED', 'ACTIVE', 'REJECTED', 'EXPIRED', 'DISABLED'],
                example: 'PENDING'
            },
            metadata: {
                type: 'object',
                properties: {
                    title: { type: 'string', example: 'Opening Sale' },
                    description: { type: 'string', example: 'Up to 50% off on all items' },
                    ctaLink: { type: 'string', example: 'https://example.com/sale' }
                }
            },
            adminActionLog: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        action: { type: 'string' },
                        reason: { type: 'string' },
                        adminId: { type: 'string' },
                        timestamp: { type: 'string', format: 'date-time' }
                    }
                }
            },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
        }
    },
    AdPriceCalculation: {
        type: 'object',
        required: ['radius', 'startTime', 'endTime'],
        properties: {
            radius: { type: 'number', example: 5 },
            startTime: { type: 'string', format: 'date-time' },
            endTime: { type: 'string', format: 'date-time' }
        }
    },
    AdCreate: {
        type: 'object',
        required: ['title', 'lat', 'lng', 'radius', 'startTime', 'endTime'],
        properties: {
            title: { type: 'string', example: 'New Ad' },
            description: { type: 'string' },
            ctaLink: { type: 'string' },
            lat: { type: 'number', example: 12.9716 },
            lng: { type: 'number', example: 77.5946 },
            radius: { type: 'number', example: 5 },
            startTime: { type: 'string', format: 'date-time' },
            endTime: { type: 'string', format: 'date-time' },
            media: { type: 'string', format: 'binary', description: 'Ad poster image file' },
            formatId: { type: 'string', description: 'Ad format ID (optional, defaults to standard_poster)', example: 'standard_poster' }
        }
    }
};
