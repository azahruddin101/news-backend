const DynamicContent = require('../models/DynamicContent');
const { newsLogger } = require('../utils/logger');

class DynamicContentService {
  /**
   * Create new dynamic content item
   */
  async createContent(type, contentData, userId) {
    try {
      // Get the next display order for this type
      const lastItem = await DynamicContent.findOne({ type })
        .sort({ displayOrder: -1 })
        .select('displayOrder');
      
      const displayOrder = contentData.displayOrder ?? (lastItem ? lastItem.displayOrder + 1 : 0);
      
      const item = new DynamicContent({
        type,
        content: contentData.content,
        displayOrder,
        isActive: contentData.isActive !== undefined ? contentData.isActive : true,
        createdBy: userId
      });

      await item.save();
      
      newsLogger.audit('dynamic_content', userId, 'content_created', { 
        contentId: item._id, 
        type,
        content: contentData.content
      });

      return item;
    } catch (error) {
      newsLogger.error(error, { action: 'create_dynamic_content', type, userId });
      throw error;
    }
  }

  /**
   * Get all items by type with pagination (for admin)
   */
  async getAllByType(type, query = {}) {
    try {
      const { 
        page = 1, 
        limit = 50, 
        sortBy = 'displayOrder',
        sortOrder = 'asc',
        isActive
      } = query;

      const filter = { type };
      if (typeof isActive !== 'undefined') {
        filter.isActive = isActive === 'true' || isActive === true;
      }

      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        sort: sortOptions,
        populate: [
          { path: 'createdBy', select: 'name email' },
          { path: 'updatedBy', select: 'name email' }
        ]
      };

      return await DynamicContent.paginate(filter, options);
    } catch (error) {
      newsLogger.error(error, { action: 'get_all_by_type', type });
      throw error;
    }
  }

  /**
   * Get active items by type (for frontend/public)
   */
  async getActiveByType(type) {
    try {
      return await DynamicContent.getActiveByType(type);
    } catch (error) {
      newsLogger.error(error, { action: 'get_active_by_type', type });
      throw error;
    }
  }

  /**
   * Get single item by ID
   */
  async getById(id) {
    try {
      const item = await DynamicContent.findById(id)
        .populate('createdBy', 'name email')
        .populate('updatedBy', 'name email');

      if (!item) {
        throw new Error('Content not found');
      }

      return item;
    } catch (error) {
      newsLogger.error(error, { action: 'get_by_id', id });
      throw error;
    }
  }

  /**
   * Full update (PUT) - replaces all fields
   */
  async updateContent(id, updateData, userId) {
    try {
      const item = await DynamicContent.findById(id);
      if (!item) {
        throw new Error('Content not found');
      }

      // Update fields
      if (updateData.content !== undefined) {
        item.content = updateData.content;
      }
      if (updateData.displayOrder !== undefined) {
        item.displayOrder = updateData.displayOrder;
      }
      if (updateData.isActive !== undefined) {
        item.isActive = updateData.isActive;
      }
      item.updatedBy = userId;

      await item.save();

      newsLogger.audit('dynamic_content', userId, 'content_updated', { 
        contentId: id, 
        type: item.type,
        changes: Object.keys(updateData)
      });

      return item;
    } catch (error) {
      newsLogger.error(error, { action: 'update_content', id, userId });
      throw error;
    }
  }

  /**
   * Partial update (PATCH) - only updates provided fields
   */
  async patchContent(id, patchData, userId) {
    try {
      const item = await DynamicContent.findById(id);
      if (!item) {
        throw new Error('Content not found');
      }

      // Merge content if provided
      if (patchData.content !== undefined) {
        item.content = { ...item.content, ...patchData.content };
      }
      if (patchData.displayOrder !== undefined) {
        item.displayOrder = patchData.displayOrder;
      }
      if (patchData.isActive !== undefined) {
        item.isActive = patchData.isActive;
      }
      item.updatedBy = userId;

      await item.save();

      newsLogger.audit('dynamic_content', userId, 'content_patched', { 
        contentId: id, 
        type: item.type,
        patchedFields: Object.keys(patchData)
      });

      return item;
    } catch (error) {
      newsLogger.error(error, { action: 'patch_content', id, userId });
      throw error;
    }
  }

  /**
   * Delete content item
   */
  async deleteContent(id, userId) {
    try {
      const item = await DynamicContent.findById(id);
      if (!item) {
        throw new Error('Content not found');
      }

      await DynamicContent.findByIdAndDelete(id);

      newsLogger.audit('dynamic_content', userId, 'content_deleted', { 
        contentId: id, 
        type: item.type,
        content: item.content
      });

      return { message: 'Content deleted successfully' };
    } catch (error) {
      newsLogger.error(error, { action: 'delete_content', id, userId });
      throw error;
    }
  }

  /**
   * Toggle active status
   */
  async toggleStatus(id, userId) {
    try {
      const item = await DynamicContent.findById(id);
      if (!item) {
        throw new Error('Content not found');
      }

      item.isActive = !item.isActive;
      item.updatedBy = userId;
      await item.save();

      newsLogger.audit('dynamic_content', userId, 'status_toggled', { 
        contentId: id, 
        type: item.type,
        newStatus: item.isActive
      });

      return item;
    } catch (error) {
      newsLogger.error(error, { action: 'toggle_status', id, userId });
      throw error;
    }
  }

  /**
   * Reorder items of a type
   */
  async reorderContent(type, items, userId) {
    try {
      const updatePromises = items.map(({ id, displayOrder }) => 
        DynamicContent.findOneAndUpdate(
          { _id: id, type },
          { displayOrder, updatedBy: userId },
          { new: true }
        )
      );

      const updatedItems = await Promise.all(updatePromises);

      newsLogger.audit('dynamic_content', userId, 'content_reordered', { 
        type,
        reorderedCount: items.length
      });

      return updatedItems.filter(item => item !== null);
    } catch (error) {
      newsLogger.error(error, { action: 'reorder_content', type, userId });
      throw error;
    }
  }

  /**
   * Bulk create items
   */
  async bulkCreate(type, items, userId) {
    try {
      // Get the starting display order
      const lastItem = await DynamicContent.findOne({ type })
        .sort({ displayOrder: -1 })
        .select('displayOrder');
      
      let startOrder = lastItem ? lastItem.displayOrder + 1 : 0;

      const documents = items.map((item, index) => ({
        type,
        content: item.content,
        displayOrder: item.displayOrder ?? (startOrder + index),
        isActive: item.isActive !== undefined ? item.isActive : true,
        createdBy: userId
      }));

      const createdItems = await DynamicContent.insertMany(documents);

      newsLogger.audit('dynamic_content', userId, 'bulk_created', { 
        type,
        count: createdItems.length
      });

      return createdItems;
    } catch (error) {
      newsLogger.error(error, { action: 'bulk_create', type, userId });
      throw error;
    }
  }

  /**
   * Replace all items of a type
   */
  async replaceAll(type, items, userId) {
    try {
      // Delete all existing items of this type
      await DynamicContent.deleteMany({ type });

      // Create new items
      const documents = items.map((item, index) => ({
        type,
        content: item.content,
        displayOrder: item.displayOrder ?? index,
        isActive: item.isActive !== undefined ? item.isActive : true,
        createdBy: userId
      }));

      const createdItems = await DynamicContent.insertMany(documents);

      newsLogger.audit('dynamic_content', userId, 'replaced_all', { 
        type,
        count: createdItems.length
      });

      return createdItems;
    } catch (error) {
      newsLogger.error(error, { action: 'replace_all', type, userId });
      throw error;
    }
  }

  /**
   * Get stats for a type
   */
  async getStats(type) {
    try {
      const total = await DynamicContent.countDocuments({ type });
      const active = await DynamicContent.countDocuments({ type, isActive: true });
      const inactive = await DynamicContent.countDocuments({ type, isActive: false });

      return { type, total, active, inactive };
    } catch (error) {
      newsLogger.error(error, { action: 'get_stats', type });
      throw error;
    }
  }

  /**
   * Get stats for all types
   */
  async getAllStats() {
    try {
      const types = ['partner_logos', 'top_ticker', 'bottom_ticker'];
      const stats = await Promise.all(types.map(type => this.getStats(type)));
      
      return stats;
    } catch (error) {
      newsLogger.error(error, { action: 'get_all_stats' });
      throw error;
    }
  }
}

module.exports = new DynamicContentService();
