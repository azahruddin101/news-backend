const express = require('express');
const router = express.Router();

const aiController = require('../controllers/aiController');
const { authenticate, authorize } = require('../middleware/auth');
const { generalLimiter } = require('../middleware/rateLimiter');
const { 
  validateAISuggestionRequest,
  validateClearAISuggestions,
  sanitizeInput,
  aiRateLimit
} = require('../validators/aiValidation');

// Apply authentication and rate limiting to all AI routes
router.use(authenticate);
router.use(authorize('EDITOR', 'MODERATOR', 'ADMIN'));
router.use(sanitizeInput);
router.use(aiRateLimit);
router.use(generalLimiter);

/**
 * @swagger
 * tags:
 *   name: AI Enhancement
 *   description: AI-powered content enhancement and editing assistance
 */

// Generate title suggestions for a news article
router.post('/news/:id/suggest-title', 
  validateAISuggestionRequest,
  aiController.suggestTitle
);

// Generate description suggestions for a news article
router.post('/news/:id/suggest-description', 
  validateAISuggestionRequest,
  aiController.suggestDescription
);

// Get current AI suggestions for a news article
router.get('/news/:id/suggestions', 
  validateAISuggestionRequest,
  aiController.getAISuggestions
);

// Clear AI suggestions for a news article
router.delete('/news/:id/suggestions', 
  validateClearAISuggestions,
  aiController.clearAISuggestions
);

// Get edit history for a news article
router.get('/news/:id/edit-history', 
  validateAISuggestionRequest,
  aiController.getEditHistory
);

// Get editor's daily AI usage statistics
router.get('/usage-stats', aiController.getUsageStats);

module.exports = router;