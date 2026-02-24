const News = require('../models/News');
const Category = require('../models/Category');
const FactCheck = require('../models/FactCheck');
const mongoose = require('mongoose');

class NewsService {
  // Helper method to resolve category filters
  async resolveCategoryFilter(categoryValue) {
    if (!categoryValue) return null;

    // If it's already a valid ObjectId, return it
    if (mongoose.Types.ObjectId.isValid(categoryValue)) {
      return categoryValue;
    }

    // Try to find category by name or slug
    const category = await Category.findOne({
      $or: [
        { name: { $regex: new RegExp(`^${categoryValue}$`, 'i') } },
        { slug: categoryValue.toLowerCase() }
      ],
      isActive: true
    });

    if (category) {
      return category._id;
    }

    // If not found, throw error
    throw new Error(`Category '${categoryValue}' not found`);
  }

  // Helper method to build role-based query filters
  buildRoleBasedQuery(userRole = null, userId = null, userSubscription = 'free') {
    const query = {};

    // Role-based status and active filtering
    switch (userRole) {
      case 'ADMIN':
        // Admins see everything - no status or active restrictions
        break;

      case 'MODERATOR':
        // Moderators see all news including disabled (they manage enable/disable)
        // No status restrictions, no isActive restrictions
        break;

      case 'EDITOR':
        // Editors see news they need to review + published news
        // Include disabled news for editorial decisions
        query.$or = [
          { status: { $in: ['pending', 'SUBMITTED', 'ENHANCED', 'AI_ENHANCING', 'FACT_CHECKED'] } },
          { status: 'published' }
        ];
        break;

      case 'REPORTER':
        // Reporters see their own news (any status) + published active news from others
        if (userId) {
          query.$or = [
            { reporter: userId }, // Their own news (any status/active state)
            { status: 'published', isActive: true } // Others' published active news
          ];
        } else {
          // Fallback if no userId provided
          query.status = 'published';
          query.isActive = true;
        }
        break;

      case 'USER':
      default:
        // Regular users and guests see only published, active news
        // Use $ne: false to handle missing isActive fields (treats undefined as true)
        query.status = 'published';
        query.isActive = { $ne: false };
        break;
    }

    // Subscription-based access control (for non-admin roles)
    if (userRole !== 'ADMIN' && userRole !== 'MODERATOR' && userRole !== 'EDITOR') {
      if (userSubscription === 'free') {
        query.accessType = 'free';
      }
      // Premium users can see both free and premium content
    }

    return query;
  }

  // Helper method to add verification data and ensure consistent population
  getStandardPopulateOptions(includeVerification = true) {
    const populateOptions = [
      { path: 'reporter', select: 'name role bio profileImage' },
      { path: 'category', select: 'name description slug color icon' },
      { path: 'editor', select: 'name role' }
    ];

    if (includeVerification) {
      populateOptions.push({
        path: 'factCheck',
        select: 'verificationResult credibilityScore confidence verifiedAt verificationSummary reliability'
      });
    }

    return populateOptions;
  }

  // Helper method to add verification data to news objects after query
  async addVerificationDataToNews(newsItems) {
    if (!newsItems || (Array.isArray(newsItems) && newsItems.length === 0)) {
      return newsItems;
    }

    const itemsArray = Array.isArray(newsItems) ? newsItems : [newsItems];
    const newsIds = itemsArray.map(item => item._id);

    // Get fact-check data for all news items in one query
    const factChecks = await FactCheck.find({
      newsId: { $in: newsIds },
      status: 'verified'
    }).select('newsId verificationResult credibilityScore confidence verifiedAt verificationSummary reliability');

    // Create a map for quick lookup
    const factCheckMap = new Map();
    factChecks.forEach(fc => {
      factCheckMap.set(fc.newsId.toString(), fc);
    });

    // Add verification data to each news item
    itemsArray.forEach(newsItem => {
      const factCheck = factCheckMap.get(newsItem._id.toString());
      if (factCheck) {
        // Manually assign fact-check data for virtual population
        newsItem.factCheck = factCheck;
      }
    });

    return newsItems;
  }

  // Helper method to extract text content from content blocks
  extractTextFromContent(contentBlocks) {
    if (!Array.isArray(contentBlocks)) return '';

    const textBlocks = contentBlocks.filter(block => block.type === 'paragraph');
    return textBlocks.map(block => {
      // Remove HTML tags from paragraph content
      return block.data ? block.data.replace(/<[^>]*>/g, ' ').trim() : '';
    }).filter(text => text.length > 0).join(' ');
  }

  // Helper method to validate content blocks structure
  validateContentBlocks(contentBlocks) {
    if (!Array.isArray(contentBlocks)) return { isValid: false, errors: ['Content must be an array'] };

    const errors = [];
    const orders = new Set();

    contentBlocks.forEach((block, index) => {
      if (!block.type || !['paragraph', 'image'].includes(block.type)) {
        errors.push(`Block ${index}: Invalid type. Must be 'paragraph' or 'image'`);
      }

      if (!block.data || typeof block.data !== 'string') {
        errors.push(`Block ${index}: Data field is required and must be a string`);
      }

      if (!block.order || typeof block.order !== 'number' || block.order < 1) {
        errors.push(`Block ${index}: Order must be a positive number`);
      } else if (orders.has(block.order)) {
        errors.push(`Block ${index}: Duplicate order number ${block.order}`);
      } else {
        orders.add(block.order);
      }

    });

    return { isValid: errors.length === 0, errors };
  }

  async createNews(newsData, reporterId, submissionLocation) {
    try {
      // Validate content blocks if provided
      if (newsData.content && Array.isArray(newsData.content)) {
        const validation = this.validateContentBlocks(newsData.content);
        if (!validation.isValid) {
          throw new Error(`Content validation failed: ${validation.errors.join(', ')}`);
        }
      }

      // Extract content for original storage
      let originalDescription = newsData.description;

      // If content blocks are provided, extract text content for backward compatibility
      if (newsData.content && Array.isArray(newsData.content)) {
        if (!originalDescription) {
          // Create description from content blocks for backward compatibility
          originalDescription = this.extractTextFromContent(newsData.content);
        }
      }

      // Store original content for AI enhancement workflow
      const news = new News({
        ...newsData,
        reporter: reporterId,
        submissionLocation,
        status: 'SUBMITTED', // Updated to use new AI workflow status
        // Store original content for AI workflow
        titleOriginal: newsData.title,
        descriptionOriginal: originalDescription,
        rawContent: originalDescription || '', // Can be enhanced later
        // Ensure description is available for backward compatibility
        description: originalDescription || newsData.description || ''
      });

      await news.save();
      await news.populate('reporter', 'name email role');
      return news;
    } catch (error) {
      throw new Error(`Failed to create news: ${error.message}`);
    }
  }

  async updateNews(newsId, updateData, userId, userRole, userName) {
    try {
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }

      if (userRole === 'REPORTER' && news.reporter.toString() !== userId) {
        throw new Error('You can only update your own articles');
      }

      if (userRole === 'REPORTER' && !['draft', 'rejected', 'REJECTED_FACT', 'REJECTED_EDIT'].includes(news.status)) {
        throw new Error('You can only update draft or rejected articles');
      }

      // Validate content blocks if provided in update
      if (updateData.content && Array.isArray(updateData.content)) {
        const validation = this.validateContentBlocks(updateData.content);
        if (!validation.isValid) {
          throw new Error(`Content validation failed: ${validation.errors.join(', ')}`);
        }

        // If content blocks are provided but no description, generate description from content
        if (!updateData.description) {
          updateData.description = this.extractTextFromContent(updateData.content);
        }
      }

      const previousTitle = news.title;
      const previousDescription = news.description;

      Object.assign(news, updateData);

      if (typeof updateData.title === 'string') {
        const newTitle = (news.title || '').toString();
        if (newTitle !== previousTitle) {
          news.editLogs.push({
            field: 'title',
            before: previousTitle,
            after: newTitle,
            editedBy: userId,
            name: userName,
            at: new Date()
          });
        }
      }

      if (typeof updateData.description === 'string') {
        const newDescription = (news.description || '').toString();
        if (newDescription !== previousDescription) {
          news.editLogs.push({
            field: 'description',
            before: previousDescription,
            after: newDescription,
            editedBy: userId,
            name: userName,
            at: new Date()
          });
        }
      }

      await news.save();
      await news.populate('reporter', 'name email role');
      return news;
    } catch (error) {
      throw new Error(`Failed to update news: ${error.message}`);
    }
  }

  async getNewsByReporter(reporterId, filters = {}, options = {}) {
    try {
      const query = { reporter: reporterId };

      if (filters.status) {
        query.status = filters.status;
      }

      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.accessType) {
        query.accessType = filters.accessType;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { createdAt: -1 },
        populate: this.getStandardPopulateOptions(true)
      };

      const result = await News.paginate(query, paginateOptions);

      // Add verification data to news items
      if (result.docs && result.docs.length > 0) {
        await this.addVerificationDataToNews(result.docs);
      }

      return result;
    } catch (error) {
      throw new Error(`Failed to get reporter news: ${error.message}`);
    }
  }

  async getPendingNews(filters = {}, options = {}) {
    try {
      // Include all statuses that editors should review
      const query = {
        status: {
          $in: ['pending', 'SUBMITTED', 'ENHANCED', 'FACT_CHECKED', 'AI_ENHANCING']
        }
      };

      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.district) {
        query['geotag.district'] = decodeURIComponent(filters.district);
      }

      if (filters.state) {
        query['geotag.state'] = decodeURIComponent(filters.state);
      }

      if (filters.language) {
        query.language = filters.language;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { createdAt: -1 },
        populate: this.getStandardPopulateOptions(true)
      };

      const result = await News.paginate(query, paginateOptions);

      // Add verification data to news items
      if (result.docs && result.docs.length > 0) {
        await this.addVerificationDataToNews(result.docs);
      }

      return result;
    } catch (error) {
      throw new Error(`Failed to get pending news: ${error.message}`);
    }
  }

  async approveNews(newsId, editorId) {
    try {
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }

      // Allow approval from various states in the AI workflow
      const approvableStatuses = ['pending', 'SUBMITTED', 'ENHANCED', 'FACT_CHECKED'];
      if (!approvableStatuses.includes(news.status)) {
        throw new Error(`Cannot approve article with status: ${news.status}. Must be one of: ${approvableStatuses.join(', ')}`);
      }

      // Update status to APPROVED first, then to published
      news.status = 'APPROVED';
      news.approvedBy = editorId;
      news.approvedAt = new Date();
      await news.save();

      // Then publish immediately (final step)
      await news.approve(editorId);
      await news.populate('reporter', 'name email role');
      return news;
    } catch (error) {
      throw new Error(`Failed to approve news: ${error.message}`);
    }
  }

  async rejectNews(newsId, editorId, reason) {
    try {
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }

      // Allow rejection from various states in the AI workflow
      const rejectableStatuses = ['pending', 'SUBMITTED', 'ENHANCED', 'FACT_CHECKED', 'AI_ENHANCING'];
      if (!rejectableStatuses.includes(news.status)) {
        throw new Error(`Cannot reject article with status: ${news.status}. Must be one of: ${rejectableStatuses.join(', ')}`);
      }

      // Determine rejection type based on current status
      let rejectionStatus = 'rejected'; // Default for backward compatibility
      if (['SUBMITTED', 'ENHANCED', 'AI_ENHANCING'].includes(news.status)) {
        rejectionStatus = 'REJECTED_EDIT';
      } else if (news.status === 'FACT_CHECKED') {
        rejectionStatus = 'REJECTED_FACT';
      }

      // Update status and rejection details
      news.status = rejectionStatus;
      news.rejectedBy = editorId;
      news.rejectedAt = new Date();
      news.rejectionReason = reason;
      await news.save();

      await news.populate('reporter', 'name email role');
      return news;
    } catch (error) {
      throw new Error(`Failed to reject news: ${error.message}`);
    }
  }

  async getAllNews(filters = {}, options = {}, userRole = null, userId = null, userSubscription = 'free') {
    try {
      // Build role-based base query
      const query = this.buildRoleBasedQuery(userRole, userId, userSubscription);

      // Apply additional filters
      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.district) {
        query['geotag.district'] = decodeURIComponent(filters.district);
      }

      if (filters.state) {
        query['geotag.state'] = decodeURIComponent(filters.state);
      }

      if (filters.language) {
        query.language = filters.language;
      }

      if (filters.featured) {
        query.featured = true;
      }

      if (filters.trending) {
        query.trending = true;
      }
      if (filters.breaking) {
        query.breaking = true;
      }

      // For higher roles, allow explicit access type filtering
      if (filters.accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.accessType = filters.accessType;
      } else if (filters.accessType && userSubscription === 'premium') {
        query.accessType = filters.accessType;
      }

      // Allow higher roles to filter by status if specified
      if (filters.status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        // Override the role-based status filter if explicitly requested
        if (query.$or) {
          delete query.$or;
        }
        query.status = filters.status;
      }

      // Allow higher roles to filter by active state if specified
      if (filters.hasOwnProperty('isActive') && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.isActive = filters.isActive;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { publishingDate: -1 },
        populate: this.getStandardPopulateOptions(true)
      };

      let result = await News.paginate(query, paginateOptions);

      // Add verification data to news items
      if (result.docs && result.docs.length > 0) {
        await this.addVerificationDataToNews(result.docs);
      }

      return result;
    } catch (error) {
      throw new Error(`Failed to get news: ${error.message}`);
    }
  }

  // Keep backward compatibility method for existing code
  async getPublishedNews(filters = {}, options = {}, userSubscription = 'free') {
    return this.getAllNews(filters, options, 'USER', null, userSubscription);
  }

  async getNewsBySlug(slug, userRole = null, userId = null, userSubscription = 'free') {
    try {
      // Build role-based query for finding by slug
      const baseQuery = this.buildRoleBasedQuery(userRole, userId, userSubscription);
      const query = { slug, ...baseQuery };

      const news = await News.findOne(query)
        .populate(this.getStandardPopulateOptions(true));

      if (!news) {
        throw new Error('News article not found');
      }

      // For regular users and guests, check premium access
      if (!['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        if (news.accessType === 'premium' && userSubscription !== 'premium') {
          throw new Error('This is premium content. Please upgrade your subscription to access.');
        }
      }

      // Add verification data
      await this.addVerificationDataToNews(news);

      // Only increment views for published articles
      if (news.status === 'published') {
        await news.incrementViews();
      }

      return news;
    } catch (error) {
      throw new Error(`Failed to get news by slug: ${error.message}`);
    }
  }

  async searchNews(searchTerm, filters = {}, options = {}, userRole = null, userId = null, userSubscription = 'free') {
    try {
      // Build role-based base query
      const query = this.buildRoleBasedQuery(userRole, userId, userSubscription);

      // Add text search
      query.$text = { $search: searchTerm };

      // Apply additional filters
      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.district) {
        query['geotag.district'] = decodeURIComponent(filters.district);
      }

      if (filters.state) {
        query['geotag.state'] = decodeURIComponent(filters.state);
      }

      if (filters.language) {
        query.language = filters.language;
      }

      // For higher roles, allow explicit access type filtering
      if (filters.accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.accessType = filters.accessType;
      } else if (filters.accessType && userSubscription === 'premium') {
        query.accessType = filters.accessType;
      }

      // Allow higher roles to filter by status if specified
      if (filters.status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        if (query.$or) {
          delete query.$or;
        }
        query.status = filters.status;
      }

      // Allow higher roles to filter by active state if specified
      if (filters.hasOwnProperty('isActive') && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.isActive = filters.isActive;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { score: { $meta: 'textScore' }, publishingDate: -1 },
        populate: [
          { path: 'reporter', select: 'name role' },
          { path: 'category', select: 'name description' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to search news: ${error.message}`);
    }
  }

  async getPremiumNews(filters = {}, options = {}) {
    try {
      const query = {
        status: 'published',
        accessType: 'premium',
        isActive: true
      };

      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.district) {
        query['geotag.district'] = decodeURIComponent(filters.district);
      }

      if (filters.state) {
        query['geotag.state'] = decodeURIComponent(filters.state);
      }

      if (filters.language) {
        query.language = filters.language;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { publishingDate: -1 },
        populate: [
          { path: 'reporter', select: 'name role' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to get premium news: ${error.message}`);
    }
  }

  async getNewsStats(filters = {}) {
    try {
      const pipeline = [
        {
          $match: filters.reporter ? { reporter: new mongoose.Types.ObjectId(filters.reporter) } : {}
        },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalViews: { $sum: '$views' },
            totalLikes: { $sum: '$likes' },
            totalShares: { $sum: '$shares' }
          }
        }
      ];

      const stats = await News.aggregate(pipeline);

      const categoryStats = await News.aggregate([
        { $match: { status: 'published' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]);

      const accessTypeStats = await News.aggregate([
        { $match: { status: 'published' } },
        { $group: { _id: '$accessType', count: { $sum: 1 } } }
      ]);

      return {
        statusStats: stats,
        categoryStats,
        accessTypeStats
      };
    } catch (error) {
      throw new Error(`Failed to get news statistics: ${error.message}`);
    }
  }

  async deleteNews(newsId, userId, userRole) {
    try {
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }

      if (userRole === 'REPORTER' && news.reporter.toString() !== userId) {
        throw new Error('You can only delete your own articles');
      }

      if (userRole === 'REPORTER' && news.status === 'published') {
        throw new Error('Published articles cannot be deleted by reporters');
      }

      await News.findByIdAndDelete(newsId);
      return { message: 'News article deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete news: ${error.message}`);
    }
  }

  async getNewsByIds(newsIds) {
    try {
      return await News.find({ _id: { $in: newsIds } })
        .populate('reporter', 'name role')
        .sort({ publishingDate: -1 });
    } catch (error) {
      throw new Error(`Failed to get news by IDs: ${error.message}`);
    }
  }

  async updateNewsMetrics(newsId, metrics) {
    try {
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }

      if (metrics.likes !== undefined) {
        news.likes = metrics.likes;
      }

      if (metrics.shares !== undefined) {
        news.shares = metrics.shares;
      }

      await news.save();
      return news;
    } catch (error) {
      throw new Error(`Failed to update news metrics: ${error.message}`);
    }
  }

  // AI Workflow Helper Methods

  /**
   * Check if a news article can be enhanced with AI
   * @param {string} newsId - News article ID
   * @returns {Promise<boolean>} Whether the article can be AI enhanced
   */
  async canBeAIEnhanced(newsId) {
    try {
      const news = await News.findById(newsId).select('status');
      if (!news) {
        return false;
      }
      return ['SUBMITTED', 'ENHANCED'].includes(news.status);
    } catch (error) {
      return false;
    }
  }

  /**
   * Get news articles by AI workflow status
   * @param {string|Array} statuses - Status or array of statuses to filter by
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Paginated news results
   */
  async getNewsByAIStatus(statuses, options = {}) {
    try {
      const statusArray = Array.isArray(statuses) ? statuses : [statuses];
      const query = { status: { $in: statusArray } };

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { createdAt: -1 },
        populate: [
          { path: 'reporter', select: 'name email role' },
          { path: 'editor', select: 'name email role' },
          { path: 'category', select: 'name description' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to get news by AI status: ${error.message}`);
    }
  }

  /**
   * Get AI workflow statistics
   * @returns {Promise<Object>} Statistics about articles in different AI workflow stages
   */
  async getAIWorkflowStats() {
    try {
      const stats = await News.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        },
        {
          $match: {
            _id: {
              $in: ['SUBMITTED', 'AI_ENHANCING', 'ENHANCED', 'FACT_CHECKED', 'APPROVED', 'REJECTED_FACT', 'REJECTED_EDIT']
            }
          }
        }
      ]);

      const result = {
        SUBMITTED: 0,
        AI_ENHANCING: 0,
        ENHANCED: 0,
        FACT_CHECKED: 0,
        APPROVED: 0,
        REJECTED_FACT: 0,
        REJECTED_EDIT: 0,
        total: 0
      };

      stats.forEach(stat => {
        result[stat._id] = stat.count;
        result.total += stat.count;
      });

      return result;
    } catch (error) {
      throw new Error(`Failed to get AI workflow stats: ${error.message}`);
    }
  }

  /**
   * Transition article to next AI workflow stage
   * @param {string} newsId - News article ID
   * @param {string} newStatus - New status to transition to
   * @param {string} editorId - Editor making the transition
   * @returns {Promise<Object>} Updated news article
   */
  async transitionAIWorkflowStatus(newsId, newStatus, editorId) {
    try {
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }

      // Define valid transitions
      const validTransitions = {
        'SUBMITTED': ['AI_ENHANCING', 'FACT_CHECKED', 'ENHANCED', 'REJECTED_EDIT'],
        'AI_ENHANCING': ['ENHANCED', 'SUBMITTED', 'REJECTED_EDIT'],
        'ENHANCED': ['FACT_CHECKED', 'APPROVED', 'AI_ENHANCING', 'REJECTED_EDIT'],
        'FACT_CHECKED': ['APPROVED', 'REJECTED_FACT'],
        'APPROVED': ['published']
      };

      if (!validTransitions[news.status] || !validTransitions[news.status].includes(newStatus)) {
        throw new Error(`Invalid transition from ${news.status} to ${newStatus}`);
      }

      news.status = newStatus;
      news.editor = editorId;
      await news.save();
      await news.populate('reporter', 'name email role');

      return news;
    } catch (error) {
      throw new Error(`Failed to transition AI workflow status: ${error.message}`);
    }
  }

  /**
   * Clean up old AI suggestions (30 days old)
   * @returns {Promise<Object>} Cleanup results
   */
  async cleanupOldAISuggestions() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await News.updateMany(
        {
          $or: [
            { titleAiSuggestions: { $exists: true, $ne: [] } },
            { descriptionAiSuggestions: { $exists: true, $ne: [] } }
          ],
          updatedAt: { $lt: thirtyDaysAgo }
        },
        {
          $unset: {
            titleAiSuggestions: "",
            descriptionAiSuggestions: ""
          }
        }
      );

      return {
        modified: result.modifiedCount,
        message: `Cleaned up AI suggestions from ${result.modifiedCount} articles older than 30 days`
      };
    } catch (error) {
      throw new Error(`Failed to cleanup old AI suggestions: ${error.message}`);
    }
  }

  /**
   * Get articles pending AI enhancement
   * @param {Object} filters - Additional filters
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Articles that can be AI enhanced
   */
  async getArticlesPendingAIEnhancement(filters = {}, options = {}) {
    try {
      const query = {
        status: { $in: ['SUBMITTED', 'ENHANCED'] },
        ...filters
      };

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { createdAt: -1 },
        populate: [
          { path: 'reporter', select: 'name email role' },
          { path: 'category', select: 'name description' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to get articles pending AI enhancement: ${error.message}`);
    }
  }

  /**
   * Get articles with active AI suggestions
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Articles that have AI suggestions
   */
  async getArticlesWithAISuggestions(options = {}) {
    try {
      const query = {
        $or: [
          { titleAiSuggestions: { $exists: true, $ne: [] } },
          { descriptionAiSuggestions: { $exists: true, $ne: [] } }
        ]
      };

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { updatedAt: -1 },
        populate: [
          { path: 'reporter', select: 'name email role' },
          { path: 'category', select: 'name description' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to get articles with AI suggestions: ${error.message}`);
    }
  }

  async enableNews(newsId, moderatorId) {
    try {
      const news = await News.findById(newsId);

      if (!news) {
        throw new Error('News article not found');
      }

      // Check if news can be enabled
      if (news.status === 'rejected') {
        throw new Error('News article cannot be enabled - it was rejected');
      }

      // Use model method to enable
      await news.enable(moderatorId);
      await news.populate('reporter', 'name email role');
      await news.populate('category', 'name description');

      return {
        success: true,
        message: 'News article enabled successfully',
        data: { news }
      };
    } catch (error) {
      throw new Error(`Failed to enable news: ${error.message}`);
    }
  }

  async disableNews(newsId, moderatorId) {
    try {
      const news = await News.findById(newsId);

      if (!news) {
        throw new Error('News article not found');
      }

      // Check if news can be disabled
      if (news.status === 'draft') {
        throw new Error('News article cannot be disabled - it is still in draft');
      }

      // Use model method to disable
      await news.disable(moderatorId);
      await news.populate('reporter', 'name email role');
      await news.populate('category', 'name description');

      return {
        success: true,
        message: 'News article disabled successfully',
        data: { news }
      };
    } catch (error) {
      throw new Error(`Failed to disable news: ${error.message}`);
    }
  }

  async getNewsStatus(newsId, userId, userRole) {
    try {
      const news = await News.findById(newsId);

      if (!news) {
        throw new Error('News article not found');
      }

      // Check access permissions
      const isOwner = news.reporter.toString() === userId;
      const canAccess = userRole === 'ADMIN' || userRole === 'MODERATOR' ||
        userRole === 'EDITOR' || isOwner;

      if (!canAccess) {
        throw new Error('User not authorized to view this news status');
      }

      const statusInfo = {
        id: news._id,
        title: news.title,
        status: news.status,
        isActive: news.isActive,
        createdAt: news.createdAt,
        updatedAt: news.updatedAt,
        publishingDate: news.publishingDate,
        approvedAt: news.approvedAt,
        rejectedAt: news.rejectedAt,
        rejectionReason: news.rejectionReason
      };

      return {
        success: true,
        message: 'News status retrieved successfully',
        data: { status: statusInfo }
      };
    } catch (error) {
      throw new Error(`Failed to get news status: ${error.message}`);
    }
  }

  async setFeaturedStatus(newsId, featured, moderatorId) {
    try {
      const news = await News.findById(newsId);

      if (!news) {
        throw new Error('News article not found');
      }

      // Only published articles can be featured
      if (news.status !== 'published') {
        throw new Error('Only published news articles can be marked as featured');
      }

      news.featured = featured;
      await news.save();
      await news.populate('reporter', 'name email role');
      await news.populate('category', 'name description');

      return {
        success: true,
        message: `News article ${featured ? 'marked as featured' : 'removed from featured'} successfully`,
        data: { news }
      };
    } catch (error) {
      throw new Error(`Failed to set featured status: ${error.message}`);
    }
  }

  async setTrendingStatus(newsId, trending, moderatorId) {
    try {
      const news = await News.findById(newsId);

      if (!news) {
        throw new Error('News article not found');
      }

      // Only published and active articles can be trending
      if (news.status !== 'published' || !news.isActive) {
        throw new Error('Only published and active news articles can be marked as trending');
      }

      news.trending = trending;
      await news.save();
      await news.populate('reporter', 'name email role');
      await news.populate('category', 'name description');

      return {
        success: true,
        message: `News article ${trending ? 'marked as trending' : 'removed from trending'} successfully`,
        data: { news }
      };
    } catch (error) {
      throw new Error(`Failed to set trending status: ${error.message}`);
    }
  }

  async setBreakingStatus(newsId, breaking, moderatorId) {
    try {
      const news = await News.findById(newsId);

      if (!news) {
        throw new Error('News article not found');
      }

      // Only published and active articles can be marked as breaking
      if (news.status !== 'published' || !news.isActive) {
        throw new Error('Only published and active news articles can be marked as breaking');
      }

      news.breaking = breaking;
      await news.save();
      await news.populate('reporter', 'name email role');
      await news.populate('category', 'name description');

      return {
        success: true,
        message: `News article ${breaking ? 'marked as breaking' : 'removed from breaking'} successfully`,
        data: { news }
      };
    } catch (error) {
      throw new Error(`Failed to set breaking status: ${error.message}`);
    }
  }

  async setSponsoredStatus(newsId, sponsored, moderatorId) {
    try {
      const news = await News.findById(newsId);

      if (!news) {
        throw new Error('News article not found');
      }

      // Only published and active articles can be marked as sponsored
      if (news.status !== 'published' || !news.isActive) {
        throw new Error('Only published and active news articles can be marked as sponsored');
      }

      news.sponsored = sponsored;
      await news.save();
      await news.populate('reporter', 'name email role');
      await news.populate('category', 'name description');

      return {
        success: true,
        message: `News article ${sponsored ? 'marked as sponsored' : 'removed from sponsored'} successfully`,
        data: { news }
      };
    } catch (error) {
      throw new Error(`Failed to set sponsored status: ${error.message}`);
    }
  }

  async setPriority(newsId, priority, moderatorId) {
    try {
      const news = await News.findById(newsId);

      if (!news) {
        throw new Error('News article not found');
      }

      const allowedPriorities = ['low', 'normal', 'high', 'urgent'];
      if (!allowedPriorities.includes(priority)) {
        throw new Error(`Invalid priority. Must be one of: ${allowedPriorities.join(', ')}`);
      }

      news.priority = priority;
      await news.save();
      await news.populate('reporter', 'name email role');
      await news.populate('category', 'name description');

      return {
        success: true,
        message: `News article priority set to ${priority} successfully`,
        data: { news }
      };
    } catch (error) {
      throw new Error(`Failed to set priority: ${error.message}`);
    }
  }

  async getFeaturedNews(filters = {}, options = {}, userRole = null, userId = null, userSubscription = 'free') {
    try {
      // Build role-based base query
      const query = this.buildRoleBasedQuery(userRole, userId, userSubscription);

      // Add featured filter
      query.featured = true;

      // Apply additional filters
      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.district) {
        query['geotag.district'] = decodeURIComponent(filters.district);
      }

      if (filters.language) {
        query.language = filters.language;
      }

      // For higher roles, allow explicit access type filtering
      if (filters.accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.accessType = filters.accessType;
      } else if (filters.accessType && userSubscription === 'premium') {
        query.accessType = filters.accessType;
      }

      // Allow higher roles to filter by status if specified
      if (filters.status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        if (query.$or) {
          delete query.$or;
        }
        query.status = filters.status;
      }

      // Allow higher roles to filter by active state if specified
      if (filters.hasOwnProperty('isActive') && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.isActive = filters.isActive;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { publishingDate: -1 },
        populate: [
          { path: 'reporter', select: 'name role' },
          { path: 'category', select: 'name description' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to get featured news: ${error.message}`);
    }
  }

  async getTrendingNews(filters = {}, options = {}, userRole = null, userId = null, userSubscription = 'free') {
    try {
      // Build role-based base query
      const query = this.buildRoleBasedQuery(userRole, userId, userSubscription);

      // Add trending filter
      query.trending = true;

      // Apply additional filters
      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.district) {
        query['geotag.district'] = decodeURIComponent(filters.district);
      }

      if (filters.language) {
        query.language = filters.language;
      }

      // For higher roles, allow explicit access type filtering
      if (filters.accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.accessType = filters.accessType;
      } else if (filters.accessType && userSubscription === 'premium') {
        query.accessType = filters.accessType;
      }

      // Allow higher roles to filter by status if specified
      if (filters.status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        if (query.$or) {
          delete query.$or;
        }
        query.status = filters.status;
      }

      // Allow higher roles to filter by active state if specified
      if (filters.hasOwnProperty('isActive') && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.isActive = filters.isActive;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { views: -1, publishingDate: -1 }, // Sort by views for trending
        populate: [
          { path: 'reporter', select: 'name role' },
          { path: 'category', select: 'name description' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to get trending news: ${error.message}`);
    }
  }

  async getBreakingNews(filters = {}, options = {}, userRole = null, userId = null, userSubscription = 'free') {
    try {
      // Build role-based base query
      const query = this.buildRoleBasedQuery(userRole, userId, userSubscription);

      // Add breaking filter
      query.breaking = true;

      // Apply additional filters
      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.district) {
        query['geotag.district'] = decodeURIComponent(filters.district);
      }

      if (filters.language) {
        query.language = filters.language;
      }

      // For higher roles, allow explicit access type filtering
      if (filters.accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.accessType = filters.accessType;
      } else if (filters.accessType && userSubscription === 'premium') {
        query.accessType = filters.accessType;
      }

      // Allow higher roles to filter by status if specified
      if (filters.status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        if (query.$or) {
          delete query.$or;
        }
        query.status = filters.status;
      }

      // Allow higher roles to filter by active state if specified
      if (filters.hasOwnProperty('isActive') && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.isActive = filters.isActive;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { publishingDate: -1 }, // Sort by most recent for breaking news
        populate: [
          { path: 'reporter', select: 'name role' },
          { path: 'category', select: 'name description' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to get breaking news: ${error.message}`);
    }
  }

  async getSponsoredNews(filters = {}, options = {}, userRole = null, userId = null, userSubscription = 'free') {
    try {
      // Build role-based base query
      const query = this.buildRoleBasedQuery(userRole, userId, userSubscription);

      // Add sponsored filter
      query.sponsored = true;

      // Apply additional filters
      if (filters.category) {
        const categoryId = await this.resolveCategoryFilter(filters.category);
        query.category = categoryId;
      }

      if (filters.district) {
        query['geotag.district'] = new RegExp(filters.district, 'i');
      }

      if (filters.language) {
        query.language = filters.language;
      }

      // For higher roles, allow explicit access type filtering
      if (filters.accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.accessType = filters.accessType;
      } else if (filters.accessType && userSubscription === 'premium') {
        query.accessType = filters.accessType;
      }

      // Allow higher roles to filter by status if specified
      if (filters.status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        if (query.$or) {
          delete query.$or;
        }
        query.status = filters.status;
      }

      // Allow higher roles to filter by active state if specified
      if (filters.hasOwnProperty('isActive') && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
        query.isActive = filters.isActive;
      }

      const paginateOptions = {
        page: options.page || 1,
        limit: options.limit || 10,
        sort: { publishingDate: -1 }, // Sort by most recent for sponsored content
        populate: [
          { path: 'reporter', select: 'name role' },
          { path: 'category', select: 'name description' }
        ]
      };

      return await News.paginate(query, paginateOptions);
    } catch (error) {
      throw new Error(`Failed to get sponsored news: ${error.message}`);
    }
  }
}

module.exports = new NewsService();