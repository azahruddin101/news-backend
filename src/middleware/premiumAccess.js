const subscriptionService = require('../services/subscriptionService');

const checkPremiumAccess = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required to access premium content',
        error: 'AUTHENTICATION_REQUIRED',
        redirectUrl: '/auth/login'
      });
    }

    // Check if user has active premium subscription
    if (!req.user.isPremium) {
      const subscriptionStatus = await subscriptionService.getSubscriptionStatus(req.user.id);
      
      return res.status(403).json({
        success: false,
        message: 'Premium subscription required to access this content',
        error: 'PREMIUM_SUBSCRIPTION_REQUIRED',
        data: {
          currentPlan: subscriptionStatus.data.currentPlan.planName,
          upgradeOptions: {
            monthly: subscriptionService.subscriptionPlans.premium_monthly,
            yearly: subscriptionService.subscriptionPlans.premium_yearly
          }
        },
        upgradeUrl: '/api/subscriptions/plans'
      });
    }

    // Check if subscription is expired
    if (req.user.isSubscriptionExpired) {
      return res.status(403).json({
        success: false,
        message: 'Your premium subscription has expired. Please renew to continue accessing premium content.',
        error: 'SUBSCRIPTION_EXPIRED',
        data: {
          expiredAt: req.user.subscriptionExpiry,
          renewalOptions: {
            monthly: subscriptionService.subscriptionPlans.premium_monthly,
            yearly: subscriptionService.subscriptionPlans.premium_yearly
          }
        },
        renewUrl: '/api/subscriptions/renew'
      });
    }

    next();
  } catch (error) {
    console.error('Premium access check error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking premium access',
      error: 'ACCESS_CHECK_ERROR'
    });
  }
};

const checkContentAccess = async (req, res, next) => {
  try {
    if (!req.user) {
      // Guest user
      req.userSubscription = 'free';
      req.subscriptionType = 'guest';
      req.isGuest = true;
      req.canAccessPremium = false;
      req.dailyViewsRemaining = 5000; // Development-friendly guest limit
      return next();
    }

    // Validate content access using subscription service
    const accessValidation = await subscriptionService.validateContentAccess(req.user.id);
    
    req.userSubscription = req.user.subscription || 'free';
    req.subscriptionType = req.user.subscriptionType || 'freemium';
    req.isGuest = false;
    req.canAccessPremium = req.user.isPremium || false;
    req.dailyViewsRemaining = req.user.dailyViewsRemaining || 0;
    req.accessValidation = accessValidation;
    
    next();
  } catch (error) {
    console.error('Content access check error:', error);
    req.userSubscription = 'free';
    req.subscriptionType = 'guest';
    req.isGuest = true;
    req.canAccessPremium = false;
    req.dailyViewsRemaining = 5000;
    next();
  }
};

const filterPremiumContent = (req, res, next) => {
  try {
    const canAccessPremium = req.canAccessPremium || false;
    
    if (!canAccessPremium) {
      req.contentFilter = { accessType: 'free' };
    } else {
      req.contentFilter = {}; // Can access all content
    }
    
    // Add subscription context for content filtering
    req.subscriptionContext = {
      canAccessPremium: canAccessPremium,
      subscriptionType: req.subscriptionType || 'guest',
      isGuest: req.isGuest || false,
      dailyViewsRemaining: req.dailyViewsRemaining || 0
    };
    
    next();
  } catch (error) {
    console.error('Premium content filter error:', error);
    req.contentFilter = { accessType: 'free' };
    req.subscriptionContext = {
      canAccessPremium: false,
      subscriptionType: 'guest',
      isGuest: true,
      dailyViewsRemaining: 5000
    };
    next();
  }
};

const validateSubscriptionStatus = async (req, res, next) => {
  try {
    if (!req.user) {
      req.userSubscription = 'free';
      req.subscriptionValid = true; // Guest users have valid free access
      return next();
    }

    // Check if subscription is expired and needs auto-update
    if (req.user.isSubscriptionExpired && req.user.subscriptionStatus === 'active') {
      // Auto-downgrade expired subscription
      await subscriptionService.downgradeSubscription(
        req.user.id, 
        'Subscription expired automatically', 
        null
      );
      
      // Refresh user data
      const User = require('../models/User');
      req.user = await User.findById(req.user.id);
    }

    req.userSubscription = req.user.subscription || 'free';
    req.subscriptionValid = req.user.subscriptionStatus === 'active' || req.user.subscription === 'free';
    
    // Add subscription details to request
    req.subscriptionDetails = {
      type: req.user.subscriptionType,
      status: req.user.subscriptionStatus,
      plan: req.user.subscriptionPlan?.planName || 'Free Plan',
      expiry: req.user.subscriptionExpiry,
      daysRemaining: req.user.subscriptionDaysRemaining
    };
    
    next();
  } catch (error) {
    console.error('Subscription validation error:', error);
    req.userSubscription = 'free';
    req.subscriptionValid = true;
    next();
  }
};

const premiumContentWarning = (req, res, next) => {
  try {
    const canAccessPremium = req.canAccessPremium || false;
    const subscriptionType = req.subscriptionType || 'guest';
    const dailyViewsRemaining = req.dailyViewsRemaining || 0;
    
    if (!canAccessPremium) {
      res.setHeader('X-Premium-Content-Available', 'true');
      res.setHeader('X-Subscription-Type', subscriptionType);
      res.setHeader('X-Daily-Views-Remaining', dailyViewsRemaining);
      
      if (subscriptionType === 'guest') {
        res.setHeader('X-Upgrade-Message', 'Register for free to access more content, or upgrade to premium for unlimited access');
      } else {
        res.setHeader('X-Upgrade-Message', 'Upgrade to premium for unlimited content access and ad-free experience');
      }
    } else {
      res.setHeader('X-Premium-User', 'true');
      res.setHeader('X-Subscription-Status', 'active');
    }
    
    next();
  } catch (error) {
    console.error('Premium content warning error:', error);
    next();
  }
};

const trackPremiumContentAccess = async (req, res, next) => {
  try {
    const canAccessPremium = req.canAccessPremium || false;
    const isGuest = req.isGuest || false;
    
    // Track content access based on user type
    if (!isGuest && req.user) {
      const contentId = req.params.id || req.params.slug || 'unknown';
      const contentType = canAccessPremium ? 'premium' : 'free';
      
      // Track the content view using subscription service
      await subscriptionService.trackContentView(
        req.user.id, 
        contentId, 
        req.body.category || req.query.category || 'general'
      );
      
      console.log(`${contentType} content accessed by user: ${req.user.id} (${req.user.subscriptionType}) at ${new Date().toISOString()}`);
    } else {
      console.log(`Guest user accessed content at ${new Date().toISOString()}`);
    }
    
    next();
  } catch (error) {
    console.error('Premium content tracking error:', error);
    next();
  }
};

const allowGuestAccess = (req, res, next) => {
  try {
    req.userSubscription = req.user?.subscription || 'free';
    req.subscriptionType = req.user?.subscriptionType || 'guest';
    req.isGuest = !req.user;
    req.canAccessPremium = req.user?.isPremium || false;
    req.dailyViewsRemaining = req.user?.dailyViewsRemaining || 5000; // Development-friendly guest limit
    
    // Add guest-specific context
    if (req.isGuest) {
      req.guestLimits = {
        dailyViews: 5000, // Development-friendly guest limit
        categoriesAccess: ['general', 'sports', 'politics'], // Limited categories for guests
        premiumContent: false,
        advertisementLevel: 'high' // Guests see more ads
      };
    }
    
    next();
  } catch (error) {
    console.error('Guest access check error:', error);
    req.userSubscription = 'free';
    req.subscriptionType = 'guest';
    req.isGuest = true;
    req.canAccessPremium = false;
    req.dailyViewsRemaining = 5000;
    next();
  }
};

const requirePremiumForContent = (contentField = 'accessType') => {
  return async (req, res, next) => {
    try {
      const canAccessPremium = req.canAccessPremium || false;
      const userRole = req.user?.role;
      
      // Allow admins, editors, and moderators to create premium content
      if (['ADMIN', 'EDITOR', 'MODERATOR'].includes(userRole)) {
        return next();
      }
      
      if (req.body && req.body[contentField] === 'premium' && !canAccessPremium) {
        const subscriptionStatus = await subscriptionService.getSubscriptionStatus(req.user?.id);
        
        return res.status(403).json({
          success: false,
          message: 'Premium subscription required to create premium content',
          error: 'PREMIUM_CREATION_RESTRICTED',
          data: {
            currentPlan: subscriptionStatus.data?.currentPlan?.planName || 'Free Plan',
            upgradeOptions: {
              monthly: subscriptionService.subscriptionPlans.premium_monthly,
              yearly: subscriptionService.subscriptionPlans.premium_yearly
            }
          }
        });
      }
      
      next();
    } catch (error) {
      console.error('Premium content creation check error:', error);
      res.status(500).json({
        success: false,
        message: 'Error checking premium content creation access',
        error: 'ACCESS_CHECK_ERROR'
      });
    }
  };
};

const addSubscriptionContext = (req, res, next) => {
  try {
    const user = req.user;
    
    req.subscriptionContext = {
      userSubscription: user?.subscription || 'free',
      subscriptionType: user?.subscriptionType || 'guest',
      canAccessPremium: user?.isPremium || false,
      isGuest: !user,
      subscriptionExpiry: user?.subscriptionExpiry,
      subscriptionStatus: user?.subscriptionStatus || 'inactive',
      dailyViewsRemaining: user?.dailyViewsRemaining || (user ? 20 : 3),
      planDetails: user?.subscriptionPlan || subscriptionService.subscriptionPlans.basic,
      premiumFeatures: user?.premiumFeatures || {
        adFreeExperience: false,
        offlineReading: false,
        exclusiveContent: false,
        prioritySupport: false
      },
      daysRemaining: user?.subscriptionDaysRemaining || 0
    };
    
    next();
  } catch (error) {
    console.error('Subscription context error:', error);
    req.subscriptionContext = {
      userSubscription: 'free',
      subscriptionType: 'guest',
      canAccessPremium: false,
      isGuest: true,
      subscriptionStatus: 'inactive',
      dailyViewsRemaining: 5000,
      planDetails: subscriptionService.subscriptionPlans.basic,
      premiumFeatures: {
        adFreeExperience: false,
        offlineReading: false,
        exclusiveContent: false,
        prioritySupport: false
      },
      daysRemaining: 0
    };
    next();
  }
};

const premiumContentQuota = (dailyLimit = 5) => {
  return async (req, res, next) => {
    try {
      const canAccessPremium = req.canAccessPremium || false;
      const isGuest = req.isGuest || false;
      
      // Premium users have unlimited access
      if (canAccessPremium) {
        return next();
      }
      
      // Check access validation from subscription service
      if (req.accessValidation && !req.accessValidation.canAccess) {
        const validation = req.accessValidation;
        
        return res.status(429).json({
          success: false,
          message: validation.message,
          error: validation.reason,
          data: {
            limits: validation.limits,
            upgradeOptions: validation.upgradeOptions,
            resetTime: validation.limits?.resetTime
          },
          upgradeUrl: '/api/subscriptions/plans'
        });
      }
      
      next();
    } catch (error) {
      console.error('Premium content quota error:', error);
      next();
    }
  };
};

// New middleware functions for enhanced subscription management

/**
 * Middleware to check daily content limits for non-premium users
 */
const checkDailyContentLimits = async (req, res, next) => {
  try {
    const user = req.user;
    
    if (!user) {
      // Guest user limits are handled separately
      return next();
    }
    
    if (user.isPremium) {
      // Premium users have unlimited access
      return next();
    }
    
    // Check if user can view more content today
    if (!user.canViewContent()) {
      return res.status(429).json({
        success: false,
        message: `Daily content limit exceeded. You have viewed ${user.contentViewLimits.dailyViews}/${user.contentViewLimits.maxDailyViews} articles today.`,
        error: 'DAILY_LIMIT_EXCEEDED',
        data: {
          dailyViews: user.contentViewLimits.dailyViews,
          maxDailyViews: user.contentViewLimits.maxDailyViews,
          resetTime: subscriptionService.getNextResetTime(),
          upgradeOptions: {
            monthly: subscriptionService.subscriptionPlans.premium_monthly,
            yearly: subscriptionService.subscriptionPlans.premium_yearly
          }
        },
        upgradeUrl: '/api/subscriptions/plans'
      });
    }
    
    next();
  } catch (error) {
    console.error('Daily content limits check error:', error);
    next();
  }
};

/**
 * Middleware to enforce guest user limits
 */
const enforceGuestLimits = (maxViews = 5000) => {
  const guestViewCounts = new Map();
  
  return (req, res, next) => {
    try {
      if (req.user) {
        // Not a guest user
        return next();
      }
      
      const clientIP = req.ip || req.connection.remoteAddress;
      const today = new Date().toDateString();
      const guestKey = `guest_${clientIP}_${today}`;
      
      const currentViews = guestViewCounts.get(guestKey) || 0;
      
      if (currentViews >= maxViews) {
        return res.status(429).json({
          success: false,
          message: `Guest users can view only ${maxViews} articles per day. Please register for more access or upgrade to premium for unlimited access.`,
          error: 'GUEST_LIMIT_EXCEEDED',
          data: {
            currentViews: currentViews,
            maxViews: maxViews,
            resetTime: subscriptionService.getNextResetTime()
          },
          actions: {
            register: '/auth/register',
            upgrade: '/api/subscriptions/plans'
          }
        });
      }
      
      // Increment guest view count
      guestViewCounts.set(guestKey, currentViews + 1);
      
      // Clean up old entries after 24 hours
      setTimeout(() => {
        guestViewCounts.delete(guestKey);
      }, 24 * 60 * 60 * 1000);
      
      // Add guest context to request
      req.guestViews = {
        current: currentViews + 1,
        remaining: maxViews - (currentViews + 1),
        total: maxViews
      };
      
      next();
    } catch (error) {
      console.error('Guest limits enforcement error:', error);
      next();
    }
  };
};

/**
 * Middleware to add advertisement level based on subscription type
 */
const setAdvertisementLevel = (req, res, next) => {
  try {
    const subscriptionType = req.subscriptionType || 'guest';
    const premiumFeatures = req.user?.premiumFeatures;
    const isPremium = req.user?.isPremium || false;
    
    let adLevel = 'high'; // Default for guests
    
    // Premium users get ad-free experience
    if (premiumFeatures?.adFreeExperience || subscriptionType === 'premium' || isPremium) {
      adLevel = 'none';
    } else if (subscriptionType === 'freemium') {
      adLevel = 'medium';
    }
    
    req.advertisementLevel = adLevel;
    req.showAds = adLevel !== 'none';
    
    // Add ad context to response headers
    res.setHeader('X-Ad-Level', adLevel);
    res.setHeader('X-Show-Ads', req.showAds);
    
    next();
  } catch (error) {
    console.error('Advertisement level setting error:', error);
    req.advertisementLevel = 'high';
    req.showAds = true;
    next();
  }
};

module.exports = {
  // Core subscription access middleware
  checkPremiumAccess,
  checkContentAccess,
  filterPremiumContent,
  validateSubscriptionStatus,
  
  // Content access control
  premiumContentWarning,
  trackPremiumContentAccess,
  allowGuestAccess,
  requirePremiumForContent,
  
  // Subscription context and limits
  addSubscriptionContext,
  premiumContentQuota,
  checkDailyContentLimits,
  enforceGuestLimits,
  
  // Advertisement and premium features
  setAdvertisementLevel
};