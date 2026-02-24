const express = require('express');
const dynamicContentController = require('../controllers/dynamicContentController');
const dynamicContentValidation = require('../validators/dynamicContentValidation');
const { authenticate, authorize } = require('../middleware/auth');
const { strictLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Dynamic Content
 *   description: Dynamic content management for partner logos, tickers, etc.
 */

/**
 * @swagger
 * /api/dynamic-content/stats:
 *   get:
 *     summary: Get statistics for all content types
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Stats retrieved successfully
 */
router.get(
  '/stats',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  dynamicContentController.getStats
);

/**
 * @swagger
 * /api/dynamic-content/item/{id}:
 *   get:
 *     summary: Get single content item by ID
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Content retrieved successfully
 *       404:
 *         description: Content not found
 */
router.get(
  '/item/:id',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  dynamicContentValidation.validateId,
  dynamicContentController.getById
);

/**
 * @swagger
 * /api/dynamic-content/item/{id}:
 *   put:
 *     summary: Full update of content item
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               content:
 *                 type: object
 *               displayOrder:
 *                 type: integer
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Content updated successfully
 */
router.put(
  '/item/:id',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  strictLimiter,
  dynamicContentValidation.updateContent,
  dynamicContentController.updateContent
);

/**
 * @swagger
 * /api/dynamic-content/item/{id}:
 *   patch:
 *     summary: Partial update of content item
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               content:
 *                 type: object
 *               displayOrder:
 *                 type: integer
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Content patched successfully
 */
router.patch(
  '/item/:id',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  strictLimiter,
  dynamicContentValidation.patchContent,
  dynamicContentController.patchContent
);

/**
 * @swagger
 * /api/dynamic-content/item/{id}/toggle:
 *   patch:
 *     summary: Toggle active status of content item
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Status toggled successfully
 */
router.patch(
  '/item/:id/toggle',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  strictLimiter,
  dynamicContentValidation.validateId,
  dynamicContentController.toggleStatus
);

/**
 * @swagger
 * /api/dynamic-content/item/{id}:
 *   delete:
 *     summary: Delete content item
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Content deleted successfully
 */
router.delete(
  '/item/:id',
  authenticate,
  authorize('ADMIN'),
  strictLimiter,
  dynamicContentValidation.validateId,
  dynamicContentController.deleteContent
);

// ===========================================
// Type-based routes
// ===========================================

/**
 * @swagger
 * /api/dynamic-content/{type}:
 *   get:
 *     summary: Get active content items by type (public)
 *     tags: [Dynamic Content]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [partner_logos, top_ticker, bottom_ticker]
 *     responses:
 *       200:
 *         description: Content retrieved successfully
 */
router.get(
  '/:type',
  dynamicContentValidation.validateType,
  dynamicContentController.getActiveByType
);

/**
 * @swagger
 * /api/dynamic-content/{type}/all:
 *   get:
 *     summary: Get all content items by type (admin)
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [partner_logos, top_ticker, bottom_ticker]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: string
 *           enum: [true, false]
 *     responses:
 *       200:
 *         description: Content retrieved successfully
 */
router.get(
  '/:type/all',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  dynamicContentValidation.getAllByType,
  dynamicContentController.getAllByType
);

/**
 * @swagger
 * /api/dynamic-content/{type}:
 *   post:
 *     summary: Create new content item
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [partner_logos, top_ticker, bottom_ticker]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: object
 *               displayOrder:
 *                 type: integer
 *               isActive:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Content created successfully
 */
router.post(
  '/:type',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  strictLimiter,
  dynamicContentValidation.createContent,
  dynamicContentController.createContent
);

/**
 * @swagger
 * /api/dynamic-content/{type}/bulk:
 *   post:
 *     summary: Bulk create content items
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [partner_logos, top_ticker, bottom_ticker]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - items
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     content:
 *                       type: object
 *                     displayOrder:
 *                       type: integer
 *                     isActive:
 *                       type: boolean
 *     responses:
 *       201:
 *         description: Items created successfully
 */
router.post(
  '/:type/bulk',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  strictLimiter,
  dynamicContentValidation.bulkCreate,
  dynamicContentController.bulkCreate
);

/**
 * @swagger
 * /api/dynamic-content/{type}/reorder:
 *   put:
 *     summary: Reorder content items
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [partner_logos, top_ticker, bottom_ticker]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - items
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     displayOrder:
 *                       type: integer
 *     responses:
 *       200:
 *         description: Items reordered successfully
 */
router.put(
  '/:type/reorder',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  strictLimiter,
  dynamicContentValidation.reorderContent,
  dynamicContentController.reorderContent
);

/**
 * @swagger
 * /api/dynamic-content/{type}/replace-all:
 *   put:
 *     summary: Replace all content items of a type
 *     tags: [Dynamic Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [partner_logos, top_ticker, bottom_ticker]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - items
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     content:
 *                       type: object
 *                     displayOrder:
 *                       type: integer
 *                     isActive:
 *                       type: boolean
 *     responses:
 *       200:
 *         description: Items replaced successfully
 */
router.put(
  '/:type/replace-all',
  authenticate,
  authorize('ADMIN', 'MODERATOR'),
  strictLimiter,
  dynamicContentValidation.replaceAll,
  dynamicContentController.replaceAll
);

module.exports = router;
