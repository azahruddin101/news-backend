const Like = require('../models/Like');
const News = require('../models/News');

/**
 * Toggle like/unlike on a news article
 * @route POST /api/news/:id/like
 * @access Private
 */
const toggleLike = async (req, res) => {
  try {
    const { id: newsId } = req.params;
    const userId = req.user.id;

    // Check if news exists and is published
    const news = await News.findById(newsId);
    if (!news) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (news.status !== 'published') {
      return res.status(403).json({
        success: false,
        message: 'Cannot like unpublished news article',
        error: 'NEWS_NOT_PUBLISHED'
      });
    }

    // Check premium access if required
    if (news.accessType === 'premium' && !req.user.isPremium) {
      return res.status(403).json({
        success: false,
        message: 'Premium subscription required to interact with this content',
        error: 'PREMIUM_REQUIRED',
        upgradeUrl: '/api/subscriptions/plans'
      });
    }

    // Toggle like using the model's static method (no metadata needed)
    const result = await Like.toggleLike(userId, newsId);

    // Get updated news data
    const updatedNews = await News.findById(newsId).select('title slug likes');

    res.status(200).json({
      success: true,
      message: result.action === 'liked' ? 'Article liked successfully' : 'Article unliked successfully',
      data: {
        action: result.action,
        liked: result.liked,
        likeCount: result.likeCount,
        news: {
          id: updatedNews._id,
          title: updatedNews.title,
          slug: updatedNews.slug,
          likes: updatedNews.likes
        }
      }
    });

  } catch (error) {
    console.error('Toggle like error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to toggle like',
      error: 'TOGGLE_LIKE_ERROR'
    });
  }
};

/**
 * Get like status for a news article (for current user)
 * @route GET /api/news/:id/like/status
 * @access Private
 */
const getLikeStatus = async (req, res) => {
  try {
    const { id: newsId } = req.params;
    const userId = req.user.id;

    // Check if news exists
    const news = await News.findById(newsId);
    if (!news) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    // Get like status and count
    const [likeStatus, likeCount] = await Promise.all([
      Like.getLikeStatus(userId, newsId),
      Like.getLikeCount(newsId)
    ]);

    res.status(200).json({
      success: true,
      message: 'Like status retrieved successfully',
      data: {
        liked: !!likeStatus,
        likeCount: likeCount,
        likedAt: likeStatus?.likedAt || null
      }
    });

  } catch (error) {
    console.error('Get like status error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to get like status',
      error: 'LIKE_STATUS_ERROR'
    });
  }
};

/**
 * Get likes for a news article with user details
 * @route GET /api/news/:id/likes
 * @access Public (with optional authentication)
 */
const getLikes = async (req, res) => {
  try {
    const { id: newsId } = req.params;
    const { page = 1, limit = 20, includeUsers = false } = req.query;

    // Check if news exists
    const news = await News.findById(newsId);
    if (!news) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    // Get likes with pagination
    const likes = await Like.findByNewsId(newsId, {
      page: parseInt(page),
      limit: parseInt(limit),
      populateUser: includeUsers
    });

    // Get total count
    const totalLikes = await Like.getLikeCount(newsId);
    const totalPages = Math.ceil(totalLikes / limit);

    // Check if current user has liked (if authenticated)
    let userLiked = false;
    if (req.user) {
      const userLike = await Like.getLikeStatus(req.user.id, newsId);
      userLiked = !!userLike;
    }

    res.status(200).json({
      success: true,
      message: 'Likes retrieved successfully',
      data: {
        likes: likes.map(like => includeUsers ? {
          id: like._id,
          user: {
            id: like.user._id,
            name: like.user.name,
            role: like.user.role
          },
          likedAt: like.likedAt
        } : {
          id: like._id,
          userId: like.user,
          likedAt: like.likedAt
        }),
        pagination: {
          currentPage: parseInt(page),
          totalPages: totalPages,
          totalLikes: totalLikes,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit: parseInt(limit)
        },
        userLiked: userLiked,
        news: {
          id: news._id,
          title: news.title,
          slug: news.slug
        }
      }
    });

  } catch (error) {
    console.error('Get likes error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve likes',
      error: 'GET_LIKES_ERROR'
    });
  }
};

/**
 * Get user's liked articles
 * @route GET /api/news/likes/my-likes
 * @access Private
 */
const getMyLikes = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;

    // Get user's likes with news details
    const likes = await Like.findByUserId(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      populateNews: true
    });

    // Get total count
    const totalLikes = await Like.countDocuments({ user: userId });
    const totalPages = Math.ceil(totalLikes / limit);

    res.status(200).json({
      success: true,
      message: 'User likes retrieved successfully',
      data: {
        likes: likes.map(like => ({
          id: like._id,
          likedAt: like.likedAt,
          news: {
            id: like.news._id,
            title: like.news.title,
            slug: like.news.slug,
            publishingDate: like.news.publishingDate
          }
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages: totalPages,
          totalLikes: totalLikes,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get my likes error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve user likes',
      error: 'GET_MY_LIKES_ERROR'
    });
  }
};

/**
 * Get like analytics for a news article (Admin/Editor only)
 * @route GET /api/news/:id/likes/analytics
 * @access Private (Admin, Editor)
 */
const getLikeAnalytics = async (req, res) => {
  try {
    const { id: newsId } = req.params;
    const { startDate, endDate, groupBy = 'day' } = req.query;

    // Check if news exists
    const news = await News.findById(newsId);
    if (!news) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    // Build date filter
    const dateFilter = { news: newsId };
    if (startDate || endDate) {
      dateFilter.likedAt = {};
      if (startDate) dateFilter.likedAt.$gte = new Date(startDate);
      if (endDate) dateFilter.likedAt.$lte = new Date(endDate);
    }

    // Get like analytics
    const [totalLikes, likesByTime, topUsers] = await Promise.all([
      // Total likes count
      Like.countDocuments(dateFilter),
      
      // Likes grouped by time period
      Like.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: {
              $dateToString: {
                format: groupBy === 'day' ? '%Y-%m-%d' : 
                        groupBy === 'week' ? '%Y-%U' : '%Y-%m',
                date: '$likedAt'
              }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      
      // Top users who liked (last 10)
      Like.find(dateFilter)
        .populate('user', 'name role')
        .sort({ likedAt: -1 })
        .limit(10)
    ]);

    res.status(200).json({
      success: true,
      message: 'Like analytics retrieved successfully',
      data: {
        totalLikes,
        timeline: likesByTime,
        recentLikes: topUsers.map(like => ({
          user: {
            id: like.user._id,
            name: like.user.name,
            role: like.user.role
          },
          likedAt: like.likedAt
        })),
        news: {
          id: news._id,
          title: news.title,
          slug: news.slug
        }
      }
    });

  } catch (error) {
    console.error('Get like analytics error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve like analytics',
      error: 'ANALYTICS_ERROR'
    });
  }
};

/**
 * Remove all user's likes (GDPR compliance)
 * @route DELETE /api/news/likes/my-likes
 * @access Private
 */
const removeAllMyLikes = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all user's likes to update news counts
    const userLikes = await Like.find({ user: userId });
    
    // Remove all likes
    const deleteResult = await Like.deleteMany({ user: userId });

    // Update news like counts for affected articles
    const newsIds = [...new Set(userLikes.map(like => like.news))];
    await Promise.all(
      newsIds.map(async (newsId) => {
        const likeCount = await Like.getLikeCount(newsId);
        await News.findByIdAndUpdate(newsId, { likes: likeCount });
      })
    );

    res.status(200).json({
      success: true,
      message: 'All likes removed successfully',
      data: {
        removedCount: deleteResult.deletedCount
      }
    });

  } catch (error) {
    console.error('Remove all my likes error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to remove likes',
      error: 'REMOVE_LIKES_ERROR'
    });
  }
};

module.exports = {
  toggleLike,
  getLikeStatus,
  getLikes,
  getMyLikes,
  getLikeAnalytics,
  removeAllMyLikes
};