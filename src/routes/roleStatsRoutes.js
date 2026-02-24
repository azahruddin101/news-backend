const express = require('express');
const router = express.Router();

const roleStatsController = require('../controllers/roleStatsController');
const { authenticate, authorize } = require('../middleware/auth');
const { generalLimiter } = require('../middleware/rateLimiter');

// Apply authentication middleware to all routes
router.use(authenticate);

// Apply general rate limiting
router.use(generalLimiter);

/**
 * @swagger
 * tags:
 *   name: Role Statistics
 *   description: Role-specific dashboard statistics APIs for different user roles
 */

/**
 * Reporter Statistics Routes
 * Accessible only to users with REPORTER role
 */
router.get('/reporter', 
  authorize('REPORTER','ADMIN'),
  roleStatsController.getReporterStats
);

/**
 * Editor Statistics Routes
 * Accessible only to users with EDITOR role
 */
router.get('/editor',
  authorize('EDITOR','ADMIN'),
  roleStatsController.getEditorStats
);

/**
 * Moderator Statistics Routes
 * Accessible only to users with MODERATOR role
 */
router.get('/moderator',
  authorize('MODERATOR','ADMIN'),
  roleStatsController.getModeratorStats
);

/**
 * Enhanced Admin Statistics Routes
 * Accessible only to users with ADMIN role
 * This provides enhanced statistics beyond the basic admin dashboard
 */
router.get('/admin',
  authorize('ADMIN'),
  roleStatsController.getEnhancedAdminStats
);

/**
 * AI Usage Overview Routes
 * Accessible to ADMIN and EDITOR roles
 * Provides comprehensive AI usage statistics
 */
router.get('/ai-overview',
  authorize('ADMIN', 'EDITOR'),
  roleStatsController.getAIUsageOverview
);

module.exports = router;