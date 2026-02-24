/**
 * Schema Index
 * Combines all schema modules into a single export
 */

const userSchemas = require('./user');
const newsSchemas = require('./news');
const categorySchemas = require('./category');
const commonSchemas = require('./common');
const engagementSchemas = require('./engagement');
const factCheckSchemas = require('./factcheck');
const advertisementSchemas = require('./ads');
const newsletterSchemas = require('./newsletter');

module.exports = {
  // User-related schemas  
  ...userSchemas,

  // News-related schemas
  ...newsSchemas,

  // Category-related schemas
  ...categorySchemas,

  // Common schemas
  ...commonSchemas,

  // Engagement schemas (likes and comments)
  ...engagementSchemas,

  // Fact Check schemas
  ...factCheckSchemas,

  // Advertisement schemas
  ...advertisementSchemas,

  // Newsletter schemas
  ...newsletterSchemas,
};