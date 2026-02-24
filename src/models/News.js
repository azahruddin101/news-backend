const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');
const slugify = require('slugify');

const newsSchema = new mongoose.Schema({
  // Original reporter content
  rawContent: {
    type: String,
    trim: true,
    maxLength: [15000, 'Raw content cannot exceed 15000 characters']
  },
  titleOriginal: {
    type: String,
    trim: true,
    maxLength: [200, 'Original title cannot exceed 200 characters']
  },
  descriptionOriginal: {
    type: String,
    trim: true,
    maxLength: [10000, 'Original description cannot exceed 10000 characters']
  },

  // Active, publishable content
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxLength: [200, 'Title cannot exceed 200 characters']
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    index: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxLength: [10000, 'Description cannot exceed 10000 characters']
  },

  // Rich content blocks for mixed paragraphs and images
  content: [{
    type: {
      type: String,
      enum: {
        values: ['paragraph', 'image'],
        message: 'Content type must be either paragraph or image'
      },
      required: [true, 'Content type is required']
    },
    data: {
      type: String,
      required: [true, 'Content data is required'],
      maxLength: [15000, 'Content data cannot exceed 15000 characters']
    },
    order: {
      type: Number,
      required: [true, 'Content order is required'],
      min: [1, 'Order must be at least 1']
    }
  }],

  // AI suggestions (transient)
  titleAiSuggestions: [{
    type: String,
    trim: true,
    maxLength: [200, 'AI title suggestion cannot exceed 200 characters']
  }],
  descriptionAiSuggestions: [{
    type: String,
    trim: true,
    maxLength: [10000, 'AI description suggestion cannot exceed 10000 characters']
  }],

  // Audit trail
  editLogs: [{
    field: {
      type: String,
      enum: ['title', 'description'],
      required: true
    },
    before: String,
    after: String,
    editedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    name: {
      type: String,
      trim: true
    },
    at: {
      type: Date,
      default: Date.now
    }
  }],
  media: [{
    type: String,
    url: String,
    caption: String,
    altText: String
  }],
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category is required'],
    index: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  language: {
    type: String,
    enum: {
      values: ['Hindi', 'English', 'Punjabi', 'Urdu', 'Bengali'],
      message: 'Language must be one of: Hindi, English, Punjabi, Urdu, Bengali'
    },
    default: 'Hindi',
    index: true
  },
  accessType: {
    type: String,
    enum: {
      values: ['free', 'premium'],
      message: 'Access type must be either free or premium'
    },
    default: 'free',
    index: true
  },
  geotag: {
    district: {
      type: String,
      trim: true,
      index: true
    },
    city: {
      type: String,
      trim: true
    },
    state: {
      type: String,
      trim: true
    }
  },
  submissionLocation: {
    ip: {
      type: String,
      required: true
    },
    country: String,
    region: String,
    city: String,
    timezone: String,
    isp: String
  },
  status: {
    type: String,
    enum: {
      values: [
        'draft', 'pending', 'published', 'rejected',
        'SUBMITTED', 'FACT_CHECKED', 'AI_ENHANCING',
        'ENHANCED', 'APPROVED', 'REJECTED_FACT', 'REJECTED_EDIT'
      ],
      message: 'Status must be one of: draft, pending, published, rejected, SUBMITTED, FACT_CHECKED, AI_ENHANCING, ENHANCED, APPROVED, REJECTED_FACT, REJECTED_EDIT'
    },
    default: 'SUBMITTED',
    index: true
  },
  publishingDate: {
    type: Date,
    index: true
  },
  scheduledDate: {
    type: Date
  },
  seo: {
    metaTitle: {
      type: String,
      maxLength: [70, 'Meta title cannot exceed 70 characters']
    },
    metaDescription: {
      type: String,
      maxLength: [160, 'Meta description cannot exceed 160 characters']
    },
    keywords: [{
      type: String,
      trim: true,
      lowercase: true
    }],
    canonicalUrl: String
  },
  monetization: {
    enableAds: {
      type: Boolean,
      default: false
    },
    adPlacement: [{
      type: String,
      enum: ['top', 'middle', 'bottom', 'sidebar']
    }],
    sponsoredContent: {
      type: Boolean,
      default: false
    }
  },
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Reporter is required'],
    index: true
  },
  editor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectedAt: {
    type: Date
  },
  rejectionReason: {
    type: String,
    maxLength: [500, 'Rejection reason cannot exceed 500 characters']
  },
  views: {
    type: Number,
    default: 0
  },
  likes: {
    type: Number,
    default: 0
  },
  shares: {
    type: Number,
    default: 0
  },
  commentCount: {
    type: Number,
    default: 0,
    min: [0, 'Comment count cannot be negative']
  },
  featured: {
    type: Boolean,
    default: false,
    index: true
  },
  trending: {
    type: Boolean,
    default: false,
    index: true
  },
  breaking: {
    type: Boolean,
    default: false,
    index: true
  },
  sponsored: {
    type: Boolean,
    default: false,
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

newsSchema.virtual('isPublished').get(function () {
  return this.status === 'published';
});

newsSchema.virtual('isPremium').get(function () {
  return this.accessType === 'premium';
});

newsSchema.virtual('isBreaking').get(function () {
  return this.breaking === true;
});

newsSchema.virtual('readTime').get(function () {
  const wordsPerMinute = 200;
  let totalWordCount = 0;

  // Calculate word count from content blocks if available
  if (this.content && this.content.length > 0) {
    this.content.forEach(block => {
      if (block.type === 'paragraph' && block.data) {
        // Remove HTML tags and count words
        const plainText = block.data.replace(/<[^>]*>/g, ' ').trim();
        totalWordCount += plainText.split(/\s+/).filter(word => word.length > 0).length;
      }
    });
  } else if (this.description) {
    // Fallback to description for backward compatibility
    const plainText = this.description.replace(/<[^>]*>/g, ' ').trim();
    totalWordCount = plainText.split(/\s+/).filter(word => word.length > 0).length;
  }

  return Math.ceil(totalWordCount / wordsPerMinute) || 1;
});

// Virtual populate for fact-check verification
newsSchema.virtual('factCheck', {
  ref: 'FactCheck',
  localField: '_id',
  foreignField: 'newsId',
  justOne: true,
  match: { status: 'verified' }
});

// Virtual properties for verification status
newsSchema.virtual('isVerified').get(function () {
  return !!(this.factCheck && this.factCheck.verificationResult);
});

newsSchema.virtual('verificationStatus').get(function () {
  if (!this.factCheck) {
    return null;
  }

  return {
    isVerified: true,
    status: this.factCheck.verificationResult,
    credibilityScore: this.factCheck.credibilityScore,
    confidence: this.factCheck.confidence,
    verifiedAt: this.factCheck.verifiedAt,
    summary: this.factCheck.verificationSummary,
    reliability: this.factCheck.reliability
  };
});

newsSchema.virtual('factCheckSummary').get(function () {
  if (!this.factCheck) {
    return 'Not fact-checked';
  }

  const summaryMap = {
    'TRUE': 'Verified as True',
    'FALSE': 'Verified as False',
    'PARTIALLY_TRUE': 'Partially True',
    'NEEDS_REVIEW': 'Needs Further Review',
    'MISLEADING': 'Verified as Misleading',
    'UNVERIFIABLE': 'Cannot be Verified'
  };

  return summaryMap[this.factCheck.verificationResult] || 'Unknown verification status';
});

newsSchema.pre('save', function (next) {
  if (this.isModified('title') && !this.slug) {
    this.slug = slugify(this.title, {
      lower: true,
      strict: true,
      remove: /[*+~.()'"!:@]/g
    });
  }

  if (this.isModified('status') && this.status === 'published' && !this.publishingDate) {
    this.publishingDate = new Date();
  }

  if (!this.seo.metaTitle && this.title) {
    this.seo.metaTitle = this.title.length > 70 ? this.title.substring(0, 67) + '...' : this.title;
  }

  if (!this.seo.metaDescription) {
    let descriptionText = '';

    // Extract text from content blocks if available
    if (this.content && this.content.length > 0) {
      const firstParagraph = this.content.find(block => block.type === 'paragraph');
      if (firstParagraph && firstParagraph.data) {
        // Remove HTML tags to get plain text
        descriptionText = firstParagraph.data.replace(/<[^>]*>/g, ' ').trim();
      }
    } else if (this.description) {
      // Fallback to description for backward compatibility
      descriptionText = this.description.replace(/<[^>]*>/g, ' ').trim();
    }

    if (descriptionText) {
      this.seo.metaDescription = descriptionText.length > 160 ? descriptionText.substring(0, 157) + '...' : descriptionText;
    }
  }

  next();
});

newsSchema.pre('save', async function (next) {
  if (this.isNew || this.isModified('slug')) {
    let baseSlug = this.slug;
    let counter = 1;

    while (await this.constructor.findOne({ slug: this.slug, _id: { $ne: this._id } })) {
      this.slug = `${baseSlug}-${counter}`;
      counter++;
    }
  }
  next();
});

newsSchema.methods.incrementViews = function () {
  this.views += 1;
  return this.save();
};

newsSchema.methods.approve = function (editorId) {
  this.status = 'published';
  this.approvedBy = editorId;
  this.approvedAt = new Date();
  this.publishingDate = new Date();
  return this.save();
};

newsSchema.methods.reject = function (editorId, reason) {
  this.status = 'rejected';
  this.rejectedBy = editorId;
  this.rejectedAt = new Date();
  this.rejectionReason = reason;
  return this.save();
};

newsSchema.methods.enable = function (moderatorId) {
  this.isActive = true;
  return this.save();
};

newsSchema.methods.disable = function (moderatorId) {
  this.isActive = false;
  return this.save();
};

newsSchema.index({ status: 1, publishingDate: -1 });
newsSchema.index({ category: 1, status: 1 });
newsSchema.index({ 'geotag.district': 1, status: 1 });
newsSchema.index({ 'geotag.state': 1, status: 1 });
newsSchema.index({ tags: 1 });
newsSchema.index({ accessType: 1, status: 1 });
newsSchema.index({ featured: 1, status: 1, publishingDate: -1 });
newsSchema.index({ trending: 1, status: 1, publishingDate: -1 });
newsSchema.index({ breaking: 1, status: 1, publishingDate: -1 });
newsSchema.index({ sponsored: 1, status: 1, publishingDate: -1 });
newsSchema.index({ reporter: 1, status: 1, createdAt: -1 });
newsSchema.index({
  title: 'text',
  description: 'text',
  'content.data': 'text',
  tags: 'text'
}, {
  weights: {
    title: 10,
    tags: 5,
    'content.data': 3,
    description: 1
  },
  default_language: 'none',  // Use universal language support instead of specific languages
  language_override: 'none'  // Disable language override to prevent "unsupported language" errors
});

// Note: _id index is automatically created by MongoDB, no need to explicitly define it

newsSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('News', newsSchema);