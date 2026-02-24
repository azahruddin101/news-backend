const mongoose = require('mongoose');

const adSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    posterUrl: {
        type: String,
        required: true
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            required: true
        },
        coordinates: {
            type: [Number], // [lng, lat]
            required: true
        }
    },
    radius: {
        type: Number,
        required: true,
        min: 0.1
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    startTime: {
        type: Date,
        required: true
    },
    endTime: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'ACTIVE', 'REJECTED', 'EXPIRED', 'DISABLED'],
        default: 'PENDING',
        index: true
    },
    metadata: {
        title: {
            type: String,
            required: true,
            trim: true,
            maxLength: 100
        },
        description: {
            type: String,
            trim: true,
            maxLength: 500
        },
        ctaLink: {
            type: String,
            trim: true
        }
    },
    adminActionLog: [{
        action: String,
        reason: String,
        adminId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }]
}, {
    timestamps: true
});

// GeoSpatial Index for location
adSchema.index({ location: '2dsphere' });

// Compound index for status and time range to optimize cron jobs and queries
adSchema.index({ status: 1, startTime: 1, endTime: 1 });

const Ad = mongoose.model('Ad', adSchema);

module.exports = Ad;
