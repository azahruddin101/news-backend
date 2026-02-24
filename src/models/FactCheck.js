const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const sourceSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
    trim: true,
    maxLength: [2000, 'Source URL cannot exceed 2000 characters']
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxLength: [200, 'Source name cannot exceed 200 characters']
  },
  excerpt: {
    type: String,
    trim: true,
    maxLength: [1000, 'Source excerpt cannot exceed 1000 characters']
  },
  relevance: {
    type: Number,
    min: [0, 'Relevance must be between 0 and 100'],
    max: [100, 'Relevance must be between 0 and 100']
  }
}, { _id: false });

const factCheckSchema = new mongoose.Schema({
  // Original claim text
  text: {
    type: String,
    required: [true, 'Text to fact-check is required'],
    trim: true,
    minLength: [10, 'Text must be at least 10 characters long'],
    maxLength: [5000, 'Text cannot exceed 5000 characters']
  },
  
  // Language of the claim
  contentLanguage: {
    type: String,
    required: [true, 'Language is required'],
    enum: ['en', 'hi'],
    default: 'en',
    index: true
  },
  
  // User who submitted the fact-check (optional for guest users)
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  
  // Optional news article reference for tracking which news was fact-checked
  newsId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'News',
    index: true
  },
  
  // External API response data
  externalApiId: {
    type: Number,
    index: true
  },
  
  status: {
    type: String,
    enum: ['pending', 'processing', 'verified', 'failed'],
    default: 'pending',
    index: true
  },
  
  credibilityScore: {
    type: Number,
    min: [0, 'Credibility score must be between 0 and 100'],
    max: [100, 'Credibility score must be between 0 and 100'],
    default: 0
  },
  
  verificationResult: {
    type: String,
    enum: ['TRUE', 'FALSE', 'NEEDS_REVIEW', 'PARTIALLY_TRUE', 'UNVERIFIABLE', 'MISLEADING'],
    index: true
  },
  
  aiAnalysis: {
    type: String,
    trim: true,
    maxLength: [5000, 'AI analysis cannot exceed 5000 characters']
  },
  
  sources: [sourceSchema],
  
  confidence: {
    type: Number,
    min: [0, 'Confidence must be between 0 and 100'],
    max: [100, 'Confidence must be between 0 and 100'],
    default: 0
  },
  
  processingTime: {
    type: Number,
    min: [0, 'Processing time cannot be negative']
  },
  
  // Request metadata
  requestMetadata: {
    ipAddress: {
      type: String,
      maxLength: [45, 'IP address cannot exceed 45 characters']
    },
    userAgent: {
      type: String,
      maxLength: [500, 'User agent cannot exceed 500 characters']
    },
    location: {
      country: String,
      region: String,
      city: String
    }
  },
  
  // Error information if API call failed
  errorInfo: {
    message: String,
    code: String,
    timestamp: Date
  },
  
  // Whether this fact-check is public or private
  isPublic: {
    type: Boolean,
    default: true,
    index: true
  },
  
  // Admin moderation
  moderationStatus: {
    type: String,
    enum: ['unmoderated', 'approved', 'flagged', 'hidden'],
    default: 'unmoderated',
    index: true
  },
  
  moderatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  moderationNotes: {
    type: String,
    maxLength: [1000, 'Moderation notes cannot exceed 1000 characters']
  },
  
  // Analytics
  viewCount: {
    type: Number,
    default: 0,
    min: [0, 'View count cannot be negative']
  },
  
  shareCount: {
    type: Number,
    default: 0,
    min: [0, 'Share count cannot be negative']
  },
  
  // Timestamps
  submittedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  verifiedAt: {
    type: Date,
    index: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
factCheckSchema.index({ user: 1, submittedAt: -1 });
factCheckSchema.index({ verificationResult: 1, submittedAt: -1 });
factCheckSchema.index({ credibilityScore: -1, submittedAt: -1 });
factCheckSchema.index({ contentLanguage: 1, isPublic: 1, moderationStatus: 1 });
factCheckSchema.index({ newsId: 1, submittedAt: -1 });
factCheckSchema.index({ text: 'text' }, { 
  default_language: 'none',
  language_override: 'none'  // Disable language override to prevent language conflicts
}); // Text search index with no language processing

// Virtual for calculated reliability
factCheckSchema.virtual('reliability').get(function() {
  if (!this.verificationResult) return 'unknown';
  
  const reliabilityMap = {
    'TRUE': 'high',
    'PARTIALLY_TRUE': 'medium',
    'NEEDS_REVIEW': 'low',
    'FALSE': 'very_low',
    'MISLEADING': 'very_low',
    'UNVERIFIABLE': 'unknown'
  };
  
  return reliabilityMap[this.verificationResult] || 'unknown';
});

// Virtual for human-readable verification status
factCheckSchema.virtual('verificationSummary').get(function() {
  if (!this.verificationResult) return 'Pending verification';
  
  const summaryMap = {
    'TRUE': 'Verified as True',
    'FALSE': 'Verified as False',
    'PARTIALLY_TRUE': 'Partially True',
    'NEEDS_REVIEW': 'Needs Further Review',
    'MISLEADING': 'Verified as Misleading',
    'UNVERIFIABLE': 'Cannot be Verified'
  };
  
  return summaryMap[this.verificationResult] || 'Unknown';
});

// Static methods for common queries
factCheckSchema.statics.findByUser = function(userId, options = {}) {
  const { page = 1, limit = 10, status } = options;
  
  let query = { user: userId };
  if (status) query.status = status;
  
  return this.paginate(query, {
    page,
    limit,
    sort: { submittedAt: -1 },
    populate: {
      path: 'user',
      select: 'name role'
    }
  });
};

factCheckSchema.statics.findPublic = function(options = {}) {
  const { page = 1, limit = 10, verificationResult, language } = options;
  
  let query = { 
    isPublic: true, 
    moderationStatus: { $in: ['unmoderated', 'approved'] },
    status: 'verified'
  };
  
  if (verificationResult) query.verificationResult = verificationResult;
  if (language) query.language = language;
  
  return this.paginate(query, {
    page,
    limit,
    sort: { verifiedAt: -1 },
    populate: {
      path: 'user',
      select: 'name role'
    }
  });
};

factCheckSchema.statics.searchByText = function(searchText, options = {}) {
  const { page = 1, limit = 10, language } = options;
  
  let query = {
    $text: { $search: searchText },
    isPublic: true,
    moderationStatus: { $in: ['unmoderated', 'approved'] },
    status: 'verified'
  };
  
  if (language) query.language = language;
  
  return this.paginate(query, {
    page,
    limit,
    sort: { score: { $meta: 'textScore' }, verifiedAt: -1 },
    populate: {
      path: 'user',
      select: 'name role'
    }
  });
};

factCheckSchema.statics.getStats = function(filters = {}) {
  const matchStage = { status: 'verified', ...filters };
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalFactChecks: { $sum: 1 },
        trueCount: {
          $sum: { $cond: [{ $eq: ['$verificationResult', 'TRUE'] }, 1, 0] }
        },
        falseCount: {
          $sum: { $cond: [{ $eq: ['$verificationResult', 'FALSE'] }, 1, 0] }
        },
        needsReviewCount: {
          $sum: { $cond: [{ $eq: ['$verificationResult', 'NEEDS_REVIEW'] }, 1, 0] }
        },
        averageCredibilityScore: { $avg: '$credibilityScore' },
        averageConfidence: { $avg: '$confidence' },
        averageProcessingTime: { $avg: '$processingTime' }
      }
    }
  ]);
};

factCheckSchema.statics.findByNewsId = function(newsId, options = {}) {
  const { page = 1, limit = 10, status } = options;
  
  let query = { newsId };
  if (status) query.status = status;
  
  return this.paginate(query, {
    page,
    limit,
    sort: { submittedAt: -1 },
    populate: [
      {
        path: 'user',
        select: 'name role'
      },
      {
        path: 'newsId',
        select: 'title slug'
      }
    ]
  });
};

factCheckSchema.statics.hasNewsBeenFactChecked = function(newsId) {
  return this.findOne({ 
    newsId, 
    status: 'verified' 
  }).select('_id verificationResult credibilityScore submittedAt');
};

// Instance methods
factCheckSchema.methods.toSafeObject = function() {
  return {
    id: this._id,
    text: this.text,
    language: this.language,
    status: this.status,
    credibilityScore: this.credibilityScore,
    verificationResult: this.verificationResult,
    verificationSummary: this.verificationSummary,
    reliability: this.reliability,
    aiAnalysis: this.aiAnalysis,
    sources: this.sources,
    confidence: this.confidence,
    processingTime: this.processingTime,
    submittedAt: this.submittedAt,
    verifiedAt: this.verifiedAt,
    viewCount: this.viewCount,
    shareCount: this.shareCount
  };
};

factCheckSchema.methods.incrementView = function() {
  this.viewCount += 1;
  return this.save();
};

factCheckSchema.methods.incrementShare = function() {
  this.shareCount += 1;
  return this.save();
};

// Pre-save middleware
factCheckSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'verified') {
    this.verifiedAt = new Date();
  }
  next();
});

// Add pagination plugin
factCheckSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('FactCheck', factCheckSchema);