const News = require('../models/News');
const User = require('../models/User');
const { logger } = require('../utils/logger');
const mongoose = require('mongoose');

class RoleStatsService {

  /**
   * Get comprehensive statistics for REPORTER role
   * @param {string} reporterId - ID of the reporter
   * @param {Object} options - Query options (timeframe, etc.)
   * @returns {Promise<Object>} Reporter statistics
   */
  async getReporterStats(reporterId, options = {}) {
    try {
      const { timeframe = 30 } = options; // Default last 30 days
      const dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - timeframe);

      // Aggregate reporter's articles with comprehensive stats
      const pipeline = [
        {
          $match: {
            reporter: new mongoose.Types.ObjectId(reporterId),
            createdAt: { $gte: dateFilter }
          }
        },
        {
          $facet: {
            // Status breakdown
            statusBreakdown: [
              {
                $group: {
                  _id: '$status',
                  count: { $sum: 1 },
                  totalViews: { $sum: '$views' },
                  totalLikes: { $sum: '$likes' },
                  totalShares: { $sum: '$shares' }
                }
              }
            ],
            // Category distribution
            categoryBreakdown: [
              {
                $lookup: {
                  from: 'categories',
                  localField: 'category',
                  foreignField: '_id',
                  as: 'categoryInfo'
                }
              },
              {
                $group: {
                  _id: '$category',
                  categoryName: { $first: { $arrayElemAt: ['$categoryInfo.name', 0] } },
                  count: { $sum: 1 },
                  avgViews: { $avg: '$views' },
                  totalViews: { $sum: '$views' }
                }
              },
              { $sort: { count: -1 } }
            ],
            // Geographic coverage
            geoBreakdown: [
              {
                $match: { 'geotag.district': { $exists: true, $ne: null } }
              },
              {
                $group: {
                  _id: {
                    district: '$geotag.district',
                    state: '$geotag.state'
                  },
                  count: { $sum: 1 },
                  totalViews: { $sum: '$views' }
                }
              },
              { $sort: { count: -1 } },
              { $limit: 10 }
            ],
            // Performance metrics for published articles
            publishedMetrics: [
              {
                $match: { status: 'published' }
              },
              {
                $group: {
                  _id: null,
                  totalPublished: { $sum: 1 },
                  avgViews: { $avg: '$views' },
                  avgLikes: { $avg: '$likes' },
                  avgShares: { $avg: '$shares' },
                  totalViews: { $sum: '$views' },
                  totalLikes: { $sum: '$likes' },
                  totalShares: { $sum: '$shares' },
                  featuredCount: {
                    $sum: { $cond: [{ $eq: ['$featured', true] }, 1, 0] }
                  },
                  trendingCount: {
                    $sum: { $cond: [{ $eq: ['$trending', true] }, 1, 0] }
                  }
                }
              }
            ],
            // Time-based trends
            dailyTrends: [
              {
                $group: {
                  _id: {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' },
                    day: { $dayOfMonth: '$createdAt' }
                  },
                  count: { $sum: 1 },
                  date: { $first: '$createdAt' }
                }
              },
              { $sort: { date: 1 } },
              { $limit: 30 }
            ],
            // Recent activity
            recentArticles: [
              {
                $sort: { createdAt: -1 }
              },
              {
                $limit: 5
              },
              {
                $project: {
                  title: 1,
                  status: 1,
                  createdAt: 1,
                  views: 1,
                  likes: 1,
                  shares: 1,
                  publishingDate: 1
                }
              }
            ],
            // Language distribution
            languageBreakdown: [
              {
                $group: {
                  _id: '$language',
                  count: { $sum: 1 },
                  avgViews: { $avg: '$views' }
                }
              }
            ],
            // Access type distribution
            accessTypeBreakdown: [
              {
                $group: {
                  _id: '$accessType',
                  count: { $sum: 1 },
                  avgViews: { $avg: '$views' }
                }
              }
            ]
          }
        }
      ];

      const [result] = await News.aggregate(pipeline);

      // Get all-time totals for comparison
      const allTimeStats = await News.aggregate([
        {
          $match: { reporter: new mongoose.Types.ObjectId(reporterId) }
        },
        {
          $group: {
            _id: null,
            totalArticles: { $sum: 1 },
            totalViews: { $sum: '$views' },
            totalLikes: { $sum: '$likes' },
            totalShares: { $sum: '$shares' },
            publishedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] }
            }
          }
        }
      ]);

      // Calculate rates and metrics
      const statusBreakdown = result.statusBreakdown || [];
      const totalArticles = statusBreakdown.reduce((sum, item) => sum + item.count, 0);
      const publishedArticles = statusBreakdown.find(s => s._id === 'published')?.count || 0;
      const rejectedArticles = statusBreakdown.filter(s => s._id.includes('REJECTED')).reduce((sum, item) => sum + item.count, 0);

      const approvalRate = totalArticles > 0 ? ((publishedArticles / totalArticles) * 100).toFixed(2) : 0;
      const rejectionRate = totalArticles > 0 ? ((rejectedArticles / totalArticles) * 100).toFixed(2) : 0;

      return {
        summary: {
          totalArticles,
          publishedArticles,
          rejectedArticles,
          approvalRate: parseFloat(approvalRate),
          rejectionRate: parseFloat(rejectionRate),
          timeframe: `Last ${timeframe} days`
        },
        performance: result.publishedMetrics[0] || {
          totalPublished: 0,
          avgViews: 0,
          avgLikes: 0,
          avgShares: 0,
          totalViews: 0,
          totalLikes: 0,
          totalShares: 0,
          featuredCount: 0,
          trendingCount: 0
        },
        statusBreakdown: result.statusBreakdown || [],
        categoryBreakdown: result.categoryBreakdown || [],
        geoBreakdown: result.geoBreakdown || [],
        languageBreakdown: result.languageBreakdown || [],
        accessTypeBreakdown: result.accessTypeBreakdown || [],
        dailyTrends: result.dailyTrends || [],
        recentArticles: result.recentArticles || [],
        allTimeStats: allTimeStats[0] || {
          totalArticles: 0,
          totalViews: 0,
          totalLikes: 0,
          totalShares: 0,
          publishedCount: 0
        }
      };

    } catch (error) {
      logger.error('Error getting reporter stats:', {
        reporterId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Get comprehensive statistics for EDITOR role
   * @param {string} editorId - ID of the editor
   * @param {Object} options - Query options (timeframe, etc.)
   * @returns {Promise<Object>} Editor statistics
   */
  async getEditorStats(editorId, options = {}) {
    try {
      const { timeframe = 30 } = options;
      const dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - timeframe);

      // Get articles the editor has worked on (approved/rejected)
      const editorWorkPipeline = [
        {
          $match: {
            $or: [
              { approvedBy: new mongoose.Types.ObjectId(editorId) },
              { rejectedBy: new mongoose.Types.ObjectId(editorId) },
              { 'editLogs.editedBy': new mongoose.Types.ObjectId(editorId) }
            ],
            $and: [
              {
                $or: [
                  { approvedAt: { $gte: dateFilter } },
                  { rejectedAt: { $gte: dateFilter } },
                  { 'editLogs.at': { $gte: dateFilter } }
                ]
              }
            ]
          }
        },
        {
          $facet: {
            // Articles approved by this editor
            approvedArticles: [
              {
                $match: { approvedBy: new mongoose.Types.ObjectId(editorId) }
              },
              {
                $group: {
                  _id: null,
                  count: { $sum: 1 },
                  totalViews: { $sum: '$views' },
                  totalLikes: { $sum: '$likes' },
                  avgViews: { $avg: '$views' }
                }
              }
            ],
            // Articles rejected by this editor
            rejectedArticles: [
              {
                $match: { rejectedBy: new mongoose.Types.ObjectId(editorId) }
              },
              {
                $group: {
                  _id: '$status',
                  count: { $sum: 1 }
                }
              }
            ],
            // AI enhancement usage
            aiEnhancements: [
              {
                $match: {
                  'editLogs.editedBy': new mongoose.Types.ObjectId(editorId),
                  $or: [
                    { titleAiSuggestions: { $exists: true, $ne: [] } },
                    { descriptionAiSuggestions: { $exists: true, $ne: [] } }
                  ]
                }
              },
              {
                $group: {
                  _id: null,
                  aiEnhancedArticles: { $sum: 1 },
                  titleSuggestionsUsed: {
                    $sum: { $size: { $ifNull: ['$titleAiSuggestions', []] } }
                  },
                  descriptionSuggestionsUsed: {
                    $sum: { $size: { $ifNull: ['$descriptionAiSuggestions', []] } }
                  }
                }
              }
            ],
            // Edit activity by field
            editActivity: [
              { $unwind: '$editLogs' },
              {
                $match: {
                  'editLogs.editedBy': new mongoose.Types.ObjectId(editorId),
                  'editLogs.at': { $gte: dateFilter }
                }
              },
              {
                $group: {
                  _id: '$editLogs.field',
                  count: { $sum: 1 }
                }
              }
            ],
            // Categories worked on
            categoryWork: [
              {
                $match: {
                  $or: [
                    { approvedBy: new mongoose.Types.ObjectId(editorId) },
                    { rejectedBy: new mongoose.Types.ObjectId(editorId) }
                  ]
                }
              },
              {
                $lookup: {
                  from: 'categories',
                  localField: 'category',
                  foreignField: '_id',
                  as: 'categoryInfo'
                }
              },
              {
                $group: {
                  _id: '$category',
                  categoryName: { $first: { $arrayElemAt: ['$categoryInfo.name', 0] } },
                  approvedCount: {
                    $sum: { $cond: [{ $eq: ['$approvedBy', new mongoose.Types.ObjectId(editorId)] }, 1, 0] }
                  },
                  rejectedCount: {
                    $sum: { $cond: [{ $eq: ['$rejectedBy', new mongoose.Types.ObjectId(editorId)] }, 1, 0] }
                  }
                }
              },
              { $sort: { approvedCount: -1, rejectedCount: -1 } }
            ],
            // Daily productivity
            dailyProductivity: [
              {
                $match: {
                  $or: [
                    { approvedBy: new mongoose.Types.ObjectId(editorId) },
                    { rejectedBy: new mongoose.Types.ObjectId(editorId) }
                  ]
                }
              },
              {
                $group: {
                  _id: {
                    year: { $year: { $ifNull: ['$approvedAt', '$rejectedAt'] } },
                    month: { $month: { $ifNull: ['$approvedAt', '$rejectedAt'] } },
                    day: { $dayOfMonth: { $ifNull: ['$approvedAt', '$rejectedAt'] } }
                  },
                  approved: {
                    $sum: { $cond: [{ $ne: ['$approvedBy', null] }, 1, 0] }
                  },
                  rejected: {
                    $sum: { $cond: [{ $ne: ['$rejectedBy', null] }, 1, 0] }
                  },
                  date: { $first: { $ifNull: ['$approvedAt', '$rejectedAt'] } }
                }
              },
              { $sort: { date: 1 } },
              { $limit: 30 }
            ]
          }
        }
      ];

      const [result] = await News.aggregate(editorWorkPipeline);

      // Get pending articles that might need editor attention
      const pendingArticles = await News.countDocuments({
        status: { $in: ['SUBMITTED', 'ENHANCED'] }
      });

      // Calculate metrics
      const approved = result.approvedArticles[0] || { count: 0, totalViews: 0, avgViews: 0 };
      const rejected = result.rejectedArticles.reduce((sum, item) => sum + item.count, 0);
      const totalProcessed = approved.count + rejected;
      const approvalRate = totalProcessed > 0 ? ((approved.count / totalProcessed) * 100).toFixed(2) : 0;

      return {
        summary: {
          articlesApproved: approved.count,
          articlesRejected: rejected,
          totalProcessed,
          approvalRate: parseFloat(approvalRate),
          pendingArticles,
          timeframe: `Last ${timeframe} days`
        },
        performance: {
          avgViewsOnApproved: Math.round(approved.avgViews || 0),
          totalViewsGenerated: approved.totalViews || 0
        },
        aiUsage: result.aiEnhancements[0] || {
          aiEnhancedArticles: 0,
          titleSuggestionsUsed: 0,
          descriptionSuggestionsUsed: 0
        },
        workBreakdown: {
          byRejectionType: result.rejectedArticles || [],
          byEditField: result.editActivity || [],
          byCategory: result.categoryWork || []
        },
        productivity: {
          dailyTrends: result.dailyProductivity || []
        }
      };

    } catch (error) {
      logger.error('Error getting editor stats:', {
        editorId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Get comprehensive statistics for MODERATOR role
   * @param {string} moderatorId - ID of the moderator
   * @param {Object} options - Query options (timeframe, etc.)
   * @returns {Promise<Object>} Moderator statistics
   */
  async getModeratorStats(moderatorId, options = {}) {
    try {
      const { timeframe = 30 } = options;
      const dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - timeframe);

      // User management activities
      const userManagementPipeline = [
        {
          $match: {
            $or: [
              { approvedBy: new mongoose.Types.ObjectId(moderatorId) },
              { disabledBy: new mongoose.Types.ObjectId(moderatorId) }
            ],
            $and: [
              {
                $or: [
                  { approvedAt: { $gte: dateFilter } },
                  { disabledAt: { $gte: dateFilter } }
                ]
              }
            ]
          }
        },
        {
          $facet: {
            // Users approved
            usersApproved: [
              {
                $match: { approvedBy: new mongoose.Types.ObjectId(moderatorId) }
              },
              {
                $group: {
                  _id: '$role',
                  count: { $sum: 1 }
                }
              }
            ],
            // Users disabled
            usersDisabled: [
              {
                $match: { disabledBy: new mongoose.Types.ObjectId(moderatorId) }
              },
              {
                $group: {
                  _id: '$role',
                  count: { $sum: 1 }
                }
              }
            ],
            // Daily activity
            dailyActivity: [
              {
                $group: {
                  _id: {
                    year: { $year: { $ifNull: ['$approvedAt', '$disabledAt'] } },
                    month: { $month: { $ifNull: ['$approvedAt', '$disabledAt'] } },
                    day: { $dayOfMonth: { $ifNull: ['$approvedAt', '$disabledAt'] } }
                  },
                  approved: {
                    $sum: { $cond: [{ $ne: ['$approvedBy', null] }, 1, 0] }
                  },
                  disabled: {
                    $sum: { $cond: [{ $ne: ['$disabledBy', null] }, 1, 0] }
                  },
                  date: { $first: { $ifNull: ['$approvedAt', '$disabledAt'] } }
                }
              },
              { $sort: { date: 1 } },
              { $limit: 30 }
            ]
          }
        }
      ];

      const [userStats] = await User.aggregate(userManagementPipeline);

      // Content oversight - get news statistics for platform health
      const contentHealthPipeline = [
        {
          $match: {
            createdAt: { $gte: dateFilter }
          }
        },
        {
          $facet: {
            // Status distribution
            statusHealth: [
              {
                $group: {
                  _id: '$status',
                  count: { $sum: 1 }
                }
              }
            ],
            // Geographic distribution
            geoDistribution: [
              {
                $match: { 'geotag.state': { $exists: true, $ne: null } }
              },
              {
                $group: {
                  _id: '$geotag.state',
                  articles: { $sum: 1 },
                  totalViews: { $sum: '$views' }
                }
              },
              { $sort: { articles: -1 } },
              { $limit: 10 }
            ],
            // Language health
            languageHealth: [
              {
                $group: {
                  _id: '$language',
                  count: { $sum: 1 },
                  avgViews: { $avg: '$views' }
                }
              }
            ],
            // Content quality metrics
            qualityMetrics: [
              {
                $group: {
                  _id: null,
                  totalArticles: { $sum: 1 },
                  publishedArticles: {
                    $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] }
                  },
                  rejectedArticles: {
                    $sum: { $cond: [{ $in: ['$status', ['REJECTED_FACT', 'REJECTED_EDIT']] }, 1, 0] }
                  },
                  avgViews: { $avg: '$views' },
                  featuredCount: {
                    $sum: { $cond: [{ $eq: ['$featured', true] }, 1, 0] }
                  }
                }
              }
            ]
          }
        }
      ];

      const [contentStats] = await News.aggregate(contentHealthPipeline);

      // Get current pending counts
      const pendingCounts = await Promise.all([
        User.countDocuments({ status: 'pending' }),
        News.countDocuments({ status: { $in: ['SUBMITTED', 'ENHANCED'] } })
      ]);

      // Calculate metrics
      const usersApproved = userStats.usersApproved.reduce((sum, item) => sum + item.count, 0);
      const usersDisabled = userStats.usersDisabled.reduce((sum, item) => sum + item.count, 0);
      const qualityMetrics = contentStats.qualityMetrics[0] || {};
      const platformHealthScore = qualityMetrics.totalArticles > 0 
        ? ((qualityMetrics.publishedArticles / qualityMetrics.totalArticles) * 100).toFixed(2)
        : 0;

      return {
        summary: {
          usersApproved,
          usersDisabled,
          totalUserActions: usersApproved + usersDisabled,
          pendingUsers: pendingCounts[0],
          pendingArticles: pendingCounts[1],
          timeframe: `Last ${timeframe} days`
        },
        userManagement: {
          approvedByRole: userStats.usersApproved || [],
          disabledByRole: userStats.usersDisabled || [],
          dailyActivity: userStats.dailyActivity || []
        },
        contentHealth: {
          statusDistribution: contentStats.statusHealth || [],
          platformHealthScore: parseFloat(platformHealthScore),
          qualityMetrics: qualityMetrics,
          geoDistribution: contentStats.geoDistribution || [],
          languageHealth: contentStats.languageHealth || []
        },
        platformOverview: {
          totalArticlesInPeriod: qualityMetrics.totalArticles || 0,
          avgViewsPerArticle: Math.round(qualityMetrics.avgViews || 0),
          featuredContent: qualityMetrics.featuredCount || 0
        }
      };

    } catch (error) {
      logger.error('Error getting moderator stats:', {
        moderatorId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Get system-wide statistics for ADMIN role (enhanced version of existing)
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Enhanced admin statistics
   */
  async getEnhancedAdminStats(options = {}) {
    try {
      const { timeframe = 30 } = options;
      const dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - timeframe);

      // Get comprehensive system stats
      const [userStats, newsStats, activityStats] = await Promise.all([
        // User statistics
        User.aggregate([
          {
            $facet: {
              roleDistribution: [
                { $group: { _id: '$role', count: { $sum: 1 } } }
              ],
              statusDistribution: [
                { $group: { _id: '$status', count: { $sum: 1 } } }
              ],
              recentRegistrations: [
                { $match: { createdAt: { $gte: dateFilter } } },
                { $group: { _id: '$role', count: { $sum: 1 } } }
              ]
            }
          }
        ]),
        
        // News statistics
        News.aggregate([
          {
            $facet: {
              statusBreakdown: [
                { $group: { _id: '$status', count: { $sum: 1 }, totalViews: { $sum: '$views' } } }
              ],
              performanceMetrics: [
                {
                  $group: {
                    _id: null,
                    totalArticles: { $sum: 1 },
                    totalViews: { $sum: '$views' },
                    totalLikes: { $sum: '$likes' },
                    totalShares: { $sum: '$shares' },
                    avgViews: { $avg: '$views' },
                    featuredCount: { $sum: { $cond: [{ $eq: ['$featured', true] }, 1, 0] } }
                  }
                }
              ],
              recentActivity: [
                { $match: { createdAt: { $gte: dateFilter } } },
                { $group: { _id: '$status', count: { $sum: 1 } } }
              ]
            }
          }
        ]),

        // Activity statistics
        News.aggregate([
          { $match: { createdAt: { $gte: dateFilter } } },
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' },
                day: { $dayOfMonth: '$createdAt' }
              },
              articles: { $sum: 1 },
              views: { $sum: '$views' },
              date: { $first: '$createdAt' }
            }
          },
          { $sort: { date: 1 } },
          { $limit: 30 }
        ])
      ]);

      return {
        users: userStats[0],
        content: newsStats[0],
        activity: activityStats,
        system: {
          timeframe: `Last ${timeframe} days`,
          generatedAt: new Date()
        }
      };

    } catch (error) {
      logger.error('Error getting enhanced admin stats:', {
        error: error.message
      });
      throw error;
    }
  }
}

module.exports = new RoleStatsService();