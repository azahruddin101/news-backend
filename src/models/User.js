const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxLength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minLength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: {
      values: ['USER', 'REPORTER', 'EDITOR', 'MODERATOR', 'ADMIN'],
      message: 'Role must be one of: USER, REPORTER, EDITOR, MODERATOR, ADMIN'
    },
    default: 'USER'
  },
  status: {
    type: String,
    enum: {
      values: ['active', 'pending', 'disabled'],
      message: 'Status must be one of: active, pending, disabled'
    },
    default: function () {
      return this.role === 'USER' ? 'active' : 'pending';
    }
  },
  phone: {
    type: String,
    trim: true,
    match: [/^\+?[\d\s\-\(\)]+$/, 'Please enter a valid phone number']
  },
  bio: {
    type: String,
    maxLength: [500, 'Bio cannot exceed 500 characters']
  },
  profileImage: {
    type: String
  },
  lastLogin: {
    type: Date
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date
  },
  passwordChangedAt: {
    type: Date,
    default: Date.now
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String
  },
  passwordResetToken: {
    type: String
  },
  passwordResetExpires: {
    type: Date
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  disabledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  disabledAt: {
    type: Date
  },
  statusChangeReason: {
    type: String,
    maxLength: [200, 'Status change reason cannot exceed 200 characters']
  },

  // Subscription Management Fields
  subscriptionType: {
    type: String,
    enum: {
      values: ['guest', 'freemium', 'premium'],
      message: 'Subscription type must be one of: guest, freemium, premium'
    },
    default: function () {
      // New users with USER role get freemium, others get freemium as default
      // Premium subscription type is set when user upgrades to premium
      return 'freemium';
    }
  },
  subscription: {
    type: String,
    enum: {
      values: ['free', 'premium'],
      message: 'Subscription must be one of: free, premium'
    },
    default: 'free'
  },
  subscriptionStatus: {
    type: String,
    enum: {
      values: ['active', 'expired', 'cancelled', 'pending'],
      message: 'Subscription status must be one of: active, expired, cancelled, pending'
    },
    default: 'active'
  },
  subscriptionStartDate: {
    type: Date,
    default: Date.now
  },
  subscriptionEndDate: {
    type: Date
  },
  subscriptionExpiry: {
    type: Date
  },
  subscriptionPlan: {
    planId: {
      type: String,
      enum: ['basic', 'premium', 'premium_monthly', 'premium_yearly', 'enterprise'],
      default: 'basic'
    },
    planName: {
      type: String,
      default: 'Free Plan'
    },
    price: {
      type: Number,
      default: 0
    },
    duration: {
      type: Number, // in months
      default: 0
    },
    features: [{
      type: String
    }]
  },
  subscriptionHistory: [{
    action: {
      type: String,
      enum: ['upgrade', 'downgrade', 'cancel', 'renew', 'expire'],
      required: true
    },
    fromPlan: {
      type: String,
      required: true
    },
    toPlan: {
      type: String,
      required: true
    },
    amount: {
      type: Number,
      default: 0
    },
    paymentId: {
      type: String
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    reason: {
      type: String,
      maxLength: [200, 'Reason cannot exceed 200 characters']
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],

  // Content Access Control for Guest Users
  contentViewLimits: {
    dailyViews: {
      type: Number,
      default: 0
    },
    lastResetDate: {
      type: Date,
      default: Date.now
    },
    maxDailyViews: {
      type: Number,
      default: function () {
        switch (this.subscriptionType) {
          case 'guest': return 3;
          case 'freemium': return 20;
          case 'premium': return -1; // unlimited
          default: return 3;
        }
      }
    },
    viewHistory: [{
      contentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'News'
      },
      category: {
        type: String
      },
      viewedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },

  // Premium Features Access
  premiumFeatures: {
    adFreeExperience: {
      type: Boolean,
      default: function () {
        return this.subscription === 'premium';
      }
    },
    offlineReading: {
      type: Boolean,
      default: function () {
        return this.subscription === 'premium';
      }
    },
    exclusiveContent: {
      type: Boolean,
      default: function () {
        return this.subscription === 'premium';
      }
    },
    prioritySupport: {
      type: Boolean,
      default: function () {
        return this.subscription === 'premium';
      }
    }
  },

  // Billing Information (for future payment gateway integration)
  billingInfo: {
    customerId: {
      type: String // For payment gateway customer ID
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'upi', 'netbanking', 'wallet'],
      default: 'card'
    },
    billingAddress: {
      street: String,
      city: String,
      state: String,
      postalCode: String,
      country: {
        type: String,
        default: 'India'
      }
    },
    taxInfo: {
      gstNumber: String,
      panNumber: String
    }
  },
  lastLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [lng, lat]
      index: '2dsphere'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

userSchema.virtual('isLocked').get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

userSchema.virtual('isActive').get(function () {
  return this.status === 'active' && !this.isLocked;
});

// Subscription-related virtual properties
userSchema.virtual('isPremium').get(function () {
  return this.subscription === 'premium' && this.subscriptionStatus === 'active' &&
    (!this.subscriptionExpiry || this.subscriptionExpiry > new Date());
});

userSchema.virtual('isSubscriptionExpired').get(function () {
  return this.subscriptionExpiry && this.subscriptionExpiry <= new Date();
});

userSchema.virtual('subscriptionDaysRemaining').get(function () {
  if (!this.subscriptionExpiry) return -1; // unlimited or no expiry
  try {
    const now = new Date();
    const expiry = new Date(this.subscriptionExpiry);

    // Handle invalid dates
    if (isNaN(expiry.getTime())) return -1;

    const diffTime = expiry - now;
    return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  } catch (error) {
    console.warn('Error calculating subscription days remaining:', error);
    return -1;
  }
});

userSchema.virtual('canAccessPremiumContent').get(function () {
  return this.isPremium;
});

userSchema.virtual('dailyViewsRemaining').get(function () {
  if (this.subscription === 'premium') return -1; // unlimited
  return Math.max(0, this.contentViewLimits.maxDailyViews - this.contentViewLimits.dailyViews);
});

userSchema.virtual('subscriptionDisplayName').get(function () {
  switch (this.subscriptionType) {
    case 'guest': return 'Guest User';
    case 'freemium': return 'Free User';
    case 'premium': return 'Premium User';
    default: return 'Unknown';
  }
});

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  this.password = await bcrypt.hash(this.password, 12);
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

userSchema.methods.correctPassword = async function (candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

userSchema.methods.incLoginAttempts = function () {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { loginAttempts: 1, lockUntil: 1 }
    });
  }
  const updates = { $inc: { loginAttempts: 1 } };
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = {
      lockUntil: Date.now() + 2 * 60 * 60 * 1000
    };
  }
  return this.updateOne(updates);
};

userSchema.methods.createPasswordResetToken = function () {
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  this.passwordResetExpires = Date.now() + 15 * 60 * 1000; // 15 minutes

  return resetToken;
};

userSchema.methods.verifyPasswordResetToken = function (token) {
  const crypto = require('crypto');
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  return this.passwordResetToken === hashedToken && this.passwordResetExpires > Date.now();
};

userSchema.methods.clearPasswordResetToken = function () {
  this.passwordResetToken = undefined;
  this.passwordResetExpires = undefined;
};

// Subscription-related methods
userSchema.methods.upgradeToPremium = function (planDetails, processedBy) {
  const oldPlan = this.subscription;

  this.subscription = 'premium';
  this.subscriptionType = 'premium';
  this.subscriptionStatus = 'active';
  this.subscriptionStartDate = new Date();
  this.subscriptionEndDate = new Date(Date.now() + (planDetails.duration * 30 * 24 * 60 * 60 * 1000)); // duration in months
  this.subscriptionExpiry = this.subscriptionEndDate;

  // Update subscription plan
  this.subscriptionPlan = {
    planId: planDetails.planId || 'premium',
    planName: planDetails.planName || 'Premium Plan',
    price: planDetails.price || 0,
    duration: planDetails.duration || 12,
    features: planDetails.features || ['Ad-free experience', 'Exclusive content', 'Offline reading']
  };

  // Update premium features
  this.premiumFeatures = {
    adFreeExperience: true,
    offlineReading: true,
    exclusiveContent: true,
    prioritySupport: true
  };

  // Add to subscription history
  this.subscriptionHistory.push({
    action: 'upgrade',
    fromPlan: oldPlan,
    toPlan: 'premium',
    amount: planDetails.price || 0,
    paymentId: planDetails.paymentId,
    reason: 'User upgraded to premium plan',
    processedBy: processedBy
  });

  return this.save();
};

userSchema.methods.downgradeToFree = function (reason, processedBy) {
  const oldPlan = this.subscription;

  this.subscription = 'free';
  this.subscriptionType = 'freemium';
  this.subscriptionStatus = 'active';
  this.subscriptionExpiry = undefined;

  // Update subscription plan
  this.subscriptionPlan = {
    planId: 'basic',
    planName: 'Free Plan',
    price: 0,
    duration: 0,
    features: ['Limited content access', 'Basic features']
  };

  // Update premium features
  this.premiumFeatures = {
    adFreeExperience: false,
    offlineReading: false,
    exclusiveContent: false,
    prioritySupport: false
  };

  // Add to subscription history
  this.subscriptionHistory.push({
    action: 'downgrade',
    fromPlan: oldPlan,
    toPlan: 'free',
    amount: 0,
    reason: reason || 'Subscription downgraded',
    processedBy: processedBy
  });

  return this.save();
};

userSchema.methods.cancelSubscription = function (reason, processedBy) {
  const oldPlan = this.subscription;

  this.subscriptionStatus = 'cancelled';

  // Add to subscription history
  this.subscriptionHistory.push({
    action: 'cancel',
    fromPlan: oldPlan,
    toPlan: oldPlan, // stays same but cancelled
    amount: 0,
    reason: reason || 'Subscription cancelled by user',
    processedBy: processedBy
  });

  return this.save();
};

userSchema.methods.renewSubscription = function (planDetails, processedBy) {
  const oldPlan = this.subscription;

  this.subscriptionStatus = 'active';
  this.subscriptionStartDate = new Date();
  this.subscriptionEndDate = new Date(Date.now() + (planDetails.duration * 30 * 24 * 60 * 60 * 1000));
  this.subscriptionExpiry = this.subscriptionEndDate;

  // Update subscription plan
  this.subscriptionPlan.price = planDetails.price || this.subscriptionPlan.price;
  this.subscriptionPlan.duration = planDetails.duration || this.subscriptionPlan.duration;

  // Add to subscription history
  this.subscriptionHistory.push({
    action: 'renew',
    fromPlan: oldPlan,
    toPlan: this.subscription,
    amount: planDetails.price || 0,
    paymentId: planDetails.paymentId,
    reason: 'Subscription renewed',
    processedBy: processedBy
  });

  return this.save();
};

userSchema.methods.incrementDailyViews = function () {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Reset daily views if it's a new day
  if (this.contentViewLimits.lastResetDate < today) {
    this.contentViewLimits.dailyViews = 0;
    this.contentViewLimits.lastResetDate = today;
  }

  this.contentViewLimits.dailyViews += 1;
  return this.save();
};

userSchema.methods.canViewContent = function () {
  if (this.subscription === 'premium') return true;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Reset daily views if it's a new day
  if (this.contentViewLimits.lastResetDate < today) {
    return true; // New day, can view content
  }

  return this.contentViewLimits.dailyViews < this.contentViewLimits.maxDailyViews;
};

userSchema.methods.addToViewHistory = function (contentId, category) {
  this.contentViewLimits.viewHistory.push({
    contentId: contentId,
    category: category,
    viewedAt: new Date()
  });

  // Keep only last 100 views to prevent unlimited growth
  if (this.contentViewLimits.viewHistory.length > 100) {
    this.contentViewLimits.viewHistory = this.contentViewLimits.viewHistory.slice(-100);
  }

  return this.save();
};


// Pre-save middleware to handle subscription expiry
userSchema.pre('save', function (next) {
  // Auto-expire subscription if past expiry date
  if (this.subscriptionExpiry && this.subscriptionExpiry <= new Date() && this.subscriptionStatus === 'active') {
    this.subscriptionStatus = 'expired';
    this.subscription = 'free';
    this.subscriptionType = 'freemium';

    // Update premium features
    this.premiumFeatures = {
      adFreeExperience: false,
      offlineReading: false,
      exclusiveContent: false,
      prioritySupport: false
    };

    // Add to subscription history
    this.subscriptionHistory.push({
      action: 'expire',
      fromPlan: 'premium',
      toPlan: 'free',
      amount: 0,
      reason: 'Subscription expired automatically',
      timestamp: new Date()
    });
  }

  next();
});

// Compound indexes for subscription queries
userSchema.index({ role: 1, status: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ subscription: 1, subscriptionStatus: 1 });
userSchema.index({ subscriptionType: 1, subscriptionStatus: 1 });
userSchema.index({ subscriptionExpiry: 1 });
userSchema.index({ 'subscriptionHistory.timestamp': -1 });
userSchema.index({ 'contentViewLimits.lastResetDate': 1 });
userSchema.index({ email: 1, subscription: 1 }); // For user lookup with subscription info

module.exports = mongoose.model('User', userSchema);