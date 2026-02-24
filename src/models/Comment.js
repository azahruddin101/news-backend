const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const commentSchema = new mongoose.Schema({
  content: {
    type: String,
    required: [true, 'Comment content is required'],
    trim: true,
    minLength: [1, 'Comment must be at least 1 character'],
    maxLength: [1000, 'Comment cannot exceed 1000 characters']
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
    index: true
  },
  news: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'News',
    required: [true, 'News article is required'],
    index: true
  },
  // Reply functionality - reference to parent comment
  parentComment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null,
    index: true
  },
  // Thread level (0 = top-level, 1 = reply, 2 = reply to reply, max 3)
  threadLevel: {
    type: Number,
    default: 0,
    min: [0, 'Thread level cannot be negative'],
    max: [3, 'Maximum thread depth is 3 levels']
  },
  // Status for moderation
  status: {
    type: String,
    enum: {
      values: ['active', 'pending', 'approved', 'hidden', 'deleted', 'reported'],
      message: 'Status must be one of: active, pending, approved, hidden, deleted, reported'
    },
    default: 'active',
    index: true
  },
  // Moderation details
  moderation: {
    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    moderatedAt: {
      type: Date
    },
    moderationReason: {
      type: String,
      maxLength: [300, 'Moderation reason cannot exceed 300 characters']
    },
    moderationAction: {
      type: String,
      enum: ['approved', 'hidden', 'deleted']
    }
  },
  // Like system for comments
  likeCount: {
    type: Number,
    default: 0,
    min: [0, 'Like count cannot be negative']
  },
  // Reply count for threading
  replyCount: {
    type: Number,
    default: 0,
    min: [0, 'Reply count cannot be negative']
  },
  // Edit history
  editHistory: [{
    previousContent: {
      type: String,
      required: true
    },
    editedAt: {
      type: Date,
      default: Date.now
    },
    reason: {
      type: String,
      maxLength: [200, 'Edit reason cannot exceed 200 characters']
    }
  }],
  // Tracking fields
  isEdited: {
    type: Boolean,
    default: false
  },
  lastEditedAt: {
    type: Date
  },
  // Analytics
  reportCount: {
    type: Number,
    default: 0,
    min: [0, 'Report count cannot be negative']
  },
  // User interaction metadata
  userAgent: {
    type: String,
    maxLength: [500, 'User agent cannot exceed 500 characters']
  },
  ipAddress: {
    type: String,
    maxLength: [45, 'IP address cannot exceed 45 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
commentSchema.index({ news: 1, status: 1, createdAt: -1 });
commentSchema.index({ user: 1, createdAt: -1 });
commentSchema.index({ parentComment: 1, createdAt: 1 });
commentSchema.index({ status: 1, createdAt: -1 });
commentSchema.index({ news: 1, parentComment: 1, threadLevel: 1 });

// Compound index for efficient reply queries
commentSchema.index({ news: 1, parentComment: 1, status: 1, createdAt: 1 });

// Virtual for populated user info
commentSchema.virtual('userInfo', {
  ref: 'User',
  localField: 'user',
  foreignField: '_id',
  justOne: true,
  select: 'name email role profileImage'
});

// Virtual for populated news info
commentSchema.virtual('newsInfo', {
  ref: 'News',
  localField: 'news',
  foreignField: '_id',
  justOne: true,
  select: 'title slug'
});

// Virtual for populated parent comment
commentSchema.virtual('parentCommentInfo', {
  ref: 'Comment',
  localField: 'parentComment',
  foreignField: '_id',
  justOne: true,
  select: 'content user createdAt'
});

// Virtual for replies
commentSchema.virtual('replies', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'parentComment'
});

// Static methods
commentSchema.statics.findByNewsId = function(newsId, options = {}) {
  const { 
    page = 1, 
    limit = 10, 
    sort = { createdAt: -1 },
    populateUser = true,
    includeReplies = false,
    status = 'active'
  } = options;
  
  const query = {
    news: newsId,
    status: status
  };
  
  // Only get top-level comments unless includeReplies is true
  if (!includeReplies) {
    query.parentComment = null;
  }
  
  let commentQuery = this.find(query)
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit);
    
  if (populateUser) {
    commentQuery = commentQuery.populate('user', 'name email role profileImage');
  }
  
  return commentQuery;
};

commentSchema.statics.findReplies = function(parentCommentId, options = {}) {
  const { 
    page = 1, 
    limit = 5, 
    sort = { createdAt: 1 },
    populateUser = true,
    status = 'active'
  } = options;
  
  let query = this.find({
    parentComment: parentCommentId,
    status: status
  })
  .sort(sort)
  .skip((page - 1) * limit)
  .limit(limit);
  
  if (populateUser) {
    query = query.populate('user', 'name email role profileImage');
  }
  
  return query;
};

commentSchema.statics.getCommentThread = async function(commentId, options = {}) {
  const { populateUser = true, maxDepth = 3 } = options;
  
  const comment = await this.findById(commentId)
    .populate(populateUser ? 'user' : '')
    .lean();
    
  if (!comment) return null;
  
  // Get all replies recursively
  const getReplies = async (parentId, currentDepth = 0) => {
    if (currentDepth >= maxDepth) return [];
    
    const replies = await this.find({
      parentComment: parentId,
      status: 'active'
    })
    .populate(populateUser ? 'user' : '')
    .sort({ createdAt: 1 })
    .lean();
    
    // Recursively get replies for each reply
    for (let reply of replies) {
      reply.replies = await getReplies(reply._id, currentDepth + 1);
    }
    
    return replies;
  };
  
  comment.replies = await getReplies(comment._id);
  return comment;
};

commentSchema.statics.getCommentCount = function(newsId, status = 'active') {
  return this.countDocuments({ news: newsId, status: status });
};

commentSchema.statics.getUserComments = function(userId, options = {}) {
  const { 
    page = 1, 
    limit = 10, 
    populateNews = true,
    status = 'active'
  } = options;
  
  let query = this.find({ user: userId, status: status })
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
    
  if (populateNews) {
    query = query.populate('news', 'title slug publishingDate');
  }
  
  return query;
};

// Instance methods
commentSchema.methods.addReply = async function(replyData) {
  const { content, user, userAgent, ipAddress } = replyData;
  
  // Check thread depth limit
  if (this.threadLevel >= 2) {
    throw new Error('Maximum reply depth reached (3 levels)');
  }
  
  const reply = new this.constructor({
    content,
    user,
    news: this.news,
    parentComment: this._id,
    threadLevel: this.threadLevel + 1,
    userAgent,
    ipAddress
  });
  
  await reply.save();
  
  // Update reply count
  await this.updateOne({ $inc: { replyCount: 1 } });
  
  return reply;
};

commentSchema.methods.editContent = async function(newContent, reason = '') {
  // Store edit history
  this.editHistory.push({
    previousContent: this.content,
    editedAt: new Date(),
    reason: reason
  });
  
  // Update content
  this.content = newContent;
  this.isEdited = true;
  this.lastEditedAt = new Date();
  
  return this.save();
};

commentSchema.methods.moderate = async function(action, moderatorId, reason = '') {
  this.moderation = {
    moderatedBy: moderatorId,
    moderatedAt: new Date(),
    moderationReason: reason,
    moderationAction: action
  };
  
  this.status = action;
  
  return this.save();
};

commentSchema.methods.toSafeObject = function() {
  const obj = this.toObject();
  
  // Remove sensitive information
  delete obj.ipAddress;
  delete obj.userAgent;
  delete obj.__v;
  
  return {
    id: obj._id,
    content: obj.content,
    user: obj.user,
    news: obj.news,
    parentComment: obj.parentComment,
    threadLevel: obj.threadLevel,
    status: obj.status,
    likeCount: obj.likeCount,
    replyCount: obj.replyCount,
    isEdited: obj.isEdited,
    lastEditedAt: obj.lastEditedAt,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    userInfo: obj.userInfo,
    replies: obj.replies
  };
};

// Pre-save middleware
commentSchema.pre('save', function(next) {
  // Set thread level based on parent comment
  if (this.parentComment && this.isNew) {
    this.constructor.findById(this.parentComment)
      .then(parent => {
        if (parent) {
          this.threadLevel = parent.threadLevel + 1;
        }
        next();
      })
      .catch(next);
  } else {
    next();
  }
});

// Post-save middleware to update news comment count
commentSchema.post('save', async function(doc, next) {
  try {
    const News = mongoose.model('News');
    const commentCount = await this.constructor.getCommentCount(doc.news);
    
    await News.findByIdAndUpdate(doc.news, { 
      commentCount: commentCount 
    });
    
    next();
  } catch (error) {
    next(error);
  }
});

// Post-remove middleware to update news comment count and parent reply count
commentSchema.post('remove', async function(doc, next) {
  try {
    const News = mongoose.model('News');
    const commentCount = await this.constructor.getCommentCount(doc.news);
    
    await News.findByIdAndUpdate(doc.news, { 
      commentCount: commentCount 
    });
    
    // Update parent comment reply count if this was a reply
    if (doc.parentComment) {
      await this.constructor.findByIdAndUpdate(doc.parentComment, {
        $inc: { replyCount: -1 }
      });
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Handle soft delete (status change to 'deleted')
commentSchema.pre('findOneAndUpdate', async function(next) {
  const update = this.getUpdate();
  
  if (update.status === 'deleted') {
    const doc = await this.findOne(this.getQuery());
    if (doc) {
      const News = mongoose.model('News');
      const commentCount = await this.model.getCommentCount(doc.news);
      
      await News.findByIdAndUpdate(doc.news, { 
        commentCount: commentCount - 1 
      });
      
      // Update parent comment reply count if this was a reply
      if (doc.parentComment) {
        await this.model.findByIdAndUpdate(doc.parentComment, {
          $inc: { replyCount: -1 }
        });
      }
    }
  }
  
  next();
});

// Add pagination plugin
commentSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Comment', commentSchema);