/**
 * Paths Index
 * Combines all modularized API path definitions
 * 
 * This file imports and combines all the modularized path definitions
 * from separate files, providing a complete API documentation structure.
 */

const authPaths = require('./auth');
const newsPaths = require('./news');
const categoryPaths = require('./category');
const adminPaths = require('./admin');
const healthPaths = require('./health');
const aiPaths = require('./ai');
const statsPaths = require('./stats');
const locationPaths = require('./location');
const subscriptionPaths = require('./subscription');
const advertisementPaths = require('./ads');
const factCheckPaths = require('./factcheck');
const newsletterPaths = require('./newsletter');

module.exports = {
  // Authentication endpoints
  ...authPaths,

  // News management endpoints
  ...newsPaths,

  // Category management endpoints
  ...categoryPaths,

  // Admin management endpoints
  ...adminPaths,

  // Health check endpoints
  ...healthPaths,

  // AI functionality endpoints
  ...aiPaths,

  // Statistics endpoints
  ...statsPaths,

  // Location endpoints
  ...locationPaths,

  // Subscription management endpoints
  ...subscriptionPaths,

  // Advertisement management endpoints
  ...advertisementPaths,

  // Fact Check endpoints
  ...factCheckPaths,

  // Newsletter endpoints
  ...newsletterPaths,
};