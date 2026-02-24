const aiService = require('../services/ai/aiService');
const News = require('../models/News');
const { logger } = require('../utils/logger');

/**
 * @swagger
 * components:
 *   schemas:
 *     TitleSuggestionsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: "Title suggestions generated successfully"
 *         data:
 *           type: object
 *           properties:
 *             suggestions:
 *               type: array
 *               items:
 *                 type: string
 *               example: ["Breaking: Major Policy Changes Announced", "Government Reveals New Economic Strategy", "Historic Decision Impacts Local Communities"]
 *             originalTitle:
 *               type: string
 *               example: "Government makes important announcement today"
 *             usage:
 *               type: object
 *               properties:
 *                 total_tokens:
 *                   type: number
 *                   example: 95
 *                 completion_tokens:
 *                   type: number
 *                   example: 45
 *                 prompt_tokens:
 *                   type: number
 *                   example: 50
 *     
 *     DescriptionSuggestionsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: "Description suggestions generated successfully"
 *         data:
 *           type: object
 *           properties:
 *             suggestion:
 *               type: string
 *               example: "<div class='ai-generated-description'><p>Government announces <strong>major policy changes</strong> affecting local communities and economic strategies nationwide.</p><h3>Key Highlights</h3><ul><li>Economic reforms to boost growth</li><li>Community development initiatives</li></ul><p>These changes will have far-reaching implications for citizens across the country...</p></div>"
 *             originalDescription:
 *               type: string
 *               example: "The government made some important announcements today regarding policy changes that will impact citizens."
 *             characterCount:
 *               type: number
 *               example: 512
 *             wordCount:
 *               type: number
 *               example: 85
 *             isHTML:
 *               type: boolean
 *               example: true
 *             format:
 *               type: string
 *               example: "html"
 *             usage:
 *               type: object
 *     
 *     AISuggestionsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: "AI suggestions retrieved successfully"
 *         data:
 *           type: object
 *           properties:
 *             titleSuggestions:
 *               type: array
 *               items:
 *                 type: string
 *             descriptionSuggestions:
 *               type: array
 *               items:
 *                 type: string
 *             originalTitle:
 *               type: string
 *             originalDescription:
 *               type: string
 *             currentTitle:
 *               type: string
 *             currentDescription:
 *               type: string
 *             status:
 *               type: string
 *               enum: ['SUBMITTED', 'AI_ENHANCING', 'ENHANCED', 'APPROVED']
 */

/**
 * Generate title suggestions for a news article
 * @swagger
 * /api/ai/news/{id}/suggest-title:
 *   post:
 *     summary: Generate AI title suggestions for a news article or direct content
 *     description: |
 *       Generate AI-powered title suggestions. Supports two modes:
 *       1. **ID Mode**: Provide a valid news article ID to generate suggestions based on stored content
 *       2. **Direct Content Mode**: Provide title in request body to generate suggestions without a news article
 *       
 *       For direct content mode, you can use any placeholder value for the ID parameter (e.g., "generate").
 *     tags: [AI Enhancement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID or "generate" for direct content mode
 *     requestBody:
 *       description: Optional request body for direct content mode
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 description: Title text to enhance (enables direct content mode)
 *                 example: "Government announces new policy changes"
 *               description:
 *                 type: string
 *                 description: Optional description for additional context
 *                 example: "The government has announced major policy reforms..."
 *               language:
 *                 type: string
 *                 description: Language for AI generation (auto-detected if not provided)
 *                 example: "English"
 *                 enum: [English, Hindi, Punjabi, Urdu, Bengali]
 *               category:
 *                 type: string
 *                 description: News category for context
 *                 example: "Politics"
 *     responses:
 *       200:
 *         description: Title suggestions generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TitleSuggestionsResponse'
 *       400:
 *         description: Bad request or AI generation failed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "Failed to generate title suggestions"
 *                 error:
 *                   type: string
 *                   example: "AI_GENERATION_ERROR"
 *       403:
 *         description: Insufficient permissions or daily limit exceeded
 *       404:
 *         description: News article not found (only in ID mode)
 *       429:
 *         description: Rate limit exceeded
 */
const suggestTitle = async (req, res) => {
  try {
    const { id } = req.params;
    const editorId = req.user.id;
    const userRole = req.user.role;
    const { title, description, language, category } = req.body || {};
    
    // Check permissions
    if (!['EDITOR', 'MODERATOR', 'ADMIN'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Only editors and above can generate AI suggestions',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    let result;
    
    // Check if direct content mode (title provided in body)
    if (title && title.trim().length > 0) {
      logger.info(`Editor ${editorId} requesting title suggestions from direct content`);
      
      // Use direct content mode
      result = await aiService.generateTitleSuggestionsFromContent(
        title,
        { language, category, description },
        editorId
      );
    } else {
      // Use ID mode - fetch from database
      const news = await News.findById(id).select('title titleOriginal status reporter');
      if (!news) {
        return res.status(404).json({
          success: false,
          message: 'News article not found. For direct content mode, provide "title" in request body.',
          error: 'NOT_FOUND'
        });
      }
      
      // Check if article is in valid status for AI enhancement
      if (!['SUBMITTED', 'ENHANCED'].includes(news.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot generate suggestions for article with status: ${news.status}`,
          error: 'INVALID_STATUS'
        });
      }
      
      logger.info(`Editor ${editorId} requesting title suggestions for news ${id}`);
      
      // Generate suggestions from news article
      result = await aiService.generateTitleSuggestions(id, editorId);
    }
    
    res.status(200).json({
      success: true,
      message: 'Title suggestions generated successfully',
      data: {
        suggestions: result.suggestions,
        originalTitle: result.originalTitle,
        language: result.language,
        usage: {
          total_tokens: result.usage?.total_tokens || 0,
          completion_tokens: result.usage?.completion_tokens || 0,
          prompt_tokens: result.usage?.prompt_tokens || 0
        }
      }
    });
    
  } catch (error) {
    logger.error('Suggest title error:', {
      newsId: req.params.id,
      editorId: req.user?.id,
      error: error.message
    });
    
    // Handle specific errors
    if (error.message.includes('Daily AI token limit')) {
      return res.status(429).json({
        success: false,
        message: error.message,
        error: 'DAILY_LIMIT_EXCEEDED'
      });
    }
    
    if (error.message.includes('OpenAI API error')) {
      return res.status(503).json({
        success: false,
        message: 'AI service temporarily unavailable',
        error: 'AI_SERVICE_ERROR'
      });
    }
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to generate title suggestions',
      error: 'AI_GENERATION_ERROR'
    });
  }
};

/**
 * Generate description suggestions for a news article
 * @swagger
 * /api/ai/news/{id}/suggest-description:
 *   post:
 *     summary: Generate AI description suggestions for a news article or direct content
 *     description: |
 *       Generate AI-powered description/content suggestions. Supports two modes:
 *       1. **ID Mode**: Provide a valid news article ID to generate suggestions based on stored content
 *       2. **Direct Content Mode**: Provide description in request body to generate suggestions without a news article
 *       
 *       For direct content mode, you can use any placeholder value for the ID parameter (e.g., "generate").
 *     tags: [AI Enhancement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID or "generate" for direct content mode
 *     requestBody:
 *       description: Optional request body for direct content mode
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               description:
 *                 type: string
 *                 description: Description text to enhance (enables direct content mode)
 *                 example: "The government has announced major policy reforms affecting education and healthcare sectors."
 *               title:
 *                 type: string
 *                 description: Optional title for additional context
 *                 example: "Government Announces Policy Reforms"
 *               language:
 *                 type: string
 *                 description: Language for AI generation (auto-detected if not provided)
 *                 example: "English"
 *                 enum: [English, Hindi, Punjabi, Urdu, Bengali]
 *               category:
 *                 type: string
 *                 description: News category for context
 *                 example: "Politics"
 *     responses:
 *       200:
 *         description: Description suggestions generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/DescriptionSuggestionsResponse'
 *       400:
 *         description: Bad request or AI generation failed
 *       403:
 *         description: Insufficient permissions or daily limit exceeded
 *       404:
 *         description: News article not found (only in ID mode)
 *       429:
 *         description: Rate limit exceeded
 */
const suggestDescription = async (req, res) => {
  try {
    const { id } = req.params;
    const editorId = req.user.id;
    const userRole = req.user.role;
    const { description, title, language, category } = req.body || {};
    
    // Check permissions
    if (!['EDITOR', 'MODERATOR', 'ADMIN'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Only editors and above can generate AI suggestions',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    let result;
    
    // Check if direct content mode (description provided in body)
    if (description && description.trim().length > 0) {
      logger.info(`Editor ${editorId} requesting description suggestions from direct content`);
      
      // Use direct content mode
      result = await aiService.generateDescriptionSuggestionsFromContent(
        description,
        { language, category, title },
        editorId
      );
    } else {
      // Use ID mode - fetch from database
      const news = await News.findById(id).select('description descriptionOriginal status reporter');
      if (!news) {
        return res.status(404).json({
          success: false,
          message: 'News article not found. For direct content mode, provide "description" in request body.',
          error: 'NOT_FOUND'
        });
      }
      
      // Check if article is in valid status for AI enhancement
      if (!['SUBMITTED', 'ENHANCED'].includes(news.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot generate suggestions for article with status: ${news.status}`,
          error: 'INVALID_STATUS'
        });
      }
      
      logger.info(`Editor ${editorId} requesting description suggestions for news ${id}`);
      
      // Generate suggestions from news article
      result = await aiService.generateDescriptionSuggestions(id, editorId);
    }
    
    res.status(200).json({
      success: true,
      message: 'Description suggestions generated successfully',
      data: {
        suggestion: result.suggestion,
        originalDescription: result.originalDescription,
        characterCount: result.characterCount,
        wordCount: result.wordCount,
        isHTML: result.isHTML,
        format: result.format,
        language: result.language,
        usage: {
          total_tokens: result.usage?.total_tokens || 0,
          completion_tokens: result.usage?.completion_tokens || 0,
          prompt_tokens: result.usage?.prompt_tokens || 0
        }
      }
    });
    
  } catch (error) {
    logger.error('Suggest description error:', {
      newsId: req.params.id,
      editorId: req.user?.id,
      error: error.message
    });
    
    // Handle specific errors
    if (error.message.includes('Daily AI token limit')) {
      return res.status(429).json({
        success: false,
        message: error.message,
        error: 'DAILY_LIMIT_EXCEEDED'
      });
    }
    
    if (error.message.includes('OpenAI API error')) {
      return res.status(503).json({
        success: false,
        message: 'AI service temporarily unavailable',
        error: 'AI_SERVICE_ERROR'
      });
    }
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to generate description suggestions',
      error: 'AI_GENERATION_ERROR'
    });
  }
};

/**
 * Get current AI suggestions for a news article
 * @swagger
 * /api/ai/news/{id}/suggestions:
 *   get:
 *     summary: Get current AI suggestions for a news article
 *     tags: [AI Enhancement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     responses:
 *       200:
 *         description: AI suggestions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AISuggestionsResponse'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
const getAISuggestions = async (req, res) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;
    
    // Check permissions
    if (!['EDITOR', 'MODERATOR', 'ADMIN'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Only editors and above can view AI suggestions',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    const suggestions = await aiService.getAISuggestions(id);
    
    res.status(200).json({
      success: true,
      message: 'AI suggestions retrieved successfully',
      data: suggestions
    });
    
  } catch (error) {
    logger.error('Get AI suggestions error:', {
      newsId: req.params.id,
      userId: req.user?.id,
      error: error.message
    });
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NOT_FOUND'
      });
    }
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve AI suggestions',
      error: 'RETRIEVAL_ERROR'
    });
  }
};

/**
 * Clear AI suggestions for a news article
 * @swagger
 * /api/ai/news/{id}/suggestions:
 *   delete:
 *     summary: Clear AI suggestions for a news article
 *     tags: [AI Enhancement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *       - in: query
 *         name: type
 *         required: false
 *         schema:
 *           type: string
 *           enum: [title, description, all]
 *           default: all
 *         description: Type of suggestions to clear
 *     responses:
 *       200:
 *         description: AI suggestions cleared successfully
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
const clearAISuggestions = async (req, res) => {
  try {
    const { id } = req.params;
    const { type = 'all' } = req.query;
    const userRole = req.user.role;
    
    // Check permissions
    if (!['EDITOR', 'MODERATOR', 'ADMIN'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Only editors and above can clear AI suggestions',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    await aiService.clearAISuggestions(id, type);
    
    res.status(200).json({
      success: true,
      message: `${type === 'all' ? 'All' : type} AI suggestions cleared successfully`
    });
    
  } catch (error) {
    logger.error('Clear AI suggestions error:', {
      newsId: req.params.id,
      type: req.query.type,
      userId: req.user?.id,
      error: error.message
    });
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NOT_FOUND'
      });
    }
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to clear AI suggestions',
      error: 'CLEAR_ERROR'
    });
  }
};

/**
 * Get edit history for a news article
 * @swagger
 * /api/ai/news/{id}/edit-history:
 *   get:
 *     summary: Get edit history for a news article
 *     tags: [AI Enhancement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     responses:
 *       200:
 *         description: Edit history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       field:
 *                         type: string
 *                         enum: [title, description]
 *                       before:
 *                         type: string
 *                       after:
 *                         type: string
 *                       editedBy:
 *                         type: object
 *                         properties:
 *                           name:
 *                             type: string
 *                           email:
 *                             type: string
 *                           role:
 *                             type: string
 *                       at:
 *                         type: string
 *                         format: date-time
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
const getEditHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;
    
    // Check permissions
    if (!['EDITOR', 'MODERATOR', 'ADMIN'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Only editors and above can view edit history',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    const editHistory = await aiService.getEditHistory(id);
    
    res.status(200).json({
      success: true,
      message: 'Edit history retrieved successfully',
      data: editHistory
    });
    
  } catch (error) {
    logger.error('Get edit history error:', {
      newsId: req.params.id,
      userId: req.user?.id,
      error: error.message
    });
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NOT_FOUND'
      });
    }
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve edit history',
      error: 'RETRIEVAL_ERROR'
    });
  }
};

/**
 * Get editor's AI usage statistics
 * @swagger
 * /api/ai/usage-stats:
 *   get:
 *     summary: Get editor's daily AI usage statistics
 *     tags: [AI Enhancement]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Usage statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     used:
 *                       type: number
 *                       example: 1250
 *                     limit:
 *                       type: number
 *                       example: 5000
 *                     remaining:
 *                       type: number
 *                       example: 3750
 *                     percentage:
 *                       type: number
 *                       example: 25.0
 *       403:
 *         description: Insufficient permissions
 */
const getUsageStats = async (req, res) => {
  try {
    const editorId = req.user.id;
    const userRole = req.user.role;
    
    // Check permissions
    if (!['EDITOR', 'MODERATOR', 'ADMIN'].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Only editors and above can view usage statistics',
        error: 'INSUFFICIENT_PERMISSIONS'
      });
    }
    
    const stats = aiService.getEditorUsageStats(editorId);
    
    res.status(200).json({
      success: true,
      message: 'Usage statistics retrieved successfully',
      data: stats
    });
    
  } catch (error) {
    logger.error('Get usage stats error:', {
      editorId: req.user?.id,
      error: error.message
    });
    
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve usage statistics',
      error: 'STATS_ERROR'
    });
  }
};

module.exports = {
  suggestTitle,
  suggestDescription,
  getAISuggestions,
  clearAISuggestions,
  getEditHistory,
  getUsageStats
};