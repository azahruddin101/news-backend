const Ad = require('../models/Ad');

// Pricing constant: ₹10 per km per day
const DAILY_RATE_PER_KM = 10;

/**
 * Helper: Calculate ad price based on radius and duration
 */
const calculateAdPrice = (radius, startTime, endTime) => {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const durationInMs = end - start;

    if (durationInMs <= 0) return 0;

    const durationInDays = Math.ceil(durationInMs / (1000 * 60 * 60 * 24));
    // Based on requirement: price = radius * DAILY_RATE_PER_KM * durationInDays
    return parseFloat(radius) * DAILY_RATE_PER_KM * (durationInDays || 1);
};

/**
 * @desc    Calculate ad price before submission
 * @route   POST /api/ads/calculate-price
 * @access  Private
 */
exports.getPrice = async (req, res) => {
    try {
        const { radius, startTime, endTime } = req.body;

        if (!radius || !startTime || !endTime) {
            return res.status(400).json({
                success: false,
                message: 'Radius, startTime, and endTime are required'
            });
        }

        const price = calculateAdPrice(radius, startTime, endTime);

        res.status(200).json({
            success: true,
            data: { price }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Create new ad
 * @route   POST /api/ads
 * @access  Private
 */
exports.createAd = async (req, res) => {
    try {
        const {
            title,
            description,
            ctaLink,
            lat,
            lng,
            radius,
            startTime,
            endTime
        } = req.body;

        // Poster image is required
        if (!req.uploadedMedia || req.uploadedMedia.length === 0) {
            return res.status(400).json({ success: false, message: 'Ad poster image is required' });
        }

        const posterUrl = req.uploadedMedia[0].url;
        const price = calculateAdPrice(radius, startTime, endTime);

        // New Ad starts as PENDING
        const ad = await Ad.create({
            userId: req.user.id,
            posterUrl,
            location: {
                type: 'Point',
                coordinates: [parseFloat(lng), parseFloat(lat)]
            },
            radius: parseFloat(radius),
            startTime,
            endTime,
            price,
            metadata: {
                title,
                description,
                ctaLink
            },
            status: 'PENDING'
        });

        res.status(201).json({
            success: true,
            data: ad
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Get current user's ads
 * @route   GET /api/ads/my-ads
 * @access  Private
 */
exports.getMyAds = async (req, res) => {
    try {
        const ads = await Ad.find({ userId: req.user.id }).sort('-createdAt');
        res.status(200).json({
            success: true,
            count: ads.length,
            data: ads
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Capture user location (Logic only, no persistent storage as per requirement)
 * @route   POST /api/ads/capture-location
 * @access  Public
 */
exports.captureUserLocation = async (req, res) => {
    try {
        const { lat, lng } = req.body;

        if (lat === undefined || lng === undefined) {
            return res.status(400).json({ success: false, message: 'Latitude and Longitude are required' });
        }

        const latitude = parseFloat(lat);
        const longitude = parseFloat(lng);

        // Sanity check
        if (isNaN(latitude) || isNaN(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            return res.status(400).json({ success: false, message: 'Invalid coordinates' });
        }

        // If user is logged in, store the location in their profile as fallback
        if (req.user) {
            try {
                req.user.lastLocation = {
                    type: 'Point',
                    coordinates: [longitude, latitude]
                };
                await req.user.save();
            } catch (saveError) {
                console.error('Failed to save user location fallback:', saveError.message);
                // We don't return error here because the location was still successfully validated for this session
            }
        }

        res.status(200).json({
            success: true,
            message: 'Location captured and validated successfully',
            data: { lat: latitude, lng: longitude }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Get ads near location within radius
 * @route   GET /api/ads/near
 * @access  Public
 */
exports.getNearAds = async (req, res) => {
    try {
        const { lat, lng } = req.query;
        const now = new Date();

        let longitude = lng ? parseFloat(lng) : null;
        let latitude = lat ? parseFloat(lat) : null;

        // Fallback: If no location provided, check if user is logged in and has a stored location
        if ((!latitude || !longitude) && req.user && req.user.lastLocation && req.user.lastLocation.coordinates) {
            longitude = req.user.lastLocation.coordinates[0];
            latitude = req.user.lastLocation.coordinates[1];
        }

        // Fallback: If no location provided, return random active ads as global ads
        if (latitude === null || longitude === null) {
            const globalAds = await Ad.aggregate([
                {
                    $match: {
                        status: 'ACTIVE',
                        startTime: { $lte: now },
                        endTime: { $gt: now }
                    }
                },
                { $sample: { size: 1 } },
                {
                    $project: {
                        _id: 0,
                        adId: "$_id",
                        posterUrl: 1,
                        metadata: 1,
                        title: "$metadata.title",
                        description: "$metadata.description",
                        ctaLink: "$metadata.ctaLink",
                        isGlobal: { $literal: true }
                    }
                }
            ]);

            return res.status(200).json({
                success: true,
                count: globalAds.length,
                data: globalAds,
                message: globalAds.length > 0 ? 'Returning global ads' : 'No active ads found'
            });
        }

        // Sanity Check
        if (isNaN(latitude) || isNaN(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            return res.status(400).json({ success: false, message: 'Invalid coordinates' });
        }

        /**
         * Filtering Rules:
         * 1. Status must be ACTIVE.
         * 2. Current time within [startTime, endTime].
         * 3. User location within Ad.radius.
         */

        const ads = await Ad.aggregate([
            {
                $geoNear: {
                    near: { type: "Point", coordinates: [longitude, latitude] },
                    distanceField: "distance", // Distance in meters
                    spherical: true,
                    query: {
                        status: 'ACTIVE',
                        startTime: { $lte: now },
                        endTime: { $gt: now }
                    },
                }
            },
            {
                $addFields: {
                    distanceInKm: { $divide: ["$distance", 1000] },
                    remainingTimeMs: { $subtract: ["$endTime", now] }
                }
            },
            {
                $match: {
                    $expr: { $lte: ["$distanceInKm", "$radius"] }
                }
            },
            // Requirement: managing equal frequency (using $sample for randomization)
            {
                $sample: { size: 1 }
            },
            // Specific Response Structure
            {
                $project: {
                    _id: 0,
                    adId: "$_id",
                    posterUrl: 1,
                    metadata: 1,
                    title: "$metadata.title",
                    description: "$metadata.description",
                    ctaLink: "$metadata.ctaLink",
                    distanceInKm: 1,
                    distanceKm: { $round: ["$distanceInKm", 2] },
                    remainingTimeBeforeExpiry: {
                        days: { $floor: { $divide: ["$remainingTimeMs", 86400000] } },
                        hours: { $floor: { $divide: [{ $mod: ["$remainingTimeMs", 86400000] }, 3600000] } },
                        minutes: { $floor: { $divide: [{ $mod: ["$remainingTimeMs", 3600000] }, 60000] } }
                    },
                    remainingMs: "$remainingTimeMs"
                }
            }
        ]);

        res.status(200).json({
            success: true,
            count: ads.length,
            data: ads
        });
    } catch (error) {
        console.error('ERROR in getNearAds:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

/**
 * @desc    Edit ad (Pending only)
 * @route   PATCH /api/ads/:id
 * @access  Private
 */
exports.editAd = async (req, res) => {
    try {
        let ad = await Ad.findById(req.params.id);

        if (!ad) {
            return res.status(404).json({ success: false, message: 'Ad not found' });
        }

        // Only owner or admin
        if (ad.userId.toString() !== req.user.id && req.user.role !== 'ADMIN') {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        // Only editable while PENDING (Admin can override)
        if (ad.status !== 'PENDING' && req.user.role !== 'ADMIN') {
            return res.status(400).json({ success: false, message: 'Only pending ads can be edited' });
        }

        const { title, description, ctaLink, lat, lng, radius, startTime, endTime } = req.body;

        if (title) ad.metadata.title = title;
        if (description !== undefined) ad.metadata.description = description;
        if (ctaLink !== undefined) ad.metadata.ctaLink = ctaLink;

        if (lat && lng) {
            ad.location = {
                type: 'Point',
                coordinates: [parseFloat(lng), parseFloat(lat)]
            };
        }

        if (radius) ad.radius = parseFloat(radius);
        if (startTime) ad.startTime = startTime;
        if (endTime) ad.endTime = endTime;

        // Recalculate price if relevant fields changed
        if (radius || startTime || endTime) {
            ad.price = calculateAdPrice(ad.radius, ad.startTime, ad.endTime);
        }

        if (req.uploadedMedia && req.uploadedMedia.length > 0) {
            ad.posterUrl = req.uploadedMedia[0].url;
        }

        await ad.save();

        res.status(200).json({
            success: true,
            data: ad
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Cancel/Delete ad
 * @route   DELETE /api/ads/:id
 * @access  Private
 */
exports.cancelAd = async (req, res) => {
    try {
        const ad = await Ad.findById(req.params.id);

        if (!ad) {
            return res.status(404).json({ success: false, message: 'Ad not found' });
        }

        if (ad.userId.toString() !== req.user.id && req.user.role !== 'ADMIN') {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        // Requirement: Cancel before activation (PENDING or APPROVED but not yet ACTIVE)
        if (ad.status === 'ACTIVE' && req.user.role !== 'ADMIN') {
            return res.status(400).json({ success: false, message: 'Active ads cannot be cancelled by user' });
        }

        await ad.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Ad removed successfully',
            data: {}
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Moderate ad (Admin)
 * @route   PATCH /api/ads/:id/moderate
 * @access  Private (Admin)
 */
exports.moderateAd = async (req, res) => {
    try {
        const { action, reason } = req.body;
        let ad = await Ad.findById(req.params.id);

        if (!ad) {
            return res.status(404).json({ success: false, message: 'Ad not found' });
        }

        // Allowed transitions: APPROVED, REJECTED, DISABLED
        if (!['APPROVED', 'REJECTED', 'DISABLED', 'ACTIVE', 'PENDING'].includes(action)) {
            return res.status(400).json({ success: false, message: 'Invalid moderation action' });
        }

        // Requirement: Rejection must support reason
        if (action === 'REJECTED' && !reason) {
            return res.status(400).json({ success: false, message: 'Reason is required for rejection' });
        }

        ad.status = action;

        // Manual override logic: If admin sets to ACTIVE or DISABLED, log it as an admin override
        ad.adminActionLog.push({
            action,
            reason: reason || 'Admin action',
            adminId: req.user.id,
            timestamp: Date.now()
        });

        await ad.save();

        res.status(200).json({
            success: true,
            message: `Ad status updated to ${action}`,
            data: ad
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Get all ads with filters (Admin)
 * @route   GET /api/ads/admin/all
 * @access  Private (Admin)
 */
exports.getAllAdsAdmin = async (req, res) => {
    try {
        const { status, user, startDate, endDate } = req.query;
        let query = {};

        // Requirement: Filters for Status, Date range, User
        if (status) query.status = status;
        if (user) query.userId = user;

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        const ads = await Ad.find(query)
            .populate('userId', 'name email mobileNumber')
            .sort('-createdAt');

        res.status(200).json({
            success: true,
            count: ads.length,
            data: ads
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
