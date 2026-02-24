const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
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
  likedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  // Track user agent and IP for analytics (optional)
  userAgent: {
    type: String,
    maxLength: [500, 'User agent cannot exceed 500 characters']
  },
  ipAddress: {
    type: String,
    maxLength: [45, 'IP address cannot exceed 45 characters'] // IPv6 max length
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound unique index to prevent duplicate likes from same user on same news
likeSchema.index({ user: 1, news: 1 }, { unique: true });

// Index for efficient queries
likeSchema.index({ news: 1, likedAt: -1 });
likeSchema.index({ user: 1, likedAt: -1 });

// Virtual for populated user info
likeSchema.virtual('userInfo', {
  ref: 'User',
  localField: 'user',
  foreignField: '_id',
  justOne: true,
  select: 'name email role'
});

// Virtual for populated news info
likeSchema.virtual('newsInfo', {
  ref: 'News',
  localField: 'news',
  foreignField: '_id',
  justOne: true,
  select: 'title slug'
});

// Static methods for common operations
likeSchema.statics.findByNewsId = function(newsId, options = {}) {
  const { page = 1, limit = 20, populateUser = false } = options;
  
  let query = this.find({ news: newsId })
    .sort({ likedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
    
  if (populateUser) {
    query = query.populate('user', 'name email role');
  }
  
  return query;
};

likeSchema.statics.findByUserId = function(userId, options = {}) {
  const { page = 1, limit = 20, populateNews = false } = options;
  
  let query = this.find({ user: userId })
    .sort({ likedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
    
  if (populateNews) {
    query = query.populate('news', 'title slug publishingDate');
  }
  
  return query;
};

likeSchema.statics.getLikeStatus = function(userId, newsId) {
  return this.findOne({ user: userId, news: newsId });
};

likeSchema.statics.getLikeCount = function(newsId) {
  return this.countDocuments({ news: newsId });
};

likeSchema.statics.toggleLike = async function(userId, newsId) {
  try {
    const existingLike = await this.findOne({ user: userId, news: newsId });
    
    if (existingLike) {
      // Unlike: Remove the like
      await this.deleteOne({ _id: existingLike._id });
      return {
        action: 'unliked',
        liked: false,
        likeCount: await this.getLikeCount(newsId)
      };
    } else {
      // Like: Add new like
      await this.create({
        user: userId,
        news: newsId
      });
      
      return {
        action: 'liked',
        liked: true,
        likeCount: await this.getLikeCount(newsId)
      };
    }
  } catch (error) {
    if (error.code === 11000) {
      // Handle race condition for duplicate key
      const likeCount = await this.getLikeCount(newsId);
      const isLiked = await this.getLikeStatus(userId, newsId);
      
      return {
        action: 'no_change',
        liked: !!isLiked,
        likeCount: likeCount
      };
    }
    throw error;
  }
};

// Instance methods
likeSchema.methods.toSafeObject = function() {
  return {
    id: this._id,
    userId: this.user,
    newsId: this.news,
    likedAt: this.likedAt,
    createdAt: this.createdAt
  };
};

// Pre-save middleware
likeSchema.pre('save', function(next) {
  // Set likedAt to current time if not provided
  if (!this.likedAt) {
    this.likedAt = new Date();
  }
  next();
});

// Post-save middleware to update news like count
likeSchema.post('save', async function(doc, next) {
  try {
    const News = mongoose.model('News');
    const likeCount = await mongoose.model('Like').getLikeCount(doc.news);
    
    await News.findByIdAndUpdate(doc.news, { 
      likes: likeCount 
    });
    
    next();
  } catch (error) {
    next(error);
  }
});

// Post-remove middleware to update news like count
likeSchema.post('remove', async function(doc, next) {
  try {
    const News = mongoose.model('News');
    const likeCount = await mongoose.model('Like').getLikeCount(doc.news);
    
    await News.findByIdAndUpdate(doc.news, { 
      likes: likeCount 
    });
    
    next();
  } catch (error) {
    next(error);
  }
});

// Handle deleteOne middleware as well
likeSchema.post('deleteOne', { document: true, query: false }, async function(doc, next) {
  try {
    const News = mongoose.model('News');
    const likeCount = await mongoose.model('Like').getLikeCount(doc.news);
    
    await News.findByIdAndUpdate(doc.news, { 
      likes: likeCount 
    });
    
    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model('Like', likeSchema);