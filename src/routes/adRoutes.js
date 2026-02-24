const express = require('express');
const router = express.Router();
const adController = require('../controllers/adController');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { advertisementMediaUpload } = require('../middleware/upload');
const { adsLimiter } = require('../middleware/rateLimiter');

/**
 * @route   POST /api/ads/capture-location
 * @desc    Capture user location (Logic only, no persistent storage)
 * @access  Public
 */
router.post('/capture-location', adsLimiter, optionalAuth, adController.captureUserLocation);

/**
 * @route   GET /api/ads/near
 * @desc    Get ads near location within radius
 * @access  Public
 */
router.get('/near', adsLimiter, optionalAuth, adController.getNearAds);

/**
 * All routes below require authentication
 */
router.use(authenticate);

/**
 * @route   POST /api/ads/calculate-price
 * @desc    Calculate ad price before submission
 * @access  Private
 */
router.post('/calculate-price', adController.getPrice);

/**
 * @route   POST /api/ads
 * @desc    Create new ad
 * @access  Private
 */
router.post('/', advertisementMediaUpload, adController.createAd);

/**
 * @route   GET /api/ads/my-ads
 * @desc    Get current user's ads
 * @access  Private
 */
router.get('/my-ads', adController.getMyAds);

/**
 * @route   PATCH /api/ads/:id
 * @desc    Edit ad (Pending only)
 * @access  Private
 */
router.patch('/:id', advertisementMediaUpload, adController.editAd);

/**
 * @route   DELETE /api/ads/:id
 * @desc    Cancel/Delete ad
 * @access  Private
 */
router.delete('/:id', adController.cancelAd);

/**
 * Admin routes below require ADMIN role
 */
router.use(authorize('ADMIN'));

/**
 * @route   GET /api/ads/admin/all
 * @desc    Get all ads with filters (Admin)
 * @access  Private (Admin)
 */
router.get('/admin/all', adController.getAllAdsAdmin);

/**
 * @route   PATCH /api/ads/:id/moderate
 * @desc    Moderate ad (Approve/Reject/Disable)
 * @access  Private (Admin)
 */
router.patch('/:id/moderate', adController.moderateAd);

module.exports = router;
