const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     News:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         title:
 *           type: string
 *         description:
 *           type: string
 *         content:
 *           type: string
 *         slug:
 *           type: string
 *         status:
 *           type: string
 *           enum: [draft, pending, published, rejected, SUBMITTED, FACT_CHECKED, AI_ENHANCING, ENHANCED, APPROVED, REJECTED_FACT, REJECTED_EDIT]
 *         category:
 *           type: string
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *         language:
 *           type: string
 *           enum: [Hindi, English, Punjabi, Urdu, Bengali]
 *         accessType:
 *           type: string
 *           enum: [free, premium]
 *         reporter:
 *           $ref: '#/components/schemas/User'
 *         editor:
 *           $ref: '#/components/schemas/User'
 *         approvedBy:
 *           $ref: '#/components/schemas/User'
 *         isActive:
 *           type: boolean
 *           description: Whether the news article is enabled (true) or disabled (false)
 *         featured:
 *           type: boolean
 *           description: Whether the article is marked as featured
 *         trending:
 *           type: boolean
 *           description: Whether the article is marked as trending
 *         breaking:
 *           type: boolean
 *           description: Whether the article is marked as breaking news
 *         sponsored:
 *           type: boolean
 *           description: Whether the article is marked as sponsored content
 *         priority:
 *           type: string
 *           enum: [low, normal, high, urgent]
 *           description: Priority level of the news article
 *         media:
 *           type: array
 *           items:
 *             type: string
 *           description: Array of media URLs (images/videos)
 *         geotag:
 *           type: object
 *           properties:
 *             district:
 *               type: string
 *             city:
 *               type: string
 *             state:
 *               type: string
 *         publishingDate:
 *           type: string
 *           format: date-time
 *         approvedAt:
 *           type: string
 *           format: date-time
 *         rejectedAt:
 *           type: string
 *           format: date-time
 *         rejectionReason:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *         views:
 *           type: number
 *         likes:
 *           type: number
 *         shares:
 *           type: number
 *         commentCount:
 *           type: number
 */

const newsController = require('../controllers/newsController');
const likeController = require('../controllers/likeController');
const commentController = require('../controllers/commentController');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { newsMediaUpload } = require('../middleware/upload');
const { createNewsValidation, updateNewsValidation, approveRejectValidation, enableDisableValidation, statusValidation, featuredValidation, trendingValidation, breakingValidation, sponsoredValidation, priorityValidation } = require('../validators/newsValidation');
const { validateFieldUpdate } = require('../validators/aiValidation');
const { 
  validate,
  toggleLikeSchema,
  getLikesQuerySchema,
  createCommentSchema,
  updateCommentSchema,
  createReplySchema,
  getCommentsQuerySchema,
  getRepliesQuerySchema,
  moderateCommentSchema,
  newsIdParamSchema,
  commentIdParamSchema,
  newsCommentParamSchema,
  engagementAnalyticsQuerySchema,
  rateLimitConfig
} = require('../validators/engagementValidation');
const rateLimit = require('express-rate-limit');

// ==========================================
// RATE LIMITERS FOR ENGAGEMENT
// ==========================================

const likeRateLimit = rateLimit(rateLimitConfig.like);
const commentRateLimit = rateLimit(rateLimitConfig.comment);
const reportRateLimit = rateLimit(rateLimitConfig.report);

// ==========================================
// LIKE ENDPOINTS
// ==========================================

/**
 * @swagger
 * /api/news/{id}/like:
 *   post:
 *     summary: Toggle like on news article
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           pattern: ^[0-9a-fA-F]{24}$
 *         description: News article ID
 *     responses:
 *       200:
 *         description: Like toggled successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: News article not found
 */
router.post('/:id/like',
  authenticate,
  validate(newsIdParamSchema, 'params'),
  likeRateLimit,
  require('../middleware/premiumAccess').addSubscriptionContext,
  likeController.toggleLike
);

/**
 * @swagger
 * /api/news/{id}/like/status:
 *   get:
 *     summary: Get like status for current user
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Like status retrieved successfully
 */
router.get('/:id/like/status',
  authenticate,
  validate(newsIdParamSchema, 'params'),
  likeController.getLikeStatus
);

/**
 * @swagger
 * /api/news/{id}/likes:
 *   get:
 *     summary: Get likes for news article
 *     tags: [News Engagement]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: includeUsers
 *         schema:
 *           type: boolean
 *           default: false
 *     responses:
 *       200:
 *         description: Likes retrieved successfully
 */
router.get('/:id/likes',
  validate(newsIdParamSchema, 'params'),
  validate(getLikesQuerySchema, 'query'),
  require('../middleware/premiumAccess').allowGuestAccess,
  likeController.getLikes
);

/**
 * @swagger
 * /api/news/{id}/likes/analytics:
 *   get:
 *     summary: Get like analytics (Admin/Editor only)
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Like analytics retrieved successfully
 */
router.get('/:id/likes/analytics',
  authenticate,
  authorize('ADMIN', 'MODERATOR', 'EDITOR'),
  validate(newsIdParamSchema, 'params'),
  validate(engagementAnalyticsQuerySchema, 'query'),
  likeController.getLikeAnalytics
);

// ==========================================
// COMMENT ENDPOINTS
// ==========================================

/**
 * @swagger
 * /api/news/{id}/comments:
 *   post:
 *     summary: Create comment on news article
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 1000
 *     responses:
 *       201:
 *         description: Comment created successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 */
router.post('/:id/comments',
  authenticate,
  validate(newsIdParamSchema, 'params'),
  validate(createCommentSchema),
  commentRateLimit,
  require('../middleware/premiumAccess').addSubscriptionContext,
  commentController.createComment
);

/**
 * @swagger
 * /api/news/{id}/comments:
 *   get:
 *     summary: Get comments for news article
 *     tags: [News Engagement]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, oldest, popular]
 *           default: newest
 *     responses:
 *       200:
 *         description: Comments retrieved successfully
 */
router.get('/:id/comments',
  validate(newsIdParamSchema, 'params'),
  validate(getCommentsQuerySchema, 'query'),
  require('../middleware/premiumAccess').allowGuestAccess,
  commentController.getComments
);

/**
 * @swagger
 * /api/news/{id}/comments/{commentId}/reply:
 *   post:
 *     summary: Reply to a comment
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 1000
 *     responses:
 *       201:
 *         description: Reply created successfully
 */
router.post('/:id/comments/:commentId/reply',
  authenticate,
  validate(newsCommentParamSchema, 'params'),
  validate(createReplySchema),
  commentRateLimit,
  require('../middleware/premiumAccess').addSubscriptionContext,
  commentController.replyToComment
);

/**
 * @swagger
 * /api/news/{id}/comments/{commentId}/replies:
 *   get:
 *     summary: Get replies to a comment
 *     tags: [News Engagement]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Replies retrieved successfully
 */
router.get('/:id/comments/:commentId/replies',
  validate(newsCommentParamSchema, 'params'),
  validate(getRepliesQuerySchema, 'query'),
  require('../middleware/premiumAccess').allowGuestAccess,
  commentController.getReplies
);

/**
 * @swagger
 * /api/news/{id}/comments/{commentId}:
 *   put:
 *     summary: Update/Edit comment
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 1000
 *               reason:
 *                 type: string
 *                 maxLength: 200
 *     responses:
 *       200:
 *         description: Comment updated successfully
 *       403:
 *         description: Cannot edit this comment
 */
router.put('/:id/comments/:commentId',
  authenticate,
  validate(newsCommentParamSchema, 'params'),
  validate(updateCommentSchema),
  commentController.updateComment
);

/**
 * @swagger
 * /api/news/{id}/comments/{commentId}:
 *   delete:
 *     summary: Delete comment
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Comment deleted successfully
 *       403:
 *         description: Cannot delete this comment
 */
router.delete('/:id/comments/:commentId',
  authenticate,
  validate(newsCommentParamSchema, 'params'),
  commentController.deleteComment
);

/**
 * @swagger
 * /api/news/{id}/comments/{commentId}/moderate:
 *   post:
 *     summary: Moderate comment (Admin/Moderator only)
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - action
 *               - reason
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [approve, hide, delete]
 *               reason:
 *                 type: string
 *                 maxLength: 300
 *     responses:
 *       200:
 *         description: Comment moderated successfully
 *       403:
 *         description: Insufficient permissions
 */
router.post('/:id/comments/:commentId/moderate',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  validate(newsCommentParamSchema, 'params'),
  validate(moderateCommentSchema),
  commentController.moderateComment
);

/**
 * @swagger
 * /api/news/{id}/comments/{commentId}/thread:
 *   get:
 *     summary: Get comment thread with nested replies
 *     tags: [News Engagement]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Comment thread retrieved successfully
 */
router.get('/:id/comments/:commentId/thread',
  validate(newsCommentParamSchema, 'params'),
  require('../middleware/premiumAccess').allowGuestAccess,
  commentController.getCommentThread
);

// ==========================================
// USER ENGAGEMENT ENDPOINTS
// ==========================================

/**
 * @swagger
 * /api/news/likes/my-likes:
 *   get:
 *     summary: Get current user's liked articles
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: User likes retrieved successfully
 */
router.get('/likes/my-likes',
  authenticate,
  likeController.getMyLikes
);

/**
 * @swagger
 * /api/news/likes/my-likes:
 *   delete:
 *     summary: Remove all user's likes (GDPR compliance)
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All likes removed successfully
 */
router.delete('/likes/my-likes',
  authenticate,
  likeController.removeAllMyLikes
);

/**
 * @swagger
 * /api/news/comments/my-comments:
 *   get:
 *     summary: Get current user's comments
 *     tags: [News Engagement]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, pending, hidden, all]
 *           default: active
 *     responses:
 *       200:
 *         description: User comments retrieved successfully
 */
router.get('/comments/my-comments',
  authenticate,
  commentController.getMyComments
);

/**
 * @swagger
 * /api/news/submit:
 *   post:
 *     summary: Submit a news article
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *               - content
 *               - category
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               content:
 *                 type: string
 *               category:
 *                 type: string
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               isPremium:
 *                 type: boolean
 *               featuredImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: News article submitted successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/submit', 
  authenticate,
  authorize('REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'),
  newsMediaUpload,
  createNewsValidation,
  newsController.submitNews
);

/**
 * @swagger
 * /api/news/my-posts:
 *   get:
 *     summary: Get current user's news posts
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, approved, rejected, published]
 *     responses:
 *       200:
 *         description: User's news posts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 news:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/News'
 *                 pagination:
 *                   type: object
 *       401:
 *         description: Unauthorized
 */
router.get('/my-posts',
  authenticate,
  authorize('REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'),
  newsController.getMyNews
);

/**
 * @swagger
 * /api/news/{id}/update:
 *   put:
 *     summary: Update a news article
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               content:
 *                 type: string
 *               category:
 *                 type: string
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               isPremium:
 *                 type: boolean
 *               featuredImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: News article updated successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: News article not found
 */
router.put('/:id/update',
  authenticate,
  authorize('REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'),
  newsMediaUpload,
  updateNewsValidation,
  newsController.updateNews
);

/**
 * @swagger
 * /api/news/pending:
 *   get:
 *     summary: Get pending news articles for review
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Pending news articles
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 news:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/News'
 *                 pagination:
 *                   type: object
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.get('/pending',
  authenticate,
  authorize('EDITOR', 'MODERATOR', 'ADMIN'),
  newsController.getPendingNews
);

/**
 * @swagger
 * /api/news/{id}/approve:
 *   post:
 *     summary: Approve a news article
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: News article approved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
router.post('/:id/approve',
  authenticate,
  authorize('EDITOR', 'MODERATOR', 'ADMIN'),
  newsController.approveNews
);

/**
 * @swagger
 * /api/news/{id}/reject:
 *   post:
 *     summary: Reject a news article
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - rejectionReason
 *             properties:
 *               rejectionReason:
 *                 type: string
 *     responses:
 *       200:
 *         description: News article rejected successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
router.post('/:id/reject',
  authenticate,
  authorize('EDITOR', 'MODERATOR', 'ADMIN'),
  approveRejectValidation,
  newsController.rejectNews
);

/**
 * @swagger
 * /api/news/search:
 *   get:
 *     summary: Search news articles
 *     tags: [News]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 2
 *         description: Search query (minimum 2 characters)
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category name or ID
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *         description: Filter by district
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [Hindi, English, Punjabi, Urdu, Bengali]
 *         description: Filter by language
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, published, rejected, SUBMITTED, ENHANCED, AI_ENHANCING, FACT_CHECKED, APPROVED]
 *         description: Filter by status (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active state (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: accessType
 *         schema:
 *           type: string
 *           enum: [free, premium]
 *         description: Filter by access type (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Search completed successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     query:
 *                       type: string
 *                       example: "latest news"
 *                     news:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/News'
 *                     pagination:
 *                       type: object
 *       400:
 *         description: Invalid search query or parameters
 */
router.get('/search',
  optionalAuth,
  require('../middleware/premiumAccess').allowGuestAccess,
  require('../middleware/premiumAccess').checkContentAccess,
  require('../middleware/premiumAccess').filterPremiumContent,
  require('../middleware/premiumAccess').enforceGuestLimits(5000), // Increased from 3 to 50 for reasonable API usage
  require('../middleware/premiumAccess').setAdvertisementLevel,
  newsController.searchNews
);

router.get('/premium',
  authenticate,
  require('../middleware/premiumAccess').checkPremiumAccess,
  newsController.getPremiumNews
);

router.get('/stats',
  authenticate,
  authorize('REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'),
  newsController.getNewsStats
);

router.put('/:id/metrics',
  newsController.updateNewsMetrics
);

router.patch('/:id',
  authenticate,
  authorize('REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'),
  newsMediaUpload,
  updateNewsValidation,
  newsController.patchNews
);

router.patch('/:id/field',
  authenticate,
  authorize('EDITOR', 'MODERATOR', 'ADMIN'),
  validateFieldUpdate,
  newsController.updateNewsField
);

router.delete('/:id',
  authenticate,
  authorize('REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'),
  newsController.deleteNews
);

/**
 * @swagger
 * /api/news/{id}/enable:
 *   post:
 *     summary: Enable news article
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: News article enabled successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
router.post('/:id/enable',
  authenticate,
  authorize('MODERATOR', 'ADMIN'),
  enableDisableValidation,
  newsController.enableNews
);

/**
 * @swagger
 * /api/news/{id}/disable:
 *   post:
 *     summary: Disable news article
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: News article disabled successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
router.post('/:id/disable',
  authenticate,
  authorize('MODERATOR', 'ADMIN'),
  enableDisableValidation,
  newsController.disableNews
);

/**
 * @swagger
 * /api/news/{id}/status:
 *   get:
 *     summary: Get news article status
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: News status retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: News article not found
 */
router.get('/:id/status',
  authenticate,
  statusValidation,
  newsController.getNewsStatus
);

/**
 * @swagger
 * /api/news/{id}/featured:
 *   post:
 *     summary: Set featured status of news article
 *     tags: [News Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - featured
 *             properties:
 *               featured:
 *                 type: boolean
 *                 example: true
 *                 description: Whether to mark as featured (true) or remove from featured (false)
 *     responses:
 *       200:
 *         description: Featured status updated successfully
 *       400:
 *         description: Invalid input or article cannot be featured
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
router.post('/:id/featured',
  authenticate,
  authorize('MODERATOR', 'ADMIN'),
  featuredValidation,
  newsController.setFeaturedStatus
);

/**
 * @swagger
 * /api/news/{id}/trending:
 *   post:
 *     summary: Set trending status of news article
 *     tags: [News Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - trending
 *             properties:
 *               trending:
 *                 type: boolean
 *                 example: true
 *                 description: Whether to mark as trending (true) or remove from trending (false)
 *     responses:
 *       200:
 *         description: Trending status updated successfully
 *       400:
 *         description: Invalid input or article cannot be trending
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
router.post('/:id/trending',
  authenticate,
  authorize('MODERATOR', 'ADMIN'),
  trendingValidation,
  newsController.setTrendingStatus
);

/**
 * @swagger
 * /api/news/{id}/breaking:
 *   post:
 *     summary: Set breaking status of news article
 *     tags: [News Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Article ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - breaking
 *             properties:
 *               breaking:
 *                 type: boolean
 *                 example: true
 *                 description: Whether to mark as breaking (true) or remove from breaking (false)
 *     responses:
 *       200:
 *         description: Breaking status updated successfully
 *       400:
 *         description: Invalid input or article cannot be set as breaking
 *       404:
 *         description: Article not found
 *       403:
 *         description: Insufficient permissions
 */
router.post('/:id/breaking',
  authenticate,
  authorize('MODERATOR', 'ADMIN', 'EDITOR'),
  breakingValidation,
  newsController.setBreakingStatus
);

/**
 * @swagger
 * /api/news/{id}/sponsored:
 *   post:
 *     summary: Set sponsored status of news article
 *     tags: [News Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Article ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sponsored
 *             properties:
 *               sponsored:
 *                 type: boolean
 *                 example: true
 *                 description: Whether to mark as sponsored (true) or remove from sponsored (false)
 *     responses:
 *       200:
 *         description: Sponsored status updated successfully
 *       400:
 *         description: Invalid input or article cannot be set as sponsored
 *       404:
 *         description: Article not found
 *       403:
 *         description: Insufficient permissions
 */
router.post('/:id/sponsored',
  authenticate,
  authorize('MODERATOR', 'ADMIN'),
  sponsoredValidation,
  newsController.setSponsoredStatus
);

/**
 * @swagger
 * /api/news/{id}/priority:
 *   post:
 *     summary: Set priority of news article
 *     tags: [News Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - priority
 *             properties:
 *               priority:
 *                 type: string
 *                 enum: [low, normal, high, urgent]
 *                 example: high
 *                 description: Priority level of the news article
 *     responses:
 *       200:
 *         description: Priority updated successfully
 *       400:
 *         description: Invalid priority value
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
router.post('/:id/priority',
  authenticate,
  authorize('MODERATOR', 'ADMIN'),
  priorityValidation,
  newsController.setPriority
);

/**
 * @swagger
 * /api/news/featured:
 *   get:
 *     summary: Get featured news articles (role-based access)
 *     tags: [News]
 *     description: |
 *       Returns featured news articles based on user role:
 *       - **Guests/Users**: Only published, active featured news
 *       - **Reporters**: Published featured news + their own featured news
 *       - **Editors**: Featured news in review states + published featured news
 *       - **Moderators/Admins**: All featured news including disabled ones
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category name or ID
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *         description: Filter by district
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [Hindi, English, Punjabi, Urdu, Bengali]
 *         description: Filter by language
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, published, rejected, SUBMITTED, ENHANCED, AI_ENHANCING, FACT_CHECKED, APPROVED]
 *         description: Filter by status (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active state (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: accessType
 *         schema:
 *           type: string
 *           enum: [free, premium]
 *         description: Filter by access type (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Featured news retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Featured news retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     news:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/News'
 *                     pagination:
 *                       type: object
 *                     subscription:
 *                       type: object
 *                       properties:
 *                         type:
 *                           type: string
 *                         canAccessPremium:
 *                           type: boolean
 *                         isGuest:
 *                           type: boolean
 *       400:
 *         description: Invalid query parameters
 */
router.get('/featured',
  optionalAuth,
  require('../middleware/premiumAccess').allowGuestAccess,
  require('../middleware/premiumAccess').checkContentAccess,
  require('../middleware/premiumAccess').filterPremiumContent,
  require('../middleware/premiumAccess').enforceGuestLimits(5000),
  require('../middleware/premiumAccess').setAdvertisementLevel,
  newsController.getFeaturedNews
);

/**
 * @swagger
 * /api/news/trending:
 *   get:
 *     summary: Get trending news articles (role-based access)
 *     tags: [News]
 *     description: |
 *       Returns trending news articles based on user role:
 *       - **Guests/Users**: Only published, active trending news
 *       - **Reporters**: Published trending news + their own trending news
 *       - **Editors**: Trending news in review states + published trending news
 *       - **Moderators/Admins**: All trending news including disabled ones
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category name or ID
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *         description: Filter by district
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [Hindi, English, Punjabi, Urdu, Bengali]
 *         description: Filter by language
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, published, rejected, SUBMITTED, ENHANCED, AI_ENHANCING, FACT_CHECKED, APPROVED]
 *         description: Filter by status (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active state (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: accessType
 *         schema:
 *           type: string
 *           enum: [free, premium]
 *         description: Filter by access type (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Trending news retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Trending news retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     news:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/News'
 *                     pagination:
 *                       type: object
 *                     subscription:
 *                       type: object
 *                       properties:
 *                         type:
 *                           type: string
 *                         canAccessPremium:
 *                           type: boolean
 *                         isGuest:
 *                           type: boolean
 *       400:
 *         description: Invalid query parameters
 */
router.get('/trending',
  optionalAuth,
  require('../middleware/premiumAccess').allowGuestAccess,
  require('../middleware/premiumAccess').checkContentAccess,
  require('../middleware/premiumAccess').filterPremiumContent,
  require('../middleware/premiumAccess').enforceGuestLimits(5000),
  require('../middleware/premiumAccess').setAdvertisementLevel,
  newsController.getTrendingNews
);

/**
 * @swagger
 * /api/news/breaking:
 *   get:
 *     summary: Get breaking news articles (role-based access)
 *     tags: [News]
 *     description: >
 *       Returns breaking news articles based on user role:
 *       - **Guests/Users**: Only published, active breaking news
 *       - **Reporters**: Published breaking news + their own breaking news
 *       - **Editors**: Breaking news in review states + published breaking news
 *       - **Moderators/Admins**: All breaking news including disabled ones
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Breaking news retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     news:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/News'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       400:
 *         description: Invalid query parameters
 */
router.get('/breaking',
  optionalAuth,
  require('../middleware/premiumAccess').allowGuestAccess,
  require('../middleware/premiumAccess').checkContentAccess,
  require('../middleware/premiumAccess').filterPremiumContent,
  require('../middleware/premiumAccess').enforceGuestLimits(5000),
  require('../middleware/premiumAccess').setAdvertisementLevel,
  newsController.getBreakingNews
);

/**
 * @swagger
 * /api/news/sponsored:
 *   get:
 *     summary: Get sponsored news articles (role-based access)
 *     tags: [News]
 *     description: >
 *       Returns sponsored news articles based on user role:
 *       - **Guests/Users**: Only published, active sponsored news
 *       - **Reporters**: Published sponsored news + their own sponsored news
 *       - **Editors**: Sponsored news in review states + published sponsored news
 *       - **Moderators/Admins**: All sponsored news including disabled ones
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category name or ID
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *         description: Filter by district
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [Hindi, English, Punjabi, Urdu, Bengali]
 *         description: Filter by language
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, published, rejected, SUBMITTED, ENHANCED, AI_ENHANCING, FACT_CHECKED, APPROVED]
 *         description: Filter by status (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active state (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: accessType
 *         schema:
 *           type: string
 *           enum: [free, premium]
 *         description: Filter by access type (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Sponsored news retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     news:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/News'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       400:
 *         description: Invalid query parameters
 */
router.get('/sponsored',
  optionalAuth,
  require('../middleware/premiumAccess').allowGuestAccess,
  require('../middleware/premiumAccess').checkContentAccess,
  require('../middleware/premiumAccess').filterPremiumContent,
  require('../middleware/premiumAccess').enforceGuestLimits(5000),
  require('../middleware/premiumAccess').setAdvertisementLevel,
  newsController.getSponsoredNews
);

router.get('/:slug',
  optionalAuth,
  require('../middleware/premiumAccess').allowGuestAccess,
  require('../middleware/premiumAccess').checkContentAccess,
  require('../middleware/premiumAccess').checkDailyContentLimits,
  require('../middleware/premiumAccess').trackPremiumContentAccess,
  require('../middleware/premiumAccess').setAdvertisementLevel,
  newsController.getNewsBySlug
);

/**
 * @swagger
 * /api/news:
 *   get:
 *     summary: Get all news articles (intelligent role-based access)
 *     tags: [News]
 *     description: |
 *       Returns news articles based on user role and access level:
 *       - **Guests/Users**: Only published, active news (subscription-filtered)
 *       - **Reporters**: Their own news (any status) + published active news from others
 *       - **Editors**: News needing review (pending, submitted, enhanced, etc.) + published news
 *       - **Moderators**: All news including disabled articles (they manage enable/disable)
 *       - **Admins**: Everything with zero restrictions
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category name or ID
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *         description: Filter by district
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [Hindi, English, Punjabi, Urdu, Bengali]
 *         description: Filter by language
 *       - in: query
 *         name: featured
 *         schema:
 *           type: boolean
 *         description: Filter only featured articles
 *       - in: query
 *         name: trending
 *         schema:
 *           type: boolean
 *         description: Filter only trending articles
 *       - in: query
 *         name: breaking
 *         schema:
 *           type: boolean
 *         description: Filter only breaking news articles
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, published, rejected, SUBMITTED, ENHANCED, AI_ENHANCING, FACT_CHECKED, APPROVED]
 *         description: Filter by status (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active state - true for enabled, false for disabled (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: accessType
 *         schema:
 *           type: string
 *           enum: [free, premium]
 *         description: Filter by access type (EDITOR/MODERATOR/ADMIN only)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: News articles retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Published news retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     news:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/News'
 *                     advertisements:
 *                       type: array
 *                       description: Contextual advertisements
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         currentPage:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *                         totalNews:
 *                           type: integer
 *                         hasNext:
 *                           type: boolean
 *                         hasPrev:
 *                           type: boolean
 *                         limit:
 *                           type: integer
 *                     subscription:
 *                       type: object
 *                       properties:
 *                         type:
 *                           type: string
 *                           enum: [guest, free, premium]
 *                         canAccessPremium:
 *                           type: boolean
 *                         isGuest:
 *                           type: boolean
 *                         dailyViewsRemaining:
 *                           type: integer
 *                         showAds:
 *                           type: boolean
 *                         advertisementLevel:
 *                           type: string
 *       400:
 *         description: Invalid query parameters
 */
router.get('/',
  optionalAuth,
  require('../middleware/premiumAccess').allowGuestAccess,
  require('../middleware/premiumAccess').checkContentAccess,
  require('../middleware/premiumAccess').filterPremiumContent,
  require('../middleware/premiumAccess').enforceGuestLimits(5000), // Increased from 3 to 50 for reasonable API usage
  require('../middleware/premiumAccess').setAdvertisementLevel,
  newsController.getPublishedNews
);

module.exports = router;