const dynamicContentService = require('../services/dynamicContentService');
const { validationResult } = require('express-validator');

const dynamicContentController = {
  /**
   * Create new content item
   * POST /api/dynamic-content/:type
   */
  async createContent(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { type } = req.params;
      const item = await dynamicContentService.createContent(type, req.body, req.user.id);

      res.status(201).json({
        success: true,
        message: 'Content created successfully',
        data: item
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to create content',
        error: error.message
      });
    }
  },

  /**
   * Get active items by type (public endpoint)
   * GET /api/dynamic-content/:type
   */
  async getActiveByType(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { type } = req.params;
      const items = await dynamicContentService.getActiveByType(type);

      res.status(200).json({
        success: true,
        message: `Active ${type} retrieved successfully`,
        data: items,
        count: items.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve content',
        error: error.message
      });
    }
  },

  /**
   * Get all items by type (admin endpoint)
   * GET /api/dynamic-content/:type/all
   */
  async getAllByType(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { type } = req.params;
      const result = await dynamicContentService.getAllByType(type, req.query);

      res.status(200).json({
        success: true,
        message: `All ${type} retrieved successfully`,
        data: result.docs,
        pagination: {
          totalDocs: result.totalDocs,
          totalPages: result.totalPages,
          page: result.page,
          limit: result.limit,
          hasNextPage: result.hasNextPage,
          hasPrevPage: result.hasPrevPage
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve content',
        error: error.message
      });
    }
  },

  /**
   * Get single item by ID
   * GET /api/dynamic-content/item/:id
   */
  async getById(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const item = await dynamicContentService.getById(req.params.id);

      res.status(200).json({
        success: true,
        message: 'Content retrieved successfully',
        data: item
      });
    } catch (error) {
      if (error.message === 'Content not found') {
        return res.status(404).json({
          success: false,
          message: 'Content not found'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve content',
        error: error.message
      });
    }
  },

  /**
   * Full update (PUT)
   * PUT /api/dynamic-content/item/:id
   */
  async updateContent(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const item = await dynamicContentService.updateContent(
        req.params.id, 
        req.body, 
        req.user.id
      );

      res.status(200).json({
        success: true,
        message: 'Content updated successfully',
        data: item
      });
    } catch (error) {
      if (error.message === 'Content not found') {
        return res.status(404).json({
          success: false,
          message: 'Content not found'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to update content',
        error: error.message
      });
    }
  },

  /**
   * Partial update (PATCH)
   * PATCH /api/dynamic-content/item/:id
   */
  async patchContent(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const item = await dynamicContentService.patchContent(
        req.params.id, 
        req.body, 
        req.user.id
      );

      res.status(200).json({
        success: true,
        message: 'Content patched successfully',
        data: item
      });
    } catch (error) {
      if (error.message === 'Content not found') {
        return res.status(404).json({
          success: false,
          message: 'Content not found'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to patch content',
        error: error.message
      });
    }
  },

  /**
   * Toggle active status
   * PATCH /api/dynamic-content/item/:id/toggle
   */
  async toggleStatus(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const item = await dynamicContentService.toggleStatus(req.params.id, req.user.id);

      res.status(200).json({
        success: true,
        message: `Content ${item.isActive ? 'activated' : 'deactivated'} successfully`,
        data: item
      });
    } catch (error) {
      if (error.message === 'Content not found') {
        return res.status(404).json({
          success: false,
          message: 'Content not found'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to toggle content status',
        error: error.message
      });
    }
  },

  /**
   * Delete content
   * DELETE /api/dynamic-content/item/:id
   */
  async deleteContent(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const result = await dynamicContentService.deleteContent(req.params.id, req.user.id);

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      if (error.message === 'Content not found') {
        return res.status(404).json({
          success: false,
          message: 'Content not found'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to delete content',
        error: error.message
      });
    }
  },

  /**
   * Reorder items of a type
   * PUT /api/dynamic-content/:type/reorder
   */
  async reorderContent(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { type } = req.params;
      const updatedItems = await dynamicContentService.reorderContent(
        type,
        req.body.items,
        req.user.id
      );

      res.status(200).json({
        success: true,
        message: `${type} reordered successfully`,
        data: updatedItems
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to reorder content',
        error: error.message
      });
    }
  },

  /**
   * Bulk create items
   * POST /api/dynamic-content/:type/bulk
   */
  async bulkCreate(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { type } = req.params;
      const items = await dynamicContentService.bulkCreate(type, req.body.items, req.user.id);

      res.status(201).json({
        success: true,
        message: `${items.length} items created successfully`,
        data: items
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to bulk create content',
        error: error.message
      });
    }
  },

  /**
   * Replace all items of a type
   * PUT /api/dynamic-content/:type/replace-all
   */
  async replaceAll(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { type } = req.params;
      const items = await dynamicContentService.replaceAll(type, req.body.items, req.user.id);

      res.status(200).json({
        success: true,
        message: `All ${type} replaced successfully with ${items.length} items`,
        data: items
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to replace content',
        error: error.message
      });
    }
  },

  /**
   * Get stats for all types
   * GET /api/dynamic-content/stats
   */
  async getStats(req, res) {
    try {
      const stats = await dynamicContentService.getAllStats();

      res.status(200).json({
        success: true,
        message: 'Stats retrieved successfully',
        data: stats
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve stats',
        error: error.message
      });
    }
  }
};

module.exports = dynamicContentController;
