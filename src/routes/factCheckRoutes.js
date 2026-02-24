const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

// Controllers
const factCheckController = require('../controllers/factCheckController');

// Middleware
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');

// Validation
const {
  verifyFactValidation,
  factCheckIdValidation,
  searchFactChecksValidation,
  publicFactChecksValidation,
  myFactChecksValidation,
  factCheckStatsValidation,
  moderateFactCheckValidation,
  cleanupValidation,
  validateTextContent,
  validateLanguageSupport,
  validatePagination,
  rateLimitConfig
} = require('../validators/factCheckValidation');

// Rate limiters
const verifyRateLimit = rateLimit(rateLimitConfig.verify);
const searchRateLimit = rateLimit(rateLimitConfig.search);
const shareRateLimit = rateLimit(rateLimitConfig.share);

/**
 * @swagger
 * tags:
 *   - name: Fact Check
 *     description: Fact verification and management endpoints
 */

/**
 * @swagger
 * /api/fact-check/verify:
 *   post:
 *     summary: Submit text for fact verification
 *     tags: [Fact Check]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 minLength: 10
 *                 maxLength: 5000
 *                 description: Text to fact-check
 *                 example: "Air India flight crash 260 people died"
 *               language:
 *                 type: string
 *                 enum: [en, hi]
 *                 default: en
 *                 description: Language of the text
 *                 example: "en"
 *               newsId:
 *                 type: string
 *                 description: Optional news article ID for tracking fact-checks
 *                 example: "507f1f77bcf86cd799439011"
 *     responses:
 *       201:
 *         description: Fact verification completed successfully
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
 *                   example: "Fact verification completed successfully"
 *                 data:
 *                   $ref: '#/components/schemas/FactCheck'
 *       400:
 *         description: Invalid input or validation error
 *       429:
 *         description: Rate limit exceeded
 *       503:
 *         description: Fact verification service unavailable
 */
router.post('/verify',
  verifyRateLimit,
  optionalAuth,
  verifyFactValidation,
  validateTextContent,
  validateLanguageSupport,
  factCheckController.verifyFact
);

/**
 * @swagger
 * /api/fact-check/my-checks:
 *   get:
 *     summary: Get user's fact-check history
 *     tags: [Fact Check]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of results per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, processing, verified, failed]
 *         description: Filter by status
 *     responses:
 *       200:
 *         description: User fact-checks retrieved successfully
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
 *                   example: "User fact-checks retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     factChecks:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/FactCheck'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: Authentication required
 */
router.get('/my-checks',
  authenticate,
  myFactChecksValidation,
  factCheckController.getMyFactChecks
);

/**
 * @swagger
 * /api/fact-check/search:
 *   get:
 *     summary: Search fact-checks by text
 *     tags: [Fact Check]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 3
 *           maxLength: 200
 *         description: Search query
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of results per page
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [en, hi]
 *         description: Filter by language
 *     responses:
 *       200:
 *         description: Search completed successfully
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
 *                   example: "Fact-check search completed successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     query:
 *                       type: string
 *                       example: "Air India crash"
 *                     factChecks:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/FactCheck'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       400:
 *         description: Invalid search query
 *       429:
 *         description: Search rate limit exceeded
 */
router.get('/search',
  searchRateLimit,
  searchFactChecksValidation,
  factCheckController.searchFactChecks
);

/**
 * @swagger
 * /api/fact-check/languages:
 *   get:
 *     summary: Get supported languages
 *     tags: [Fact Check]
 *     responses:
 *       200:
 *         description: Supported languages retrieved successfully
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
 *                   example: "Supported languages retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     languages:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           code:
 *                             type: string
 *                             example: "en"
 *                           name:
 *                             type: string
 *                             example: "English"
 *                           nativeName:
 *                             type: string
 *                             example: "English"
 *                     default:
 *                       type: string
 *                       example: "en"
 */
router.get('/languages',
  factCheckController.getSupportedLanguages
);

/**
 * @swagger
 * /api/fact-check/stats:
 *   get:
 *     summary: Get fact-check statistics
 *     tags: [Fact Check]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [en, hi]
 *         description: Filter by language
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for statistics
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for statistics
 *     responses:
 *       200:
 *         description: Statistics retrieved successfully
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
 *                   example: "Fact-check statistics retrieved successfully"
 *                 data:
 *                   $ref: '#/components/schemas/FactCheckStats'
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 */
router.get('/stats',
  authenticate,
  authorize('ADMIN', 'MODERATOR', 'EDITOR'),
  factCheckStatsValidation,
  factCheckController.getFactCheckStats
);

/**
 * @swagger
 * /api/fact-check/cleanup:
 *   delete:
 *     summary: Clean up old failed fact-checks (Admin only)
 *     tags: [Fact Check]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: daysOld
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 365
 *           default: 7
 *         description: Age of failed fact-checks to delete (in days)
 *     responses:
 *       200:
 *         description: Cleanup completed successfully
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
 *                   example: "Cleanup completed successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     deletedCount:
 *                       type: integer
 *                       example: 15
 *                     daysOld:
 *                       type: integer
 *                       example: 7
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin privileges required
 */
router.delete('/cleanup',
  authenticate,
  authorize('ADMIN'),
  cleanupValidation,
  factCheckController.cleanupFailedFactChecks
);

/**
 * @swagger
 * /api/fact-check:
 *   get:
 *     summary: Get public fact-checks with filtering
 *     tags: [Fact Check]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of results per page
 *       - in: query
 *         name: verificationResult
 *         schema:
 *           type: string
 *           enum: [TRUE, FALSE, NEEDS_REVIEW, PARTIALLY_TRUE, UNVERIFIABLE, MISLEADING]
 *         description: Filter by verification result
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [en, hi]
 *         description: Filter by language
 *     responses:
 *       200:
 *         description: Public fact-checks retrieved successfully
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
 *                   example: "Public fact-checks retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     factChecks:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/FactCheck'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 */
router.get('/',
  publicFactChecksValidation,
  factCheckController.getPublicFactChecks
);

/**
 * @swagger
 * /api/fact-check/{id}:
 *   get:
 *     summary: Get specific fact-check result
 *     tags: [Fact Check]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Fact-check ID
 *     responses:
 *       200:
 *         description: Fact-check retrieved successfully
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
 *                   example: "Fact-check retrieved successfully"
 *                 data:
 *                   $ref: '#/components/schemas/FactCheck'
 *       404:
 *         description: Fact-check not found
 */
router.get('/:id',
  optionalAuth,
  factCheckIdValidation,
  factCheckController.getFactCheck
);

/**
 * @swagger
 * /api/fact-check/{id}/moderate:
 *   post:
 *     summary: Moderate fact-check (Admin/Moderator only)
 *     tags: [Fact Check]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Fact-check ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [unmoderated, approved, flagged, hidden]
 *                 description: Moderation status
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *                 description: Moderation notes
 *               isPublic:
 *                 type: boolean
 *                 description: Whether fact-check should be public
 *     responses:
 *       200:
 *         description: Fact-check moderated successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Fact-check not found
 */
router.post('/:id/moderate',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  moderateFactCheckValidation,
  factCheckController.moderateFactCheck
);

/**
 * @swagger
 * /api/fact-check/{id}/share:
 *   post:
 *     summary: Share fact-check (increment share count)
 *     tags: [Fact Check]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Fact-check ID
 *     responses:
 *       200:
 *         description: Fact-check shared successfully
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
 *                   example: "Fact-check shared successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     shareCount:
 *                       type: integer
 *       404:
 *         description: Fact-check not found
 *       429:
 *         description: Share rate limit exceeded
 */
router.post('/:id/share',
  shareRateLimit,
  factCheckIdValidation,
  factCheckController.shareFactCheck
);

/**
 * @swagger
 * /api/fact-check/{id}/analytics:
 *   get:
 *     summary: Get fact-check analytics (Admin/Editor only)
 *     tags: [Fact Check]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Fact-check ID
 *     responses:
 *       200:
 *         description: Analytics retrieved successfully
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
 *                   example: "Fact-check analytics retrieved successfully"
 *                 data:
 *                   $ref: '#/components/schemas/FactCheckAnalytics'
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Fact-check not found
 */
router.get('/:id/analytics',
  authenticate,
  authorize('ADMIN', 'MODERATOR', 'EDITOR'),
  factCheckIdValidation,
  factCheckController.getFactCheckAnalytics
);

/**
 * @swagger
 * /api/fact-check/news/{newsId}:
 *   get:
 *     summary: Get fact-checks for a specific news article
 *     tags: [Fact Check]
 *     parameters:
 *       - in: path
 *         name: newsId
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of results per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, processing, verified, failed]
 *         description: Filter by status
 *     responses:
 *       200:
 *         description: Fact-checks for news article retrieved successfully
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
 *                   example: "Fact-checks for news article retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     newsId:
 *                       type: string
 *                       example: "507f1f77bcf86cd799439011"
 *                     factChecks:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/FactCheck'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *       400:
 *         description: Invalid news ID
 */
router.get('/news/:newsId',
  factCheckIdValidation,
  myFactChecksValidation,
  factCheckController.getFactChecksByNewsId
);

/**
 * @swagger
 * /api/fact-check/news/{newsId}/status:
 *   get:
 *     summary: Check if a news article has been fact-checked
 *     tags: [Fact Check]
 *     parameters:
 *       - in: path
 *         name: newsId
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     responses:
 *       200:
 *         description: News article fact-check status retrieved successfully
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
 *                   example: "News article fact-check status retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     newsId:
 *                       type: string
 *                       example: "507f1f77bcf86cd799439011"
 *                     hasBeenFactChecked:
 *                       type: boolean
 *                       example: true
 *                     factCheckId:
 *                       type: string
 *                       example: "507f1f77bcf86cd799439012"
 *                     verificationResult:
 *                       type: string
 *                       example: "TRUE"
 *                     credibilityScore:
 *                       type: number
 *                       example: 85
 *                     submittedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Invalid news ID
 */
router.get('/news/:newsId/status',
  factCheckIdValidation,
  factCheckController.checkNewsFactCheckStatus
);


module.exports = router;