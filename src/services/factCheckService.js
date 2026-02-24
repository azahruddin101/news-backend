const FactCheck = require('../models/FactCheck');
const axios = require('axios');

class FactCheckService {
  constructor() {
    this.externalApiUrl = 'https://fact-verify-ai-shivendrasing72.replit.app/api/claims';
    this.apiTimeout = 30000; // 30 seconds
    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 second
  }

  /**
   * Submit a fact-check request to external API and store the result
   * @param {Object} params - Parameters for fact checking
   * @param {string} params.text - Text to fact-check
   * @param {string} params.language - Language code (en/hi)
   * @param {string} params.userId - User ID (optional for guest users)
   * @param {string} params.newsId - News ID (optional for tracking news article fact-checks)
   * @param {Object} params.metadata - Request metadata (IP, userAgent, location)
   * @returns {Promise<Object>} - Fact check result
   */
  async verifyFact(params) {
    const { text, language = 'en', userId, newsId, metadata = {} } = params;

    try {
      // Create initial fact-check record
      const factCheck = new FactCheck({
        text: text.trim(),
        contentLanguage: language,
        user: userId || null,
        newsId: newsId || null,
        status: 'processing',
        requestMetadata: {
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          location: metadata.location
        },
        submittedAt: new Date()
      });

      await factCheck.save();

      try {
        // Call external API with retry logic
        const apiResponse = await this.callExternalApiWithRetry({
          text: text.trim(),
          language
        });

        // Update fact-check record with API response
        factCheck.externalApiId = apiResponse.id;
        factCheck.status = apiResponse.status || 'verified';
        factCheck.credibilityScore = apiResponse.credibilityScore || 0;
        factCheck.verificationResult = apiResponse.verificationResult;
        factCheck.aiAnalysis = apiResponse.aiAnalysis;
        factCheck.sources = this.formatSources(apiResponse.sources || []);
        factCheck.confidence = apiResponse.confidence || 0;
        factCheck.processingTime = apiResponse.processingTime;
        factCheck.verifiedAt = new Date();

        await factCheck.save();

        return this.formatFactCheckResponse(factCheck);

      } catch (apiError) {
        // Update fact-check record with error information
        factCheck.status = 'failed';
        
        // Better error parsing from API response
        let errorMessage = apiError.message;
        if (apiError.response && apiError.response.data) {
          if (apiError.response.data.message) {
            errorMessage = apiError.response.data.message;
          } else if (apiError.response.data.error) {
            errorMessage = apiError.response.data.error;
          }
        }
        
        factCheck.errorInfo = {
          message: errorMessage,
          code: apiError.code || 'API_ERROR',
          timestamp: new Date()
        };

        await factCheck.save();

        throw new Error(errorMessage);
      }

    } catch (error) {
      console.error('Fact check service error:', error);
      throw error;
    }
  }

  /**
   * Call external fact-check API with retry logic
   * @param {Object} payload - API payload
   * @returns {Promise<Object>} - API response
   */
  async callExternalApiWithRetry(payload) {
    let lastError;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`Fact-check API attempt ${attempt}/${this.maxRetries}`);

        // Prepare payload for external API
        const apiPayload = {
          text: payload.text,
          language: payload.language
        };

        console.log('Sending to external API:', JSON.stringify(apiPayload));

        const response = await axios.post(this.externalApiUrl, apiPayload, {
          timeout: this.apiTimeout,
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'NewsPortal-FactCheck/1.0'
          }
        });

        if (response.data) {
          console.log('Fact-check API call successful');
          return response.data;
        }

        throw new Error('Empty response from fact-check API');

      } catch (error) {
        lastError = error;
        console.error(`Fact-check API attempt ${attempt} failed:`, error.message);

        if (attempt < this.maxRetries) {
          // Wait before retry
          await this.delay(this.retryDelay * attempt);
        }
      }
    }

    throw new Error(`Fact-check API failed after ${this.maxRetries} attempts: ${lastError.message}`);
  }

  /**
   * Format sources from external API response
   * @param {Array} sources - Raw sources from API
   * @returns {Array} - Formatted sources
   */
  formatSources(sources) {
    return sources.map(source => ({
      url: source.url || '',
      name: source.name || 'Unknown Source',
      excerpt: source.excerpt || '',
      relevance: source.relevance || 0
    }));
  }

  /**
   * Get a specific fact-check by ID
   * @param {string} factCheckId - Fact-check ID
   * @param {string} userId - User ID (optional)
   * @returns {Promise<Object>} - Fact check data
   */
  async getFactCheck(factCheckId, userId = null) {
    try {
      let query = { _id: factCheckId };

      // If not authenticated user, only show public fact-checks
      if (!userId) {
        query.isPublic = true;
        query.moderationStatus = { $in: ['unmoderated', 'approved'] };
      }

      const factCheck = await FactCheck.findOne(query)
        .populate('user', 'name role')
        .populate('moderatedBy', 'name role');

      if (!factCheck) {
        throw new Error('Fact-check not found');
      }

      // Increment view count
      await factCheck.incrementView();

      return this.formatFactCheckResponse(factCheck);

    } catch (error) {
      console.error('Get fact-check error:', error);
      throw error;
    }
  }

  /**
   * Get user's fact-check history
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} - Paginated fact-checks
   */
  async getUserFactChecks(userId, options = {}) {
    try {
      const { page = 1, limit = 10, status } = options;

      const result = await FactCheck.findByUser(userId, {
        page: parseInt(page),
        limit: parseInt(limit),
        status
      });

      return {
        factChecks: result.docs.map(fc => this.formatFactCheckResponse(fc)),
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalDocs: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit
        }
      };

    } catch (error) {
      console.error('Get user fact-checks error:', error);
      throw error;
    }
  }

  /**
   * Get public fact-checks with filtering
   * @param {Object} options - Query options
   * @returns {Promise<Object>} - Paginated fact-checks
   */
  async getPublicFactChecks(options = {}) {
    try {
      const { page = 1, limit = 10, verificationResult, language } = options;

      const result = await FactCheck.findPublic({
        page: parseInt(page),
        limit: parseInt(limit),
        verificationResult,
        language
      });

      return {
        factChecks: result.docs.map(fc => this.formatFactCheckResponse(fc)),
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalDocs: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit
        }
      };

    } catch (error) {
      console.error('Get public fact-checks error:', error);
      throw error;
    }
  }

  /**
   * Search fact-checks by text
   * @param {string} searchText - Text to search
   * @param {Object} options - Search options
   * @returns {Promise<Object>} - Search results
   */
  async searchFactChecks(searchText, options = {}) {
    try {
      const { page = 1, limit = 10, language } = options;

      if (!searchText || searchText.trim().length < 3) {
        throw new Error('Search text must be at least 3 characters long');
      }

      const result = await FactCheck.searchByText(searchText.trim(), {
        page: parseInt(page),
        limit: parseInt(limit),
        language
      });

      return {
        query: searchText.trim(),
        factChecks: result.docs.map(fc => this.formatFactCheckResponse(fc)),
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalDocs: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit
        }
      };

    } catch (error) {
      console.error('Search fact-checks error:', error);
      throw error;
    }
  }

  /**
   * Get fact-check statistics
   * @param {Object} filters - Optional filters
   * @returns {Promise<Object>} - Statistics
   */
  async getFactCheckStats(filters = {}) {
    try {
      const stats = await FactCheck.getStats(filters);
      
      if (!stats || stats.length === 0) {
        return {
          totalFactChecks: 0,
          trueCount: 0,
          falseCount: 0,
          needsReviewCount: 0,
          averageCredibilityScore: 0,
          averageConfidence: 0,
          averageProcessingTime: 0
        };
      }

      return stats[0];

    } catch (error) {
      console.error('Get fact-check stats error:', error);
      throw error;
    }
  }

  /**
   * Update fact-check moderation status (Admin/Moderator only)
   * @param {string} factCheckId - Fact-check ID
   * @param {Object} moderation - Moderation data
   * @param {string} moderatorId - Moderator user ID
   * @returns {Promise<Object>} - Updated fact-check
   */
  async moderateFactCheck(factCheckId, moderation, moderatorId) {
    try {
      const { status, notes, isPublic } = moderation;

      const factCheck = await FactCheck.findById(factCheckId);
      if (!factCheck) {
        throw new Error('Fact-check not found');
      }

      factCheck.moderationStatus = status;
      factCheck.moderationNotes = notes;
      factCheck.moderatedBy = moderatorId;
      
      if (typeof isPublic === 'boolean') {
        factCheck.isPublic = isPublic;
      }

      await factCheck.save();

      return this.formatFactCheckResponse(factCheck);

    } catch (error) {
      console.error('Moderate fact-check error:', error);
      throw error;
    }
  }

  /**
   * Increment share count for a fact-check
   * @param {string} factCheckId - Fact-check ID
   * @returns {Promise<Object>} - Updated fact-check
   */
  async shareFactCheck(factCheckId) {
    try {
      const factCheck = await FactCheck.findById(factCheckId);
      if (!factCheck) {
        throw new Error('Fact-check not found');
      }

      await factCheck.incrementShare();
      return this.formatFactCheckResponse(factCheck);

    } catch (error) {
      console.error('Share fact-check error:', error);
      throw error;
    }
  }

  /**
   * Format fact-check response for API
   * @param {Object} factCheck - FactCheck document
   * @returns {Object} - Formatted response
   */
  formatFactCheckResponse(factCheck) {
    return {
      id: factCheck._id,
      text: factCheck.text,
      language: factCheck.language,
      status: factCheck.status,
      credibilityScore: factCheck.credibilityScore,
      verificationResult: factCheck.verificationResult,
      verificationSummary: factCheck.verificationSummary,
      reliability: factCheck.reliability,
      aiAnalysis: factCheck.aiAnalysis,
      sources: factCheck.sources || [],
      confidence: factCheck.confidence,
      processingTime: factCheck.processingTime,
      submittedAt: factCheck.submittedAt,
      verifiedAt: factCheck.verifiedAt,
      viewCount: factCheck.viewCount,
      shareCount: factCheck.shareCount,
      isPublic: factCheck.isPublic,
      moderationStatus: factCheck.moderationStatus,
      newsId: factCheck.newsId,
      user: factCheck.user ? {
        id: factCheck.user._id,
        name: factCheck.user.name,
        role: factCheck.user.role
      } : null,
      news: factCheck.newsId && factCheck.newsId.title ? {
        id: factCheck.newsId._id,
        title: factCheck.newsId.title,
        slug: factCheck.newsId.slug
      } : null
    };
  }

  /**
   * Utility function for delays
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} - Promise that resolves after delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Validate supported languages
   * @param {string} language - Language code
   * @returns {boolean} - Whether language is supported
   */
  isLanguageSupported(language) {
    return ['en', 'hi'].includes(language);
  }

  /**
   * Clean up old failed fact-checks (for maintenance)
   * @param {number} daysOld - Days old to consider for cleanup
   * @returns {Promise<number>} - Number of deleted records
   */
  async cleanupFailedFactChecks(daysOld = 7) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const result = await FactCheck.deleteMany({
        status: 'failed',
        submittedAt: { $lt: cutoffDate }
      });

      console.log(`Cleaned up ${result.deletedCount} failed fact-checks older than ${daysOld} days`);
      return result.deletedCount;

    } catch (error) {
      console.error('Cleanup failed fact-checks error:', error);
      throw error;
    }
  }

  /**
   * Get fact-checks for a specific news article
   * @param {string} newsId - News article ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} - Paginated fact-checks
   */
  async getFactChecksByNewsId(newsId, options = {}) {
    try {
      const { page = 1, limit = 10, status } = options;

      const result = await FactCheck.findByNewsId(newsId, {
        page: parseInt(page),
        limit: parseInt(limit),
        status
      });

      return {
        newsId,
        factChecks: result.docs.map(fc => this.formatFactCheckResponse(fc)),
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalDocs: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit
        }
      };

    } catch (error) {
      console.error('Get fact-checks by news ID error:', error);
      throw error;
    }
  }

  /**
   * Check if a news article has been fact-checked
   * @param {string} newsId - News article ID
   * @returns {Promise<Object|null>} - Fact-check summary or null
   */
  async hasNewsBeenFactChecked(newsId) {
    try {
      const factCheck = await FactCheck.hasNewsBeenFactChecked(newsId);
      
      if (!factCheck) {
        return null;
      }

      return {
        hasBeenFactChecked: true,
        factCheckId: factCheck._id,
        verificationResult: factCheck.verificationResult,
        credibilityScore: factCheck.credibilityScore,
        submittedAt: factCheck.submittedAt
      };

    } catch (error) {
      console.error('Check news fact-check status error:', error);
      throw error;
    }
  }
}

module.exports = new FactCheckService();