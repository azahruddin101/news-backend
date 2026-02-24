const express = require('express');
const router = express.Router();

// Controllers and middleware
const subscriptionController = require('../controllers/subscriptionController');
const { authenticate, authorize } = require('../middleware/auth');
const { generalLimiter } = require('../middleware/rateLimiter');

// Subscription validation schemas
const {
  validate,
  upgradeSubscriptionSchema,
  downgradeSubscriptionSchema,
  cancelSubscriptionSchema,
  renewSubscriptionSchema,
  subscriptionHistoryQuerySchema,
  validateContentAccessSchema,
  subscriptionAnalyticsQuerySchema,
  adminUpgradeSubscriptionSchema,
  adminDowngradeSubscriptionSchema,
  userIdParamSchema,
  planIdParamSchema
} = require('../validators/subscriptionValidation');

// Premium access middleware
const {
  allowGuestAccess,
  addSubscriptionContext
} = require('../middleware/premiumAccess');

// ===========================================
// PUBLIC ROUTES (No authentication required)
// ===========================================

/**
 * @route   GET /api/subscriptions/plans
 * @desc    Get all available subscription plans
 * @access  Public
 */
router.get('/plans', 
  generalLimiter,
  allowGuestAccess,
  subscriptionController.getAvailablePlans
);

/**
 * @route   GET /api/subscriptions/plans/:planId
 * @desc    Get specific plan details
 * @access  Public
 */
router.get('/plans/:planId',
  generalLimiter,
  validate(planIdParamSchema, 'params'),
  allowGuestAccess,
  subscriptionController.getPlanDetails
);

/**
 * @route   GET /api/subscriptions/validate-access
 * @desc    Validate content access (can be used by guests)
 * @access  Public
 */
router.get('/validate-access',
  generalLimiter,
  validate(validateContentAccessSchema, 'query'),
  allowGuestAccess,
  subscriptionController.validateContentAccess
);

// ===========================================
// USER ROUTES (Authentication required)
// ===========================================

/**
 * @route   GET /api/subscriptions/status
 * @desc    Get current user's subscription status
 * @access  Private
 */
router.get('/status',
  authenticate,
  addSubscriptionContext,
  subscriptionController.getSubscriptionStatus
);

/**
 * @route   POST /api/subscriptions/upgrade
 * @desc    Upgrade user subscription to premium
 * @access  Private
 */
router.post('/upgrade',
  authenticate,
  validate(upgradeSubscriptionSchema),
  subscriptionController.upgradeSubscription
);

/**
 * @route   POST /api/subscriptions/downgrade
 * @desc    Downgrade user subscription to free
 * @access  Private
 */
router.post('/downgrade',
  authenticate,
  validate(downgradeSubscriptionSchema),
  subscriptionController.downgradeSubscription
);

/**
 * @route   POST /api/subscriptions/cancel
 * @desc    Cancel user subscription
 * @access  Private
 */
router.post('/cancel',
  authenticate,
  validate(cancelSubscriptionSchema),
  subscriptionController.cancelSubscription
);

/**
 * @route   POST /api/subscriptions/renew
 * @desc    Renew user subscription
 * @access  Private
 */
router.post('/renew',
  authenticate,
  validate(renewSubscriptionSchema),
  subscriptionController.renewSubscription
);

/**
 * @route   GET /api/subscriptions/history
 * @desc    Get user's subscription history
 * @access  Private
 */
router.get('/history',
  authenticate,
  validate(subscriptionHistoryQuerySchema, 'query'),
  subscriptionController.getSubscriptionHistory
);

// ===========================================
// ADMIN ROUTES (Admin authentication required)
// ===========================================

/**
 * @route   GET /api/subscriptions/analytics
 * @desc    Get subscription analytics
 * @access  Private (Admin, Moderator)
 */
router.get('/analytics',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  validate(subscriptionAnalyticsQuerySchema, 'query'),
  subscriptionController.getSubscriptionAnalytics
);

/**
 * @route   GET /api/subscriptions/admin/users/:userId
 * @desc    Get any user's subscription details (Admin)
 * @access  Private (Admin, Moderator)
 */
router.get('/admin/users/:userId',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  validate(userIdParamSchema, 'params'),
  subscriptionController.adminGetUserSubscription
);

/**
 * @route   POST /api/subscriptions/admin/users/:userId/upgrade
 * @desc    Upgrade any user's subscription (Admin)
 * @access  Private (Admin)
 */
router.post('/admin/users/:userId/upgrade',
  authenticate,
  authorize('ADMIN'),
  validate(userIdParamSchema, 'params'),
  validate(adminUpgradeSubscriptionSchema),
  subscriptionController.adminUpgradeSubscription
);

/**
 * @route   POST /api/subscriptions/admin/users/:userId/downgrade
 * @desc    Downgrade any user's subscription (Admin)
 * @access  Private (Admin)
 */
router.post('/admin/users/:userId/downgrade',
  authenticate,
  authorize('ADMIN'),
  validate(userIdParamSchema, 'params'),
  validate(adminDowngradeSubscriptionSchema),
  subscriptionController.adminDowngradeSubscription
);

// ===========================================
// ERROR HANDLING MIDDLEWARE
// ===========================================

router.use((error, req, res, next) => {
  console.error('Subscription routes error:', error);
  
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error in subscription request',
      error: 'VALIDATION_ERROR',
      details: error.message
    });
  }
  
  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid data format in subscription request',
      error: 'INVALID_DATA_FORMAT'
    });
  }
  
  res.status(500).json({
    success: false,
    message: 'Internal server error in subscription service',
    error: 'INTERNAL_SERVER_ERROR'
  });
});

module.exports = router;