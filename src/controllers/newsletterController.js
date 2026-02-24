const Newsletter = require('../models/Newsletter');
const { logger } = require('../utils/logger');

const subscribe = async (req, res) => {
  try {
    const { email, source, preferences } = req.body;
    
    const existingSubscription = await Newsletter.findOne({ email });
    
    if (existingSubscription) {
      if (existingSubscription.isActive) {
        return res.status(409).json({
          success: false,
          message: 'Email is already subscribed to our newsletter'
        });
      } else {
        await existingSubscription.resubscribe();
        
        logger.info('Newsletter resubscription', {
          email: existingSubscription.email,
          ip: req.ip,
          userAgent: req.get('User-Agent')
        });
        
        return res.status(200).json({
          success: true,
          message: 'Successfully resubscribed to newsletter!',
          data: {
            email: existingSubscription.email,
            subscribedAt: existingSubscription.subscribedAt,
            isActive: existingSubscription.isActive
          }
        });
      }
    }

    const newsletterSubscription = new Newsletter({
      email,
      source: source || 'website',
      preferences: preferences || { frequency: 'weekly' },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    await newsletterSubscription.save();

    logger.info('New newsletter subscription', {
      email: newsletterSubscription.email,
      source: newsletterSubscription.source,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({
      success: true,
      message: 'Successfully subscribed to newsletter!',
      data: {
        email: newsletterSubscription.email,
        subscribedAt: newsletterSubscription.subscribedAt,
        isActive: newsletterSubscription.isActive,
        preferences: newsletterSubscription.preferences
      }
    });

  } catch (error) {
    console.error('Newsletter subscription error:', error);
    
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email is already subscribed to our newsletter'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to subscribe to newsletter. Please try again later.'
    });
  }
};

const unsubscribe = async (req, res) => {
  try {
    const { email } = req.body;
    
    const subscription = await Newsletter.findOne({ email, isActive: true });
    
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Email not found in our newsletter subscribers'
      });
    }

    await subscription.unsubscribe();

    logger.info('Newsletter unsubscription', {
      email: subscription.email,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(200).json({
      success: true,
      message: 'Successfully unsubscribed from newsletter',
      data: {
        email: subscription.email,
        unsubscribedAt: subscription.unsubscribedAt
      }
    });

  } catch (error) {
    console.error('Newsletter unsubscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to unsubscribe from newsletter. Please try again later.'
    });
  }
};

const getSubscriptions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const filter = {};
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }
    if (req.query.source) {
      filter.source = req.query.source;
    }

    const subscriptions = await Newsletter.find(filter)
      .sort({ subscribedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('email isActive subscribedAt unsubscribedAt source preferences createdAt');

    const total = await Newsletter.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      message: 'Newsletter subscriptions retrieved successfully',
      data: {
        subscriptions,
        pagination: {
          currentPage: page,
          totalPages,
          totalSubscriptions: total,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get newsletter subscriptions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve newsletter subscriptions'
    });
  }
};

const getStats = async (req, res) => {
  try {
    const totalSubscriptions = await Newsletter.countDocuments();
    const activeSubscriptions = await Newsletter.countDocuments({ isActive: true });
    const inactiveSubscriptions = await Newsletter.countDocuments({ isActive: false });
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaySubscriptions = await Newsletter.countDocuments({
      subscribedAt: { $gte: today }
    });

    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);
    const weeklySubscriptions = await Newsletter.countDocuments({
      subscribedAt: { $gte: last7Days }
    });

    const sourceStats = await Newsletter.aggregate([
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const frequencyStats = await Newsletter.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$preferences.frequency', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.status(200).json({
      success: true,
      message: 'Newsletter statistics retrieved successfully',
      data: {
        overview: {
          total: totalSubscriptions,
          active: activeSubscriptions,
          inactive: inactiveSubscriptions,
          todayNew: todaySubscriptions,
          weeklyNew: weeklySubscriptions
        },
        bySource: sourceStats,
        byFrequency: frequencyStats
      }
    });

  } catch (error) {
    console.error('Get newsletter stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve newsletter statistics'
    });
  }
};

module.exports = {
  subscribe,
  unsubscribe,
  getSubscriptions,
  getStats
};