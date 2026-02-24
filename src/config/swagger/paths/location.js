/**
 * Location Routes Documentation
 * Endpoints for fetching geographical data
 */

module.exports = {
  '/api/location/states': {
    get: {
      summary: 'Get all state names',
      tags: ['Location'],
      responses: {
        200: {
          description: 'States retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  states: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                        code: { type: 'string' }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        500: { description: 'Internal server error' }
      }
    }
  },

  '/api/location/districts/{state}': {
    get: {
      summary: 'Get districts for a specific state',
      tags: ['Location'],
      parameters: [
        {
          in: 'path',
          name: 'state',
          required: true,
          schema: { type: 'string' },
          description: 'State name or code'
        }
      ],
      responses: {
        200: {
          description: 'Districts retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  state: { type: 'string' },
                  districts: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                        code: { type: 'string' }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        404: { description: 'State not found' },
        500: { description: 'Internal server error' }
      }
    }
  }
};