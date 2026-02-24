const Comment = require('../models/Comment');
const News = require('../models/News');
const Like = require('../models/Like');

/**
 * Create a new comment on a news article
 * @route POST /api/news/:id/comments
 * @access Private
 */
const createComment = async (req, res) => {
  try {
    const { id: newsId } = req.params;
    const { content, userAgent, ipAddress } = req.body;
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
        message: 'Cannot comment on unpublished news article',
        error: 'NEWS_NOT_PUBLISHED'
      });
    }

    // Check premium access if required
    if (news.accessType === 'premium' && !req.user.isPremium) {
      return res.status(403).json({
        success: false,
        message: 'Premium subscription required to comment on this content',
        error: 'PREMIUM_REQUIRED',
        upgradeUrl: '/api/subscriptions/plans'
      });
    }

    // Create comment
    const comment = new Comment({
      content,
      user: userId,
      news: newsId,
      userAgent: userAgent || req.get('User-Agent'),
      ipAddress: ipAddress || req.ip
    });

    await comment.save();

    // Populate user info
    await comment.populate('user', 'name email role profileImage');

    res.status(201).json({
      success: true,
      message: 'Comment created successfully',
      data: {
        comment: comment.toSafeObject()
      }
    });

  } catch (error) {
    console.error('Create comment error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to create comment',
      error: 'CREATE_COMMENT_ERROR'
    });
  }
};

/**
 * Get comments for a news article
 * @route GET /api/news/:id/comments
 * @access Public
 */
const getComments = async (req, res) => {
  try {
    const { id: newsId } = req.params;
    const { 
      page = 1, 
      limit = 10, 
      sort = 'newest',
      includeReplies = false,
      status = 'active'
    } = req.query;

    // Check if news exists
    const news = await News.findById(newsId);
    if (!news) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    // Check premium access if required
    if (news.accessType === 'premium' && (!req.user || !req.user.isPremium)) {
      return res.status(403).json({
        success: false,
        message: 'Premium subscription required to view comments on this content',
        error: 'PREMIUM_REQUIRED',
        upgradeUrl: '/api/subscriptions/plans'
      });
    }

    // Set sort order
    const sortOrder = sort === 'oldest' ? { createdAt: 1 } : 
                      sort === 'popular' ? { likeCount: -1, createdAt: -1 } :
                      { createdAt: -1 };

    // Get comments
    const comments = await Comment.findByNewsId(newsId, {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: sortOrder,
      includeReplies: includeReplies === 'true',
      status: status
    });

    // Get total count
    const totalComments = await Comment.getCommentCount(newsId, status);
    const totalPages = Math.ceil(totalComments / limit);

    // Get replies for each comment if requested
    let commentsWithReplies = comments;
    if (includeReplies === 'true') {
      commentsWithReplies = await Promise.all(
        comments.map(async (comment) => {
          const replies = await Comment.findReplies(comment._id, {
            limit: 3, // Show first 3 replies
            populateUser: true
          });
          const replyCount = await Comment.countDocuments({
            parentComment: comment._id,
            status: 'active'
          });
          
          return {
            ...comment.toSafeObject(),
            replies: replies.map(reply => reply.toSafeObject()),
            hasMoreReplies: replyCount > 3
          };
        })
      );
    }

    res.status(200).json({
      success: true,
      message: 'Comments retrieved successfully',
      data: {
        comments: commentsWithReplies.map(comment => 
          typeof comment.toSafeObject === 'function' ? comment.toSafeObject() : comment
        ),
        pagination: {
          currentPage: parseInt(page),
          totalPages: totalPages,
          totalComments: totalComments,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit: parseInt(limit)
        },
        news: {
          id: news._id,
          title: news.title,
          slug: news.slug,
          commentCount: news.commentCount
        }
      }
    });

  } catch (error) {
    console.error('Get comments error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve comments',
      error: 'GET_COMMENTS_ERROR'
    });
  }
};

/**
 * Reply to a comment
 * @route POST /api/news/:id/comments/:commentId/reply
 * @access Private
 */
const replyToComment = async (req, res) => {
  try {
    const { id: newsId, commentId } = req.params;
    const { content, userAgent, ipAddress } = req.body;
    const userId = req.user.id;

    // Check if parent comment exists
    const parentComment = await Comment.findById(commentId);
    if (!parentComment) {
      return res.status(404).json({
        success: false,
        message: 'Parent comment not found',
        error: 'COMMENT_NOT_FOUND'
      });
    }

    if (parentComment.news.toString() !== newsId) {
      return res.status(400).json({
        success: false,
        message: 'Comment does not belong to this news article',
        error: 'COMMENT_NEWS_MISMATCH'
      });
    }

    // Check if parent comment is active
    if (parentComment.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Cannot reply to inactive comment',
        error: 'COMMENT_INACTIVE'
      });
    }

    // Check thread depth limit
    if (parentComment.threadLevel >= 2) {
      return res.status(400).json({
        success: false,
        message: 'Maximum reply depth reached',
        error: 'MAX_THREAD_DEPTH'
      });
    }

    // Check news and premium access
    const news = await News.findById(newsId);
    if (!news || news.status !== 'published') {
      return res.status(404).json({
        success: false,
        message: 'News article not found or not published',
        error: 'NEWS_NOT_AVAILABLE'
      });
    }

    if (news.accessType === 'premium' && !req.user.isPremium) {
      return res.status(403).json({
        success: false,
        message: 'Premium subscription required to reply to comments',
        error: 'PREMIUM_REQUIRED'
      });
    }

    // Create reply using parent comment method
    const reply = await parentComment.addReply({
      content,
      user: userId,
      userAgent: userAgent || req.get('User-Agent'),
      ipAddress: ipAddress || req.ip
    });

    // Populate user info
    await reply.populate('user', 'name email role profileImage');

    res.status(201).json({
      success: true,
      message: 'Reply created successfully',
      data: {
        reply: reply.toSafeObject(),
        parentComment: {
          id: parentComment._id,
          replyCount: parentComment.replyCount + 1
        }
      }
    });

  } catch (error) {
    console.error('Reply to comment error:', error);
    
    if (error.message === 'Maximum reply depth reached (3 levels)') {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: 'MAX_THREAD_DEPTH'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to create reply',
      error: 'CREATE_REPLY_ERROR'
    });
  }
};

/**
 * Get replies to a specific comment
 * @route GET /api/news/:id/comments/:commentId/replies
 * @access Public
 */
const getReplies = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { page = 1, limit = 5, sort = 'newest' } = req.query;

    // Check if parent comment exists
    const parentComment = await Comment.findById(commentId);
    if (!parentComment) {
      return res.status(404).json({
        success: false,
        message: 'Parent comment not found',
        error: 'COMMENT_NOT_FOUND'
      });
    }

    // Set sort order
    const sortOrder = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    // Get replies
    const replies = await Comment.findReplies(commentId, {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: sortOrder,
      populateUser: true
    });

    // Get total count
    const totalReplies = await Comment.countDocuments({
      parentComment: commentId,
      status: 'active'
    });
    const totalPages = Math.ceil(totalReplies / limit);

    res.status(200).json({
      success: true,
      message: 'Replies retrieved successfully',
      data: {
        replies: replies.map(reply => reply.toSafeObject()),
        pagination: {
          currentPage: parseInt(page),
          totalPages: totalPages,
          totalReplies: totalReplies,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit: parseInt(limit)
        },
        parentComment: {
          id: parentComment._id,
          content: parentComment.content,
          replyCount: parentComment.replyCount
        }
      }
    });

  } catch (error) {
    console.error('Get replies error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve replies',
      error: 'GET_REPLIES_ERROR'
    });
  }
};

/**
 * Update/Edit a comment
 * @route PUT /api/news/:id/comments/:commentId
 * @access Private (Own comments only)
 */
const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content, reason = '' } = req.body;
    const userId = req.user.id;

    // Find comment
    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
        error: 'COMMENT_NOT_FOUND'
      });
    }

    // Check ownership or admin privileges
    if (comment.user.toString() !== userId && !['ADMIN', 'MODERATOR'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own comments',
        error: 'COMMENT_EDIT_FORBIDDEN'
      });
    }

    // Check if comment can be edited (not too old, not deleted)
    if (comment.status === 'deleted') {
      return res.status(403).json({
        success: false,
        message: 'Cannot edit deleted comment',
        error: 'COMMENT_DELETED'
      });
    }

    // Edit comment using instance method
    await comment.editContent(content, reason);
    await comment.populate('user', 'name email role profileImage');

    res.status(200).json({
      success: true,
      message: 'Comment updated successfully',
      data: {
        comment: comment.toSafeObject()
      }
    });

  } catch (error) {
    console.error('Update comment error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to update comment',
      error: 'UPDATE_COMMENT_ERROR'
    });
  }
};

/**
 * Delete a comment
 * @route DELETE /api/news/:id/comments/:commentId
 * @access Private (Own comments only or Admin/Moderator)
 */
const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user.id;

    // Find comment
    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
        error: 'COMMENT_NOT_FOUND'
      });
    }

    // Check ownership or admin privileges
    if (comment.user.toString() !== userId && !['ADMIN', 'MODERATOR'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own comments',
        error: 'COMMENT_DELETE_FORBIDDEN'
      });
    }

    // Soft delete: Update status to 'deleted'
    comment.status = 'deleted';
    comment.content = '[This comment has been deleted]';
    await comment.save();

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
      data: {
        commentId: comment._id,
        status: 'deleted'
      }
    });

  } catch (error) {
    console.error('Delete comment error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment',
      error: 'DELETE_COMMENT_ERROR'
    });
  }
};

/**
 * Moderate a comment (Admin/Moderator only)
 * @route POST /api/news/:id/comments/:commentId/moderate
 * @access Private (Admin, Moderator)
 */
const moderateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { action, reason } = req.body;
    const moderatorId = req.user.id;

    // Find comment
    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
        error: 'COMMENT_NOT_FOUND'
      });
    }

    // Moderate comment using instance method
    await comment.moderate(action, moderatorId, reason);
    await comment.populate('user', 'name email role');

    const actionMessages = {
      approve: 'Comment approved successfully',
      hide: 'Comment hidden successfully', 
      delete: 'Comment deleted successfully'
    };

    res.status(200).json({
      success: true,
      message: actionMessages[action] || 'Comment moderated successfully',
      data: {
        comment: {
          id: comment._id,
          status: comment.status,
          moderatedBy: moderatorId,
          moderatedAt: comment.moderation.moderatedAt,
          reason: reason
        }
      }
    });

  } catch (error) {
    console.error('Moderate comment error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to moderate comment',
      error: 'MODERATE_COMMENT_ERROR'
    });
  }
};

/**
 * Get user's own comments
 * @route GET /api/news/comments/my-comments
 * @access Private
 */
const getMyComments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status = 'active' } = req.query;

    // Get user's comments
    const comments = await Comment.getUserComments(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      populateNews: true,
      status: status
    });

    // Get total count
    const totalComments = await Comment.countDocuments({ 
      user: userId, 
      status: status 
    });
    const totalPages = Math.ceil(totalComments / limit);

    res.status(200).json({
      success: true,
      message: 'User comments retrieved successfully',
      data: {
        comments: comments.map(comment => ({
          ...comment.toSafeObject(),
          news: {
            id: comment.news._id,
            title: comment.news.title,
            slug: comment.news.slug,
            publishingDate: comment.news.publishingDate
          }
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages: totalPages,
          totalComments: totalComments,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get my comments error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve user comments',
      error: 'GET_MY_COMMENTS_ERROR'
    });
  }
};

/**
 * Get comment thread (comment with all nested replies)
 * @route GET /api/news/:id/comments/:commentId/thread
 * @access Public
 */
const getCommentThread = async (req, res) => {
  try {
    const { commentId } = req.params;

    // Get comment thread
    const thread = await Comment.getCommentThread(commentId, {
      populateUser: true,
      maxDepth: 3
    });

    if (!thread) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
        error: 'COMMENT_NOT_FOUND'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Comment thread retrieved successfully',
      data: {
        thread: thread
      }
    });

  } catch (error) {
    console.error('Get comment thread error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve comment thread',
      error: 'GET_THREAD_ERROR'
    });
  }
};

module.exports = {
  createComment,
  getComments,
  replyToComment,
  getReplies, 
  updateComment,
  deleteComment,
  moderateComment,
  getMyComments,
  getCommentThread
};