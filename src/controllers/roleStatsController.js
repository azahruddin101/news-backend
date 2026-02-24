const roleStatsService = require('../services/roleStatsService');
const aiService = require('../services/ai/aiService');
const { logger } = require('../utils/logger');

/**
 * @swagger
 * components:
 *   schemas:
 *     ReporterStatsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: "Reporter statistics retrieved successfully"
 *         data:
 *           type: object
 *           properties:
 *             summary:
 *               type: object
 *               properties:
 *                 totalArticles:
 *                   type: number
 *                   example: 25
 *                 publishedArticles:
 *                   type: number
 *                   example: 18
 *                 approvalRate:
 *                   type: number
 *                   example: 72.5
 *                 timeframe:
 *                   type: string
 *                   example: "Last 30 days"
 *             performance:
 *               type: object
 *               properties:
 *                 avgViews:
 *                   type: number
 *                 totalViews:
 *                   type: number
 *                 featuredCount:
 *                   type: number
 *     
 *     EditorStatsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 *           properties:
 *             summary:
 *               type: object
 *               properties:
 *                 articlesApproved:
 *                   type: number
 *                 articlesRejected:
 *                   type: number
 *                 approvalRate:
 *                   type: number
 *                 pendingArticles:
 *                   type: number
 *             aiUsage:
 *               type: object
 *               properties:
 *                 aiEnhancedArticles:
 *                   type: number
 *                 titleSuggestionsUsed:
 *                   type: number
 *     
 *     ModeratorStatsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         message:
 *           type: string
 *         data:
 *           type: object
 *           properties:
 *             summary:
 *               type: object
 *               properties:
 *                 usersApproved:
 *                   type: number
 *                 usersDisabled:
 *                   type: number
 *                 pendingUsers:
 *                   type: number
 *                 platformHealthScore:
 *                   type: number
 */

/**
 * Get reporter-specific dashboard statistics
 * @swagger
 * /api/stats/reporter:
 *   get:
 *     summary: Get reporter dashboard statistics
 *     tags: [Role Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         required: false
 *         schema:
 *           type: number
 *           default: 30
 *         description: Number of days to include in statistics (default 30)
 *     responses:
 *       200:
 *         description: Reporter statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ReporterStatsResponse'
 *       403:
 *         description: Access denied - Reporter role required
 *       400:
 *         description: Bad request or data retrieval error
 */
const getReporterStats = async (req, res) => {
  try {
    const reporterId = req.user.id;
    const userRole = req.user.role;
    
    // Check if user is a REPORTER
    if (userRole !== 'REPORTER' && userRole !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Reporter role required.',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    const { timeframe = 30 } = req.query;
    const timeframeNum = parseInt(timeframe);
    
    if (isNaN(timeframeNum) || timeframeNum < 1 || timeframeNum > 365) {
      return res.status(400).json({
        success: false,
        message: 'Invalid timeframe. Must be between 1 and 365 days.',
        error: 'INVALID_TIMEFRAME'
      });
    }
    
    logger.info(`Fetching reporter stats for user ${reporterId}, timeframe: ${timeframeNum} days`);
    
    const stats = await roleStatsService.getReporterStats(reporterId, { timeframe: timeframeNum });
    
    res.status(200).json({
      success: true,
      message: 'Reporter statistics retrieved successfully',
      data: stats
    });
    
  } catch (error) {
    logger.error('Reporter stats error:', {
      userId: req.user?.id,
      error: error.message
    });
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve reporter statistics',
      error: 'STATS_RETRIEVAL_ERROR'
    });
  }
};

/**
 * Get editor-specific dashboard statistics
 * @swagger
 * /api/stats/editor:
 *   get:
 *     summary: Get editor dashboard statistics
 *     tags: [Role Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         required: false
 *         schema:
 *           type: number
 *           default: 30
 *         description: Number of days to include in statistics (default 30)
 *     responses:
 *       200:
 *         description: Editor statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EditorStatsResponse'
 *       403:
 *         description: Access denied - Editor role required
 *       400:
 *         description: Bad request or data retrieval error
 */
const getEditorStats = async (req, res) => {
  try {
    const editorId = req.user.id;
    const userRole = req.user.role;
    
    // Check if user is an EDITOR
    if (userRole !== 'EDITOR') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Editor role required.',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    const { timeframe = 30 } = req.query;
    const timeframeNum = parseInt(timeframe);
    
    if (isNaN(timeframeNum) || timeframeNum < 1 || timeframeNum > 365) {
      return res.status(400).json({
        success: false,
        message: 'Invalid timeframe. Must be between 1 and 365 days.',
        error: 'INVALID_TIMEFRAME'
      });
    }
    
    logger.info(`Fetching editor stats for user ${editorId}, timeframe: ${timeframeNum} days`);
    
    const [stats, aiUsageStats] = await Promise.all([
      roleStatsService.getEditorStats(editorId, { timeframe: timeframeNum }),
      aiService.getEditorUsageStats(editorId)
    ]);
    
    // Merge AI usage stats with editor stats
    stats.aiUsage = {
      ...stats.aiUsage,
      tokenUsage: aiUsageStats
    };
    
    res.status(200).json({
      success: true,
      message: 'Editor statistics retrieved successfully',
      data: stats
    });
    
  } catch (error) {
    logger.error('Editor stats error:', {
      userId: req.user?.id,
      error: error.message
    });
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve editor statistics',
      error: 'STATS_RETRIEVAL_ERROR'
    });
  }
};

/**
 * Get moderator-specific dashboard statistics
 * @swagger
 * /api/stats/moderator:
 *   get:
 *     summary: Get moderator dashboard statistics
 *     tags: [Role Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         required: false
 *         schema:
 *           type: number
 *           default: 30
 *         description: Number of days to include in statistics (default 30)
 *     responses:
 *       200:
 *         description: Moderator statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ModeratorStatsResponse'
 *       403:
 *         description: Access denied - Moderator role required
 *       400:
 *         description: Bad request or data retrieval error
 */
const getModeratorStats = async (req, res) => {
  try {
    const moderatorId = req.user.id;
    const userRole = req.user.role;
    
    // Check if user is a MODERATOR
    if (userRole !== 'MODERATOR') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Moderator role required.',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    const { timeframe = 30 } = req.query;
    const timeframeNum = parseInt(timeframe);
    
    if (isNaN(timeframeNum) || timeframeNum < 1 || timeframeNum > 365) {
      return res.status(400).json({
        success: false,
        message: 'Invalid timeframe. Must be between 1 and 365 days.',
        error: 'INVALID_TIMEFRAME'
      });
    }
    
    logger.info(`Fetching moderator stats for user ${moderatorId}, timeframe: ${timeframeNum} days`);
    
    const stats = await roleStatsService.getModeratorStats(moderatorId, { timeframe: timeframeNum });
    
    res.status(200).json({
      success: true,
      message: 'Moderator statistics retrieved successfully',
      data: stats
    });
    
  } catch (error) {
    logger.error('Moderator stats error:', {
      userId: req.user?.id,
      error: error.message
    });
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve moderator statistics',
      error: 'STATS_RETRIEVAL_ERROR'
    });
  }
};

/**
 * Get enhanced admin dashboard statistics
 * @swagger
 * /api/stats/admin:
 *   get:
 *     summary: Get enhanced admin dashboard statistics
 *     tags: [Role Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         required: false
 *         schema:
 *           type: number
 *           default: 30
 *         description: Number of days to include in statistics (default 30)
 *     responses:
 *       200:
 *         description: Enhanced admin statistics retrieved successfully
 *       403:
 *         description: Access denied - Admin role required
 *       400:
 *         description: Bad request or data retrieval error
 */
const getEnhancedAdminStats = async (req, res) => {
  try {
    const userRole = req.user.role;
    
    // Check if user is an ADMIN
    if (userRole !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin role required.',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    const { timeframe = 30 } = req.query;
    const timeframeNum = parseInt(timeframe);
    
    if (isNaN(timeframeNum) || timeframeNum < 1 || timeframeNum > 365) {
      return res.status(400).json({
        success: false,
        message: 'Invalid timeframe. Must be between 1 and 365 days.',
        error: 'INVALID_TIMEFRAME'
      });
    }
    
    logger.info(`Fetching enhanced admin stats, timeframe: ${timeframeNum} days`);
    
    const stats = await roleStatsService.getEnhancedAdminStats({ timeframe: timeframeNum });
    
    res.status(200).json({
      success: true,
      message: 'Enhanced admin statistics retrieved successfully',
      data: stats
    });
    
  } catch (error) {
    logger.error('Enhanced admin stats error:', {
      userId: req.user?.id,
      error: error.message
    });
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve admin statistics',
      error: 'STATS_RETRIEVAL_ERROR'
    });
  }
};

/**
 * Get AI usage statistics across all roles (for admins)
 * @swagger
 * /api/stats/ai-overview:
 *   get:
 *     summary: Get comprehensive AI usage statistics
 *     tags: [Role Statistics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: AI usage statistics retrieved successfully
 *       403:
 *         description: Access denied - Admin/Editor role required
 *       400:
 *         description: Bad request or data retrieval error
 */
const getAIUsageOverview = async (req, res) => {
  try {
    const userRole = req.user.role;
    
    // Check if user is ADMIN or EDITOR
    if (!['ADMIN', 'EDITOR'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin or Editor role required.',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    logger.info(`Fetching AI usage overview for user ${req.user.id}`);
    
    // For now, return the existing AI usage stats for the current user
    // In a full implementation, admins would see system-wide AI usage
    const stats = aiService.getEditorUsageStats(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'AI usage statistics retrieved successfully',
      data: {
        userStats: stats,
        note: 'System-wide AI usage statistics will be available in future releases'
      }
    });
    
  } catch (error) {
    logger.error('AI usage overview error:', {
      userId: req.user?.id,
      error: error.message
    });
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve AI usage statistics',
      error: 'STATS_RETRIEVAL_ERROR'
    });
  }
};

module.exports = {
  getReporterStats,
  getEditorStats,
  getModeratorStats,
  getEnhancedAdminStats,
  getAIUsageOverview
};