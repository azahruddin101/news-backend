const Like = require('../models/Like');
const Comment = require('../models/Comment');
const News = require('../models/News');
const User = require('../models/User');

class EngagementService {
  constructor() {
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    this.cache = new Map();
  }

  /**
   * Get comprehensive engagement statistics for a news article
   * @param {string} newsId - News article ID
   * @param {string} userId - Optional user ID to check user-specific engagement
   * @returns {Promise<Object>} Engagement statistics
   */
  async getNewsEngagement(newsId, userId = null) {
    try {
      const cacheKey = `engagement:${newsId}:${userId || 'anon'}`;
      const cached = this.cache.get(cacheKey);
      
      if (cached && (Date.now() - cached.timestamp) < this.cacheTimeout) {
        return cached.data;
      }

      // Get parallel data
      const [news, likeCount, commentCount, userLiked, userCommented] = await Promise.all([
        News.findById(newsId).select('title slug likes commentCount views shares'),
        Like.getLikeCount(newsId),
        Comment.getCommentCount(newsId),
        userId ? Like.getLikeStatus(userId, newsId) : Promise.resolve(null),
        userId ? Comment.findOne({ user: userId, news: newsId, status: 'active' }) : Promise.resolve(null)
      ]);

      if (!news) {
        throw new Error('News article not found');
      }

      const engagement = {
        newsId: newsId,
        metrics: {
          likes: likeCount,
          comments: commentCount,
          views: news.views || 0,
          shares: news.shares || 0
        },
        userEngagement: userId ? {
          liked: !!userLiked,
          likedAt: userLiked?.likedAt || null,
          commented: !!userCommented,
          lastCommentAt: userCommented?.createdAt || null
        } : null,
        engagementRate: this.calculateEngagementRate(news.views, likeCount, commentCount),
        lastUpdated: new Date()
      };

      // Cache the result
      this.cache.set(cacheKey, {
        data: engagement,
        timestamp: Date.now()
      });

      return engagement;
    } catch (error) {
      throw new Error(`Failed to get news engagement: ${error.message}`);
    }
  }

  /**
   * Calculate engagement rate for a news article
   * @param {number} views - Number of views
   * @param {number} likes - Number of likes
   * @param {number} comments - Number of comments
   * @returns {number} Engagement rate percentage
   */
  calculateEngagementRate(views, likes, comments) {
    if (views === 0) return 0;
    
    // Weight comments more than likes
    const engagementScore = likes + (comments * 2);
    return Math.round((engagementScore / views) * 100 * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Get engagement analytics for multiple news articles
   * @param {Array} newsIds - Array of news article IDs  
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Bulk engagement analytics
   */
  async getBulkEngagementAnalytics(newsIds, options = {}) {
    try {
      const { 
        includeUserStats = false,
        includeTimeRange = false,
        startDate = null,
        endDate = null 
      } = options;

      // Get engagement data for all news articles
      const engagementPromises = newsIds.map(newsId => 
        this.getNewsEngagement(newsId)
      );

      const engagementData = await Promise.all(engagementPromises);

      // Get additional analytics if requested
      let analytics = {
        articles: engagementData,
        summary: {
          totalLikes: engagementData.reduce((sum, item) => sum + item.metrics.likes, 0),
          totalComments: engagementData.reduce((sum, item) => sum + item.metrics.comments, 0),
          totalViews: engagementData.reduce((sum, item) => sum + item.metrics.views, 0),
          averageEngagementRate: engagementData.reduce((sum, item) => sum + item.engagementRate, 0) / engagementData.length
        }
      };

      if (includeTimeRange && startDate && endDate) {
        analytics.timeRangeStats = await this.getTimeRangeEngagement(newsIds, startDate, endDate);
      }

      if (includeUserStats) {
        analytics.topEngagers = await this.getTopEngagers(newsIds, { limit: 10 });
      }

      return analytics;
    } catch (error) {
      throw new Error(`Failed to get bulk engagement analytics: ${error.message}`);
    }
  }

  /**
   * Get engagement statistics for a specific time range
   * @param {Array} newsIds - Array of news article IDs
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Promise<Object>} Time range engagement data
   */
  async getTimeRangeEngagement(newsIds, startDate, endDate) {
    try {
      const [likesData, commentsData] = await Promise.all([
        // Likes in time range
        Like.aggregate([
          {
            $match: {
              news: { $in: newsIds.map(id => require('mongoose').Types.ObjectId(id)) },
              likedAt: { $gte: new Date(startDate), $lte: new Date(endDate) }
            }
          },
          {
            $group: {
              _id: {
                date: { $dateToString: { format: '%Y-%m-%d', date: '$likedAt' } },
                news: '$news'
              },
              count: { $sum: 1 }
            }
          },
          { $sort: { '_id.date': 1 } }
        ]),

        // Comments in time range
        Comment.aggregate([
          {
            $match: {
              news: { $in: newsIds.map(id => require('mongoose').Types.ObjectId(id)) },
              createdAt: { $gte: new Date(startDate), $lte: new Date(endDate) },
              status: 'active'
            }
          },
          {
            $group: {
              _id: {
                date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                news: '$news'
              },
              count: { $sum: 1 }
            }
          },
          { $sort: { '_id.date': 1 } }
        ])
      ]);

      return {
        timeRange: { startDate, endDate },
        dailyLikes: likesData.reduce((acc, curr) => {
          if (!acc[curr._id.date]) acc[curr._id.date] = 0;
          acc[curr._id.date] += curr.count;
          return acc;
        }, {}),
        dailyComments: commentsData.reduce((acc, curr) => {
          if (!acc[curr._id.date]) acc[curr._id.date] = 0;
          acc[curr._id.date] += curr.count;
          return acc;
        }, {})
      };
    } catch (error) {
      throw new Error(`Failed to get time range engagement: ${error.message}`);
    }
  }

  /**
   * Get top engaging users across articles
   * @param {Array} newsIds - Array of news article IDs
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Top engaging users
   */
  async getTopEngagers(newsIds, options = {}) {
    try {
      const { limit = 10, timeRange = null } = options;
      
      let dateFilter = {};
      if (timeRange) {
        dateFilter = {
          $gte: new Date(timeRange.startDate),
          $lte: new Date(timeRange.endDate)
        };
      }

      // Get users with most engagement (likes + comments)
      const [topLikers, topCommenters] = await Promise.all([
        Like.aggregate([
          {
            $match: {
              news: { $in: newsIds.map(id => require('mongoose').Types.ObjectId(id)) },
              ...(timeRange && { likedAt: dateFilter })
            }
          },
          {
            $group: {
              _id: '$user',
              likesCount: { $sum: 1 },
              articles: { $addToSet: '$news' }
            }
          },
          { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
          { $unwind: '$user' },
          { $sort: { likesCount: -1 } },
          { $limit: limit * 2 } // Get more for merging
        ]),

        Comment.aggregate([
          {
            $match: {
              news: { $in: newsIds.map(id => require('mongoose').Types.ObjectId(id)) },
              status: 'active',
              ...(timeRange && { createdAt: dateFilter })
            }
          },
          {
            $group: {
              _id: '$user',
              commentsCount: { $sum: 1 },
              articles: { $addToSet: '$news' }
            }
          },
          { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
          { $unwind: '$user' },
          { $sort: { commentsCount: -1 } },
          { $limit: limit * 2 } // Get more for merging
        ])
      ]);

      // Merge and rank by total engagement
      const userEngagement = new Map();

      topLikers.forEach(item => {
        const userId = item._id.toString();
        userEngagement.set(userId, {
          user: {
            id: item.user._id,
            name: item.user.name,
            role: item.user.role
          },
          likesCount: item.likesCount,
          commentsCount: 0,
          articlesEngaged: item.articles.length,
          totalEngagement: item.likesCount
        });
      });

      topCommenters.forEach(item => {
        const userId = item._id.toString();
        const existing = userEngagement.get(userId);
        
        if (existing) {
          existing.commentsCount = item.commentsCount;
          existing.totalEngagement += item.commentsCount * 2; // Weight comments more
          existing.articlesEngaged = Math.max(existing.articlesEngaged, item.articles.length);
        } else {
          userEngagement.set(userId, {
            user: {
              id: item.user._id,
              name: item.user.name,
              role: item.user.role
            },
            likesCount: 0,
            commentsCount: item.commentsCount,
            articlesEngaged: item.articles.length,
            totalEngagement: item.commentsCount * 2
          });
        }
      });

      // Sort by total engagement and return top users
      return Array.from(userEngagement.values())
        .sort((a, b) => b.totalEngagement - a.totalEngagement)
        .slice(0, limit);

    } catch (error) {
      throw new Error(`Failed to get top engagers: ${error.message}`);
    }
  }

  /**
   * Get engagement trends over time
   * @param {string} newsId - News article ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Engagement trends
   */
  async getEngagementTrends(newsId, options = {}) {
    try {
      const { 
        granularity = 'day', // day, hour, week
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        endDate = new Date()
      } = options;

      const dateFormat = granularity === 'hour' ? '%Y-%m-%d %H:00:00' :
                        granularity === 'week' ? '%Y-%U' : '%Y-%m-%d';

      const [likeTrends, commentTrends] = await Promise.all([
        Like.aggregate([
          {
            $match: {
              news: require('mongoose').Types.ObjectId(newsId),
              likedAt: { $gte: startDate, $lte: endDate }
            }
          },
          {
            $group: {
              _id: { $dateToString: { format: dateFormat, date: '$likedAt' } },
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ]),

        Comment.aggregate([
          {
            $match: {
              news: require('mongoose').Types.ObjectId(newsId),
              createdAt: { $gte: startDate, $lte: endDate },
              status: 'active'
            }
          },
          {
            $group: {
              _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ])
      ]);

      return {
        newsId,
        timeRange: { startDate, endDate },
        granularity,
        trends: {
          likes: likeTrends.map(item => ({ date: item._id, count: item.count })),
          comments: commentTrends.map(item => ({ date: item._id, count: item.count }))
        }
      };
    } catch (error) {
      throw new Error(`Failed to get engagement trends: ${error.message}`);
    }
  }

  /**
   * Get user engagement summary
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} User engagement summary
   */
  async getUserEngagementSummary(userId, options = {}) {
    try {
      const { 
        timeRange = null,
        includeArticlesList = false 
      } = options;

      let dateFilter = {};
      if (timeRange) {
        dateFilter = {
          $gte: new Date(timeRange.startDate),
          $lte: new Date(timeRange.endDate)
        };
      }

      const [likesData, commentsData] = await Promise.all([
        Like.aggregate([
          {
            $match: {
              user: require('mongoose').Types.ObjectId(userId),
              ...(timeRange && { likedAt: dateFilter })
            }
          },
          {
            $group: {
              _id: null,
              totalLikes: { $sum: 1 },
              articlesLiked: { $addToSet: '$news' },
              latestLike: { $max: '$likedAt' }
            }
          }
        ]),

        Comment.aggregate([
          {
            $match: {
              user: require('mongoose').Types.ObjectId(userId),
              status: 'active',
              ...(timeRange && { createdAt: dateFilter })
            }
          },
          {
            $group: {
              _id: null,
              totalComments: { $sum: 1 },
              articlesCommented: { $addToSet: '$news' },
              latestComment: { $max: '$createdAt' }
            }
          }
        ])
      ]);

      const likes = likesData[0] || { totalLikes: 0, articlesLiked: [], latestLike: null };
      const comments = commentsData[0] || { totalComments: 0, articlesCommented: [], latestComment: null };

      const summary = {
        userId,
        engagement: {
          totalLikes: likes.totalLikes,
          totalComments: comments.totalComments,
          uniqueArticlesLiked: likes.articlesLiked.length,
          uniqueArticlesCommented: comments.articlesCommented.length,
          totalUniqueArticles: new Set([...likes.articlesLiked, ...comments.articlesCommented]).size,
          latestActivity: [likes.latestLike, comments.latestComment]
            .filter(Boolean)
            .sort((a, b) => new Date(b) - new Date(a))[0] || null
        }
      };

      if (includeArticlesList) {
        const allArticleIds = [...new Set([...likes.articlesLiked, ...comments.articlesCommented])];
        const articles = await News.find({ _id: { $in: allArticleIds } })
          .select('title slug publishingDate')
          .sort({ publishingDate: -1 });
        
        summary.engagedArticles = articles;
      }

      return summary;
    } catch (error) {
      throw new Error(`Failed to get user engagement summary: ${error.message}`);
    }
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Clear cache for specific news article
   * @param {string} newsId - News article ID
   */
  clearNewsCache(newsId) {
    for (const [key] of this.cache) {
      if (key.includes(`engagement:${newsId}`)) {
        this.cache.delete(key);
      }
    }
  }
}

module.exports = new EngagementService();