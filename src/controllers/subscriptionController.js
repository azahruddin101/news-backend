const subscriptionService = require('../services/subscriptionService');
const User = require('../models/User');

/**
 * Get all available subscription plans
 */
const getAvailablePlans = async (req, res) => {
  try {
    const result = subscriptionService.getAvailablePlans();
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Get available plans error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve subscription plans',
      error: 'PLANS_RETRIEVAL_ERROR'
    });
  }
};

/**
 * Get specific plan details
 */
const getPlanDetails = async (req, res) => {
  try {
    const { planId } = req.params;
    
    const result = subscriptionService.getPlanDetails(planId);
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Get plan details error:', error);
    
    if (error.message === 'Plan not found') {
      return res.status(404).json({
        success: false,
        message: 'Subscription plan not found',
        error: 'PLAN_NOT_FOUND'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve plan details',
      error: 'PLAN_DETAILS_ERROR'
    });
  }
};

/**
 * Get current user's subscription status
 */
const getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await subscriptionService.getSubscriptionStatus(userId);
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Get subscription status error:', error);
    
    if (error.message.includes('User not found')) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve subscription status',
      error: 'SUBSCRIPTION_STATUS_ERROR'
    });
  }
};

/**
 * Upgrade user subscription to premium
 */
const upgradeSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const { planId, paymentDetails } = req.body;
    
    const result = await subscriptionService.upgradeSubscription(
      userId, 
      planId, 
      paymentDetails, 
      req.user.id
    );
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Upgrade subscription error:', error);
    
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes('user not found')) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    if (errorMessage.includes('invalid subscription plan')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subscription plan selected',
        error: 'INVALID_PLAN'
      });
    }
    
    if (errorMessage.includes('already has an active premium')) {
      return res.status(400).json({
        success: false,
        message: 'User already has an active premium subscription',
        error: 'ALREADY_PREMIUM'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to upgrade subscription',
      error: 'UPGRADE_ERROR',
      details: error.message
    });
  }
};

/**
 * Downgrade user subscription to free
 */
const downgradeSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const { reason } = req.body;
    
    const result = await subscriptionService.downgradeSubscription(
      userId, 
      reason, 
      req.user.id
    );
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Downgrade subscription error:', error);
    
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes('user not found')) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    if (errorMessage.includes('already on free plan')) {
      return res.status(400).json({
        success: false,
        message: 'User is already on free plan',
        error: 'ALREADY_FREE'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to downgrade subscription',
      error: 'DOWNGRADE_ERROR',
      details: error.message
    });
  }
};

/**
 * Cancel user subscription
 */
const cancelSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const { reason } = req.body;
    
    const result = await subscriptionService.cancelSubscription(
      userId, 
      reason, 
      req.user.id
    );
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Cancel subscription error:', error);
    
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes('user not found')) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    if (errorMessage.includes('already cancelled')) {
      return res.status(400).json({
        success: false,
        message: 'Subscription is already cancelled',
        error: 'ALREADY_CANCELLED'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to cancel subscription',
      error: 'CANCELLATION_ERROR',
      details: error.message
    });
  }
};

/**
 * Renew user subscription
 */
const renewSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const { planId, paymentDetails } = req.body;
    
    const result = await subscriptionService.renewSubscription(
      userId, 
      planId, 
      paymentDetails, 
      req.user.id
    );
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Renew subscription error:', error);
    
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes('user not found')) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    if (errorMessage.includes('invalid subscription plan')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subscription plan selected',
        error: 'INVALID_PLAN'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to renew subscription',
      error: 'RENEWAL_ERROR',
      details: error.message
    });
  }
};

/**
 * Get user's subscription history
 */
const getSubscriptionHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    
    const options = {
      page: parseInt(page),
      limit: parseInt(limit)
    };
    
    const result = await subscriptionService.getSubscriptionHistory(userId, options);
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Get subscription history error:', error);
    
    if (error.message.includes('User not found')) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve subscription history',
      error: 'HISTORY_ERROR'
    });
  }
};

/**
 * Validate content access for user
 */
const validateContentAccess = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { contentType = 'premium' } = req.query;
    
    const result = await subscriptionService.validateContentAccess(userId, contentType);
    
    res.status(200).json({
      success: true,
      message: 'Content access validation completed',
      data: result
    });
  } catch (error) {
    console.error('Validate content access error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to validate content access',
      error: 'ACCESS_VALIDATION_ERROR'
    });
  }
};

/**
 * Get subscription analytics (Admin only)
 */
const getSubscriptionAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const filters = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    
    const result = await subscriptionService.getSubscriptionAnalytics(filters);
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Get subscription analytics error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve subscription analytics',
      error: 'ANALYTICS_ERROR'
    });
  }
};

/**
 * Admin: Upgrade any user's subscription
 */
const adminUpgradeSubscription = async (req, res) => {
  try {
    const { userId } = req.params;
    const { planId, reason } = req.body;
    const adminId = req.user.id;
    
    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    const paymentDetails = {
      paymentId: `admin_upgrade_${Date.now()}`,
      adminUpgrade: true,
      reason: reason || 'Admin upgrade'
    };
    
    const result = await subscriptionService.upgradeSubscription(
      userId, 
      planId, 
      paymentDetails, 
      adminId
    );
    
    res.status(200).json({
      ...result,
      message: `Successfully upgraded user ${user.name}'s subscription to ${result.data.plan.planName}`
    });
  } catch (error) {
    console.error('Admin upgrade subscription error:', error);
    
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes('invalid subscription plan')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subscription plan selected',
        error: 'INVALID_PLAN'
      });
    }
    
    if (errorMessage.includes('already has an active premium')) {
      return res.status(400).json({
        success: false,
        message: 'User already has an active premium subscription',
        error: 'ALREADY_PREMIUM'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to upgrade user subscription',
      error: 'ADMIN_UPGRADE_ERROR',
      details: error.message
    });
  }
};

/**
 * Admin: Downgrade any user's subscription
 */
const adminDowngradeSubscription = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;
    const adminId = req.user.id;
    
    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    const result = await subscriptionService.downgradeSubscription(
      userId, 
      reason || 'Admin downgrade', 
      adminId
    );
    
    res.status(200).json({
      ...result,
      message: `Successfully downgraded user ${user.name}'s subscription to free plan`
    });
  } catch (error) {
    console.error('Admin downgrade subscription error:', error);
    
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes('already on free plan')) {
      return res.status(400).json({
        success: false,
        message: 'User is already on free plan',
        error: 'ALREADY_FREE'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to downgrade user subscription',
      error: 'ADMIN_DOWNGRADE_ERROR',
      details: error.message
    });
  }
};

/**
 * Admin: Get any user's subscription details
 */
const adminGetUserSubscription = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const result = await subscriptionService.getSubscriptionStatus(userId);
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Admin get user subscription error:', error);
    
    if (error.message.includes('User not found')) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve user subscription details',
      error: 'ADMIN_SUBSCRIPTION_ERROR'
    });
  }
};

module.exports = {
  // Public routes
  getAvailablePlans,
  getPlanDetails,
  validateContentAccess,
  
  // User subscription management
  getSubscriptionStatus,
  upgradeSubscription,
  downgradeSubscription,
  cancelSubscription,
  renewSubscription,
  getSubscriptionHistory,
  
  // Admin routes
  getSubscriptionAnalytics,
  adminUpgradeSubscription,
  adminDowngradeSubscription,
  adminGetUserSubscription
};