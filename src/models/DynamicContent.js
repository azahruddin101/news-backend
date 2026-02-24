const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

/**
 * Dynamic Content Schema
 * Unified model for managing dynamic frontend content:
 * - partner_logos: Logo items displayed at bottom (Zee5, GooglePlay, etc.)
 * - top_ticker: Scrolling text at header
 * - bottom_ticker: News ticker/reporter info at bottom
 */
const dynamicContentSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: {
      values: ['partner_logos', 'top_ticker', 'bottom_ticker'],
      message: 'Type must be one of: partner_logos, top_ticker, bottom_ticker'
    },
    required: [true, 'Content type is required'],
    index: true
  },
  
  /**
   * Content object structure varies by type:
   * 
   * partner_logos:
   * {
   *   name: String (required) - Display name
   *   imageUrl: String (optional) - Logo image URL
   *   link: String (optional) - Click destination URL
   * }
   * 
   * top_ticker:
   * {
   *   text: String (required) - Ticker text
   *   icon: String (optional) - Emoji or icon
   *   backgroundColor: String (optional) - Hex color
   *   textColor: String (optional) - Hex color
   * }
   * 
   * bottom_ticker:
   * {
   *   text: String (required) - Main ticker text
   *   reporterName: String (optional) - Reporter name
   *   reporterLabel: String (optional) - Label like "संवाददाता"
   * }
   */
  content: {
    type: mongoose.Schema.Types.Mixed,
    required: [true, 'Content is required']
  },
  
  displayOrder: {
    type: Number,
    default: 0,
    index: true
  },
  
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for efficient queries
dynamicContentSchema.index({ type: 1, isActive: 1, displayOrder: 1 });
dynamicContentSchema.index({ type: 1, displayOrder: 1 });

// Static method to get active items by type
dynamicContentSchema.statics.getActiveByType = function(type) {
  return this.find({ type, isActive: true })
    .sort({ displayOrder: 1 })
    .select('-createdBy -updatedBy -__v');
};

// Static method to get all items by type (including inactive)
dynamicContentSchema.statics.getAllByType = function(type) {
  return this.find({ type })
    .sort({ displayOrder: 1 })
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');
};

// Validate content structure based on type
dynamicContentSchema.pre('save', function(next) {
  const content = this.content;
  
  if (!content || typeof content !== 'object') {
    return next(new Error('Content must be an object'));
  }
  
  switch (this.type) {
    case 'partner_logos':
      if (!content.name || typeof content.name !== 'string') {
        return next(new Error('Partner logo content must include a name'));
      }
      break;
      
    case 'top_ticker':
      if (!content.text || typeof content.text !== 'string') {
        return next(new Error('Top ticker content must include text'));
      }
      break;
      
    case 'bottom_ticker':
      if (!content.text || typeof content.text !== 'string') {
        return next(new Error('Bottom ticker content must include text'));
      }
      break;
  }
  
  next();
});

dynamicContentSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('DynamicContent', dynamicContentSchema);
