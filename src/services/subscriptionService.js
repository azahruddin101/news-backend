const User = require('../models/User');
const mongoose = require('mongoose');

class SubscriptionService {
  constructor() {
    // Define available subscription plans
    this.subscriptionPlans = {
      basic: {
        planId: 'basic',
        planName: 'Free Plan',
        price: 0,
        duration: 0, // unlimited
        features: [
          'Access to free articles',
          'Limited daily views (20 articles)',
          'Basic news categories',
          'Community features'
        ],
        limits: {
          dailyViews: 20,
          premiumContent: false,
          adFree: false,
          offlineReading: false
        }
      },
      premium_monthly: {
        planId: 'premium_monthly',
        planName: 'Premium Monthly',
        price: 199,
        duration: 1, // 1 month
        features: [
          'Unlimited article access',
          'Ad-free experience',
          'Premium exclusive content',
          'Offline reading',
          'Priority customer support',
          'Early access to breaking news'
        ],
        limits: {
          dailyViews: -1, // unlimited
          premiumContent: true,
          adFree: true,
          offlineReading: true
        }
      },
      premium_yearly: {
        planId: 'premium_yearly',
        planName: 'Premium Yearly',
        price: 1999,
        duration: 12, // 12 months
        features: [
          'Unlimited article access',
          'Ad-free experience',
          'Premium exclusive content',
          'Offline reading',
          'Priority customer support',
          'Early access to breaking news',
          'Annual subscriber exclusive content',
          '2 months free (save ₹398)'
        ],
        limits: {
          dailyViews: -1, // unlimited
          premiumContent: true,
          adFree: true,
          offlineReading: true
        },
        discount: {
          percentage: 16.67,
          savings: 398
        }
      },
      enterprise: {
        planId: 'enterprise',
        planName: 'Enterprise Plan',
        price: 4999,
        duration: 12, // 12 months
        features: [
          'All premium features',
          'Multi-user access (up to 10 users)',
          'API access for integration',
          'Custom news digest',
          'Dedicated account manager',
          'Advanced analytics',
          'White-label options'
        ],
        limits: {
          dailyViews: -1, // unlimited
          premiumContent: true,
          adFree: true,
          offlineReading: true,
          apiAccess: true,
          multiUser: 10
        }
      }
    };
  }

  /**
   * Get all available subscription plans
   * @returns {Object} Available subscription plans
   */
  getAvailablePlans() {
    return {
      success: true,
      message: 'Available subscription plans retrieved successfully',
      data: {
        plans: this.subscriptionPlans,
        currency: 'INR',
        tax: {
          gst: 18,
          note: 'All prices are inclusive of 18% GST'
        }
      }
    };
  }

  /**
   * Get plan details by plan ID
   * @param {string} planId - Plan identifier
   * @returns {Object} Plan details
   */
  getPlanDetails(planId) {
    const plan = this.subscriptionPlans[planId];
    if (!plan) {
      throw new Error('Plan not found');
    }
    
    return {
      success: true,
      message: 'Plan details retrieved successfully',
      data: { plan }
    };
  }

  /**
   * Upgrade user subscription to premium
   * @param {string} userId - User ID
   * @param {string} planId - Plan to upgrade to
   * @param {Object} paymentDetails - Payment information
   * @param {string} processedBy - Admin/User who processed the upgrade
   * @returns {Promise<Object>} Upgrade result
   */
  async upgradeSubscription(userId, planId, paymentDetails = {}, processedBy = null) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const plan = this.subscriptionPlans[planId];
      if (!plan) {
        throw new Error('Invalid subscription plan');
      }

      // Check if user is already on a premium plan
      if (user.subscription === 'premium' && user.subscriptionStatus === 'active') {
        throw new Error('User already has an active premium subscription');
      }

      // Upgrade user to premium
      await user.upgradeToPremium({
        planId: plan.planId,
        planName: plan.planName,
        price: plan.price,
        duration: plan.duration,
        features: plan.features,
        paymentId: paymentDetails.paymentId || null
      }, processedBy || userId);

      // Get updated user data
      const updatedUser = await User.findById(userId).select('-password');

      return {
        success: true,
        message: `Successfully upgraded to ${plan.planName}`,
        data: {
          user: updatedUser,
          plan: plan,
          subscriptionDetails: {
            startDate: updatedUser.subscriptionStartDate,
            endDate: updatedUser.subscriptionEndDate,
            daysRemaining: updatedUser.subscriptionDaysRemaining
          }
        }
      };
    } catch (error) {
      throw new Error(`Subscription upgrade failed: ${error.message}`);
    }
  }

  /**
   * Downgrade user subscription to free
   * @param {string} userId - User ID
   * @param {string} reason - Reason for downgrade
   * @param {string} processedBy - Admin/User who processed the downgrade
   * @returns {Promise<Object>} Downgrade result
   */
  async downgradeSubscription(userId, reason = 'User requested downgrade', processedBy = null) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      if (user.subscription === 'free') {
        throw new Error('User is already on free plan');
      }

      // Downgrade user to free
      await user.downgradeToFree(reason, processedBy || userId);

      // Get updated user data
      const updatedUser = await User.findById(userId).select('-password');

      return {
        success: true,
        message: 'Successfully downgraded to free plan',
        data: {
          user: updatedUser,
          plan: this.subscriptionPlans.basic
        }
      };
    } catch (error) {
      throw new Error(`Subscription downgrade failed: ${error.message}`);
    }
  }

  /**
   * Cancel user subscription
   * @param {string} userId - User ID
   * @param {string} reason - Reason for cancellation
   * @param {string} processedBy - Admin/User who processed the cancellation
   * @returns {Promise<Object>} Cancellation result
   */
  async cancelSubscription(userId, reason = 'User cancelled subscription', processedBy = null) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      if (user.subscriptionStatus === 'cancelled') {
        throw new Error('Subscription is already cancelled');
      }

      // Cancel subscription
      await user.cancelSubscription(reason, processedBy || userId);

      // Get updated user data
      const updatedUser = await User.findById(userId).select('-password');

      return {
        success: true,
        message: 'Subscription cancelled successfully',
        data: {
          user: updatedUser,
          cancellationDetails: {
            cancelledAt: new Date(),
            reason: reason,
            refundEligible: this.calculateRefundEligibility(updatedUser)
          }
        }
      };
    } catch (error) {
      throw new Error(`Subscription cancellation failed: ${error.message}`);
    }
  }

  /**
   * Renew user subscription
   * @param {string} userId - User ID
   * @param {string} planId - Plan to renew with
   * @param {Object} paymentDetails - Payment information
   * @param {string} processedBy - Admin/User who processed the renewal
   * @returns {Promise<Object>} Renewal result
   */
  async renewSubscription(userId, planId, paymentDetails = {}, processedBy = null) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const plan = this.subscriptionPlans[planId];
      if (!plan) {
        throw new Error('Invalid subscription plan');
      }

      // Renew subscription
      await user.renewSubscription({
        planId: plan.planId,
        planName: plan.planName,
        price: plan.price,
        duration: plan.duration,
        paymentId: paymentDetails.paymentId || null
      }, processedBy || userId);

      // Get updated user data
      const updatedUser = await User.findById(userId).select('-password');

      return {
        success: true,
        message: `Subscription renewed successfully with ${plan.planName}`,
        data: {
          user: updatedUser,
          plan: plan,
          renewalDetails: {
            renewedAt: new Date(),
            newEndDate: updatedUser.subscriptionEndDate,
            daysAdded: plan.duration * 30
          }
        }
      };
    } catch (error) {
      throw new Error(`Subscription renewal failed: ${error.message}`);
    }
  }

  /**
   * Get user subscription status and details
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Subscription status
   */
  async getSubscriptionStatus(userId) {
    try {
      const user = await User.findById(userId).select('-password');
      if (!user) {
        throw new Error('User not found');
      }

      const currentPlan = this.getCurrentPlan(user);

      return {
        success: true,
        message: 'Subscription status retrieved successfully',
        data: {
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            subscriptionType: user.subscriptionType,
            subscription: user.subscription,
            subscriptionStatus: user.subscriptionStatus
          },
          currentPlan: currentPlan,
          subscriptionDetails: {
            startDate: user.subscriptionStartDate,
            endDate: user.subscriptionEndDate,
            daysRemaining: user.subscriptionDaysRemaining,
            isActive: user.subscriptionStatus === 'active',
            isPremium: user.isPremium,
            isExpired: user.isSubscriptionExpired
          },
          usage: {
            dailyViews: user.contentViewLimits?.dailyViews || 0,
            dailyViewsRemaining: user.dailyViewsRemaining,
            maxDailyViews: user.contentViewLimits?.maxDailyViews || 0
          },
          features: user.premiumFeatures
        }
      };
    } catch (error) {
      throw new Error(`Failed to get subscription status: ${error.message}`);
    }
  }

  /**
   * Get user subscription history
   * @param {string} userId - User ID
   * @param {Object} options - Pagination options
   * @returns {Promise<Object>} Subscription history
   */
  async getSubscriptionHistory(userId, options = {}) {
    try {
      const { page = 1, limit = 10 } = options;
      
      const user = await User.findById(userId).select('subscriptionHistory name email');
      if (!user) {
        throw new Error('User not found');
      }

      // Sort history by timestamp (most recent first)
      const sortedHistory = user.subscriptionHistory
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice((page - 1) * limit, page * limit);

      const totalHistory = user.subscriptionHistory.length;
      const totalPages = Math.ceil(totalHistory / limit);

      return {
        success: true,
        message: 'Subscription history retrieved successfully',
        data: {
          history: sortedHistory,
          pagination: {
            currentPage: page,
            totalPages: totalPages,
            totalRecords: totalHistory,
            hasNext: page < totalPages,
            hasPrev: page > 1,
            limit: limit
          }
        }
      };
    } catch (error) {
      throw new Error(`Failed to get subscription history: ${error.message}`);
    }
  }

  /**
   * Validate if user can access premium content
   * @param {string} userId - User ID
   * @param {string} contentType - Type of content (optional)
   * @returns {Promise<Object>} Access validation result
   */
  async validateContentAccess(userId, contentType = 'premium') {
    try {
      const user = await User.findById(userId);
      if (!user) {
        // Guest user access
        return {
          canAccess: false,
          reason: 'GUEST_USER',
          message: 'Please register to access content',
          limits: {
            dailyViews: 0,
            maxDailyViews: 3
          }
        };
      }

      // Check if user can view content based on daily limits
      if (!user.canViewContent()) {
        return {
          canAccess: false,
          reason: 'DAILY_LIMIT_EXCEEDED',
          message: `Daily content limit exceeded (${user.contentViewLimits.maxDailyViews} articles)`,
          limits: {
            dailyViews: user.contentViewLimits.dailyViews,
            maxDailyViews: user.contentViewLimits.maxDailyViews,
            resetTime: this.getNextResetTime()
          }
        };
      }

      // Check premium content access
      if (contentType === 'premium' && !user.canAccessPremiumContent) {
        return {
          canAccess: false,
          reason: 'PREMIUM_REQUIRED',
          message: 'Premium subscription required to access this content',
          upgradeOptions: {
            availablePlans: ['premium_monthly', 'premium_yearly'],
            benefits: ['Unlimited access', 'Ad-free experience', 'Exclusive content']
          }
        };
      }

      return {
        canAccess: true,
        user: {
          id: user._id,
          subscriptionType: user.subscriptionType,
          subscription: user.subscription,
          remainingViews: user.dailyViewsRemaining
        }
      };
    } catch (error) {
      throw new Error(`Content access validation failed: ${error.message}`);
    }
  }

  /**
   * Track content view for user
   * @param {string} userId - User ID
   * @param {string} contentId - Content ID
   * @param {string} category - Content category
   * @returns {Promise<Object>} Tracking result
   */
  async trackContentView(userId, contentId, category) {
    try {
      if (!userId) {
        // Guest user - no tracking needed
        return {
          success: true,
          message: 'Guest view tracked',
          data: { isGuest: true }
        };
      }

      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Increment daily views
      await user.incrementDailyViews();
      
      // Add to view history
      await user.addToViewHistory(contentId, category);

      return {
        success: true,
        message: 'Content view tracked successfully',
        data: {
          remainingViews: user.dailyViewsRemaining,
          totalViewsToday: user.contentViewLimits.dailyViews + 1
        }
      };
    } catch (error) {
      throw new Error(`Failed to track content view: ${error.message}`);
    }
  }

  /**
   * Get subscription analytics for admin
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} Subscription analytics
   */
  async getSubscriptionAnalytics(filters = {}) {
    try {
      const { startDate, endDate } = filters;
      
      // Base aggregation pipeline
      const pipeline = [];
      
      // Match users based on date range if provided
      if (startDate || endDate) {
        const matchQuery = {};
        if (startDate) matchQuery.createdAt = { $gte: new Date(startDate) };
        if (endDate) matchQuery.createdAt = { ...matchQuery.createdAt, $lte: new Date(endDate) };
        pipeline.push({ $match: matchQuery });
      }

      // Get subscription type distribution
      const subscriptionDistribution = await User.aggregate([
        ...pipeline,
        {
          $group: {
            _id: '$subscriptionType',
            count: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $cond: [
                  { $eq: ['$subscription', 'premium'] },
                  '$subscriptionPlan.price',
                  0
                ]
              }
            }
          }
        }
      ]);

      // Get subscription status breakdown
      const statusBreakdown = await User.aggregate([
        ...pipeline,
        {
          $group: {
            _id: {
              subscriptionType: '$subscriptionType',
              subscriptionStatus: '$subscriptionStatus'
            },
            count: { $sum: 1 }
          }
        }
      ]);

      // Get conversion metrics
      const conversionMetrics = await User.aggregate([
        ...pipeline,
        {
          $match: {
            'subscriptionHistory.action': 'upgrade'
          }
        },
        {
          $group: {
            _id: null,
            totalUpgrades: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $reduce: {
                  input: '$subscriptionHistory',
                  initialValue: 0,
                  in: {
                    $cond: [
                      { $eq: ['$$this.action', 'upgrade'] },
                      { $add: ['$$value', '$$this.amount'] },
                      '$$value'
                    ]
                  }
                }
              }
            }
          }
        }
      ]);

      // Get total user count for conversion rate calculation
      const totalUsers = await User.countDocuments(pipeline.length > 0 ? pipeline[0].$match : {});

      return {
        success: true,
        message: 'Subscription analytics retrieved successfully',
        data: {
          overview: {
            totalUsers: totalUsers,
            totalPremiumUsers: subscriptionDistribution.find(s => s._id === 'premium')?.count || 0,
            totalRevenue: conversionMetrics[0]?.totalRevenue || 0,
            conversionRate: totalUsers > 0 ? ((conversionMetrics[0]?.totalUpgrades || 0) / totalUsers * 100).toFixed(2) : 0
          },
          subscriptionDistribution: subscriptionDistribution,
          statusBreakdown: statusBreakdown,
          conversionMetrics: conversionMetrics[0] || { totalUpgrades: 0, totalRevenue: 0 }
        }
      };
    } catch (error) {
      throw new Error(`Failed to get subscription analytics: ${error.message}`);
    }
  }

  // Helper methods

  /**
   * Get current plan for user
   * @param {Object} user - User object
   * @returns {Object} Current plan details
   */
  getCurrentPlan(user) {
    if (user.subscription === 'premium') {
      // Find matching premium plan
      const planId = user.subscriptionPlan?.planId;
      return this.subscriptionPlans[planId] || this.subscriptionPlans.premium_monthly;
    }
    return this.subscriptionPlans.basic;
  }

  /**
   * Calculate refund eligibility
   * @param {Object} user - User object
   * @returns {Object} Refund eligibility details
   */
  calculateRefundEligibility(user) {
    if (!user.subscriptionEndDate || user.subscription !== 'premium') {
      return { eligible: false, reason: 'No active premium subscription' };
    }

    const now = new Date();
    const daysUsed = Math.ceil((now - new Date(user.subscriptionStartDate)) / (1000 * 60 * 60 * 24));
    const totalDays = Math.ceil((new Date(user.subscriptionEndDate) - new Date(user.subscriptionStartDate)) / (1000 * 60 * 60 * 24));
    const remainingDays = Math.max(0, totalDays - daysUsed);

    if (remainingDays <= 0) {
      return { eligible: false, reason: 'Subscription period completed' };
    }

    // Calculate pro-rated refund (minus processing fee)
    const totalAmount = user.subscriptionPlan?.price || 0;
    const refundAmount = Math.max(0, (remainingDays / totalDays) * totalAmount - 50); // 50 INR processing fee

    return {
      eligible: refundAmount > 0,
      amount: refundAmount,
      remainingDays: remainingDays,
      processingFee: 50,
      processingTime: '5-7 business days'
    };
  }

  /**
   * Get next daily limit reset time
   * @returns {Date} Next reset time
   */
  getNextResetTime() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  }

  /**
   * Check if plan upgrade is valid
   * @param {string} fromPlan - Current plan
   * @param {string} toPlan - Target plan
   * @returns {boolean} Whether upgrade is valid
   */
  isValidUpgrade(fromPlan, toPlan) {
    const planHierarchy = {
      'basic': 0,
      'premium_monthly': 1,
      'premium_yearly': 2,
      'enterprise': 3
    };

    return planHierarchy[toPlan] > planHierarchy[fromPlan];
  }
}

module.exports = new SubscriptionService();