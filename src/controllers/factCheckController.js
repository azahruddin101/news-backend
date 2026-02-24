const factCheckService = require('../services/factCheckService');
const locationService = require('../services/locationService');

/**
 * Submit text for fact verification
 * @route POST /api/fact-check/verify
 * @access Public (with optional authentication)
 */
const verifyFact = async (req, res) => {
  try {
    const { text, language = 'en', newsId } = req.body;
    const userId = req.user ? req.user.id : null;

    // Get request metadata
    const submissionLocation = await locationService.getSubmissionLocation(req);
    const metadata = {
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      location: submissionLocation
    };

    // Verify the fact using the service
    const result = await factCheckService.verifyFact({
      text,
      language,
      userId,
      newsId,
      metadata
    });

    res.status(201).json({
      success: true,
      message: 'Fact verification completed successfully',
      data: result
    });

  } catch (error) {
    console.error('Verify fact error:', error);

    if (error.message.includes('Fact verification failed')) {
      return res.status(503).json({
        success: false,
        message: 'Fact verification service temporarily unavailable',
        error: 'SERVICE_UNAVAILABLE',
        details: error.message
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to verify fact',
      error: 'VERIFICATION_ERROR'
    });
  }
};

/**
 * Get specific fact-check result
 * @route GET /api/fact-check/:id
 * @access Public (with optional authentication)
 */
const getFactCheck = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user ? req.user.id : null;

    const factCheck = await factCheckService.getFactCheck(id, userId);

    res.status(200).json({
      success: true,
      message: 'Fact-check retrieved successfully',
      data: factCheck
    });

  } catch (error) {
    console.error('Get fact-check error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'Fact-check not found',
        error: 'NOT_FOUND'
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve fact-check',
      error: 'RETRIEVAL_ERROR'
    });
  }
};

/**
 * Get user's fact-check history
 * @route GET /api/fact-check/my-checks
 * @access Private
 */
const getMyFactChecks = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;

    const result = await factCheckService.getUserFactChecks(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      status
    });

    res.status(200).json({
      success: true,
      message: 'User fact-checks retrieved successfully',
      data: result
    });

  } catch (error) {
    console.error('Get my fact-checks error:', error);
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve fact-checks',
      error: 'RETRIEVAL_ERROR'
    });
  }
};

/**
 * Get public fact-checks with filtering
 * @route GET /api/fact-check
 * @access Public
 */
const getPublicFactChecks = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      verificationResult, 
      language 
    } = req.query;

    const result = await factCheckService.getPublicFactChecks({
      page: parseInt(page),
      limit: parseInt(limit),
      verificationResult,
      language
    });

    res.status(200).json({
      success: true,
      message: 'Public fact-checks retrieved successfully',
      data: result
    });

  } catch (error) {
    console.error('Get public fact-checks error:', error);
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve fact-checks',
      error: 'RETRIEVAL_ERROR'
    });
  }
};

/**
 * Search fact-checks by text
 * @route GET /api/fact-check/search
 * @access Public
 */
const searchFactChecks = async (req, res) => {
  try {
    const { q, page = 1, limit = 10, language } = req.query;

    if (!q || q.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 3 characters long',
        error: 'INVALID_QUERY'
      });
    }

    const result = await factCheckService.searchFactChecks(q.trim(), {
      page: parseInt(page),
      limit: parseInt(limit),
      language
    });

    res.status(200).json({
      success: true,
      message: 'Fact-check search completed successfully',
      data: result
    });

  } catch (error) {
    console.error('Search fact-checks error:', error);
    
    res.status(400).json({
      success: false,
      message: error.message || 'Search failed',
      error: 'SEARCH_ERROR'
    });
  }
};

/**
 * Get fact-check statistics
 * @route GET /api/fact-check/stats
 * @access Private (Admin, Moderator, Editor)
 */
const getFactCheckStats = async (req, res) => {
  try {
    const { language, dateFrom, dateTo } = req.query;

    // Build filters
    const filters = {};
    if (language) filters.language = language;
    if (dateFrom || dateTo) {
      filters.submittedAt = {};
      if (dateFrom) filters.submittedAt.$gte = new Date(dateFrom);
      if (dateTo) filters.submittedAt.$lte = new Date(dateTo);
    }

    const stats = await factCheckService.getFactCheckStats(filters);

    res.status(200).json({
      success: true,
      message: 'Fact-check statistics retrieved successfully',
      data: stats
    });

  } catch (error) {
    console.error('Get fact-check stats error:', error);
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve statistics',
      error: 'STATS_ERROR'
    });
  }
};

/**
 * Moderate fact-check (Admin/Moderator only)
 * @route POST /api/fact-check/:id/moderate
 * @access Private (Admin, Moderator)
 */
const moderateFactCheck = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, isPublic } = req.body;
    const moderatorId = req.user.id;

    const result = await factCheckService.moderateFactCheck(
      id,
      { status, notes, isPublic },
      moderatorId
    );

    res.status(200).json({
      success: true,
      message: 'Fact-check moderated successfully',
      data: result
    });

  } catch (error) {
    console.error('Moderate fact-check error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'Fact-check not found',
        error: 'NOT_FOUND'
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to moderate fact-check',
      error: 'MODERATION_ERROR'
    });
  }
};

/**
 * Share fact-check (increment share count)
 * @route POST /api/fact-check/:id/share
 * @access Public
 */
const shareFactCheck = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await factCheckService.shareFactCheck(id);

    res.status(200).json({
      success: true,
      message: 'Fact-check shared successfully',
      data: {
        id: result.id,
        shareCount: result.shareCount
      }
    });

  } catch (error) {
    console.error('Share fact-check error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'Fact-check not found',
        error: 'NOT_FOUND'
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to share fact-check',
      error: 'SHARE_ERROR'
    });
  }
};

/**
 * Get fact-check analytics for specific fact-check (Admin/Editor only)
 * @route GET /api/fact-check/:id/analytics
 * @access Private (Admin, Editor, Moderator)
 */
const getFactCheckAnalytics = async (req, res) => {
  try {
    const { id } = req.params;

    const factCheck = await factCheckService.getFactCheck(id, req.user.id);

    // Return enhanced analytics data
    const analytics = {
      id: factCheck.id,
      text: factCheck.text,
      language: factCheck.language,
      status: factCheck.status,
      verificationResult: factCheck.verificationResult,
      credibilityScore: factCheck.credibilityScore,
      confidence: factCheck.confidence,
      processingTime: factCheck.processingTime,
      viewCount: factCheck.viewCount,
      shareCount: factCheck.shareCount,
      submittedAt: factCheck.submittedAt,
      verifiedAt: factCheck.verifiedAt,
      reliability: factCheck.reliability,
      sourcesCount: factCheck.sources ? factCheck.sources.length : 0,
      user: factCheck.user,
      moderationStatus: factCheck.moderationStatus
    };

    res.status(200).json({
      success: true,
      message: 'Fact-check analytics retrieved successfully',
      data: analytics
    });

  } catch (error) {
    console.error('Get fact-check analytics error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'Fact-check not found',
        error: 'NOT_FOUND'
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve analytics',
      error: 'ANALYTICS_ERROR'
    });
  }
};

/**
 * Get supported languages
 * @route GET /api/fact-check/languages
 * @access Public
 */
const getSupportedLanguages = async (req, res) => {
  try {
    const languages = [
      {
        code: 'en',
        name: 'English',
        nativeName: 'English'
      },
      {
        code: 'hi',
        name: 'Hindi',
        nativeName: 'हिन्दी'
      }
    ];

    res.status(200).json({
      success: true,
      message: 'Supported languages retrieved successfully',
      data: {
        languages,
        default: 'en'
      }
    });

  } catch (error) {
    console.error('Get supported languages error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve supported languages',
      error: 'LANGUAGES_ERROR'
    });
  }
};

/**
 * Clean up old failed fact-checks (Admin only - maintenance endpoint)
 * @route DELETE /api/fact-check/cleanup
 * @access Private (Admin only)
 */
const cleanupFailedFactChecks = async (req, res) => {
  try {
    const { daysOld = 7 } = req.query;

    const deletedCount = await factCheckService.cleanupFailedFactChecks(parseInt(daysOld));

    res.status(200).json({
      success: true,
      message: 'Cleanup completed successfully',
      data: {
        deletedCount,
        daysOld: parseInt(daysOld)
      }
    });

  } catch (error) {
    console.error('Cleanup failed fact-checks error:', error);
    
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to cleanup fact-checks',
      error: 'CLEANUP_ERROR'
    });
  }
};

/**
 * Get fact-checks for a specific news article
 * @route GET /api/fact-check/news/:newsId
 * @access Public (with optional authentication)
 */
const getFactChecksByNewsId = async (req, res) => {
  try {
    const { newsId } = req.params;
    const { page = 1, limit = 10, status } = req.query;

    const result = await factCheckService.getFactChecksByNewsId(newsId, {
      page: parseInt(page),
      limit: parseInt(limit),
      status
    });

    res.status(200).json({
      success: true,
      message: 'Fact-checks for news article retrieved successfully',
      data: result
    });

  } catch (error) {
    console.error('Get fact-checks by news ID error:', error);

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve fact-checks for news article',
      error: 'RETRIEVAL_ERROR'
    });
  }
};

/**
 * Check if a news article has been fact-checked
 * @route GET /api/fact-check/news/:newsId/status
 * @access Public
 */
const checkNewsFactCheckStatus = async (req, res) => {
  try {
    const { newsId } = req.params;

    const result = await factCheckService.hasNewsBeenFactChecked(newsId);

    if (!result) {
      return res.status(200).json({
        success: true,
        message: 'News article has not been fact-checked',
        data: {
          hasBeenFactChecked: false,
          newsId
        }
      });
    }

    res.status(200).json({
      success: true,
      message: 'News article fact-check status retrieved successfully',
      data: {
        newsId,
        ...result
      }
    });

  } catch (error) {
    console.error('Check news fact-check status error:', error);

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to check news fact-check status',
      error: 'STATUS_CHECK_ERROR'
    });
  }
};

module.exports = {
  verifyFact,
  getFactCheck,
  getMyFactChecks,
  getPublicFactChecks,
  searchFactChecks,
  getFactCheckStats,
  moderateFactCheck,
  shareFactCheck,
  getFactCheckAnalytics,
  getSupportedLanguages,
  cleanupFailedFactChecks,
  getFactChecksByNewsId,
  checkNewsFactCheckStatus
};