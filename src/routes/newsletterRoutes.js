const express = require('express');
const router = express.Router();
const newsletterController = require('../controllers/newsletterController');
const { authenticate, canManageAccounts } = require('../middleware/auth');
const { registerLimiter, strictLimiter } = require('../middleware/rateLimiter');
const { validate, subscribeSchema, unsubscribeSchema } = require('../validators/newsletterValidation');

/**
 * @swagger
 * /api/newsletter/subscribe:
 *   post:
 *     summary: Subscribe to newsletter
 *     tags: [Newsletter]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address to subscribe
 *               source:
 *                 type: string
 *                 enum: [website, mobile_app, admin, import]
 *                 default: website
 *                 description: Source of subscription
 *               preferences:
 *                 type: object
 *                 properties:
 *                   frequency:
 *                     type: string
 *                     enum: [daily, weekly, monthly]
 *                     default: weekly
 *                     description: Newsletter frequency preference
 *                   categories:
 *                     type: array
 *                     items:
 *                       type: string
 *                     description: Array of category IDs for targeted newsletters
 *             example:
 *               email: "user@example.com"
 *               source: "website"
 *               preferences:
 *                 frequency: "weekly"
 *     responses:
 *       201:
 *         description: Successfully subscribed to newsletter
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Successfully subscribed to newsletter!"
 *                 data:
 *                   type: object
 *                   properties:
 *                     email:
 *                       type: string
 *                     subscribedAt:
 *                       type: string
 *                       format: date-time
 *                     isActive:
 *                       type: boolean
 *                     preferences:
 *                       type: object
 *       400:
 *         description: Invalid email format
 *       409:
 *         description: Email already subscribed
 *       429:
 *         description: Too many subscription attempts
 *       500:
 *         description: Server error
 */
router.post('/subscribe', 
  registerLimiter, // Use same rate limiting as registration (3 per hour)
  validate(subscribeSchema), 
  newsletterController.subscribe
);

/**
 * @swagger
 * /api/newsletter/unsubscribe:
 *   post:
 *     summary: Unsubscribe from newsletter
 *     tags: [Newsletter]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address to unsubscribe
 *             example:
 *               email: "user@example.com"
 *     responses:
 *       200:
 *         description: Successfully unsubscribed from newsletter
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Successfully unsubscribed from newsletter"
 *                 data:
 *                   type: object
 *                   properties:
 *                     email:
 *                       type: string
 *                     unsubscribedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Invalid email format
 *       404:
 *         description: Email not found in subscribers
 *       500:
 *         description: Server error
 */
router.post('/unsubscribe', 
  strictLimiter, // More restrictive rate limiting for unsubscribe
  validate(unsubscribeSchema), 
  newsletterController.unsubscribe
);

/**
 * @swagger
 * /api/newsletter/subscriptions:
 *   get:
 *     summary: Get newsletter subscriptions (Admin only)
 *     tags: [Newsletter]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of subscriptions per page
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *       - in: query
 *         name: source
 *         schema:
 *           type: string
 *           enum: [website, mobile_app, admin, import]
 *         description: Filter by subscription source
 *     responses:
 *       200:
 *         description: Newsletter subscriptions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     subscriptions:
 *                       type: array
 *                       items:
 *                         type: object
 *                     pagination:
 *                       type: object
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Admin role required
 */
router.get('/subscriptions', 
  authenticate, 
  canManageAccounts, 
  newsletterController.getSubscriptions
);

/**
 * @swagger
 * /api/newsletter/stats:
 *   get:
 *     summary: Get newsletter statistics (Admin only)
 *     tags: [Newsletter]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Newsletter statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     overview:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                         active:
 *                           type: integer
 *                         inactive:
 *                           type: integer
 *                         todayNew:
 *                           type: integer
 *                         weeklyNew:
 *                           type: integer
 *                     bySource:
 *                       type: array
 *                       items:
 *                         type: object
 *                     byFrequency:
 *                       type: array
 *                       items:
 *                         type: object
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Admin role required
 */
router.get('/stats', 
  authenticate, 
  canManageAccounts, 
  newsletterController.getStats
);

module.exports = router;