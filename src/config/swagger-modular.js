/**
 * Modular Swagger Configuration
 * 
 * This file combines all modular swagger components into a single configuration.
 * All components (schemas and paths) are now fully modularized.
 * 
 * Structure:
 * - config/swagger/base.js - Core API info, servers, security
 * - config/swagger/schemas/ - All schema definitions split by domain
 * - config/swagger/paths/ - All path definitions split by domain
 */

const swaggerJSDoc = require("swagger-jsdoc");
const path = require('path');
const baseConfig = require("./swagger/base");
const schemas = require("./swagger/schemas");
const modularPaths = require("./swagger/paths");

const options = {
  definition: {
    ...baseConfig,
    components: {
      ...baseConfig.components,
      schemas: schemas,
      responses: {
        ...baseConfig.components.responses,
      },
    },
    paths: {
      // All paths are now fully modularized
      ...modularPaths,
    },
  },
  apis: [
    // Still scan for JSDoc comments in case there are any
    path.join(__dirname, "../routes/*.js"),
    path.join(__dirname, "../controllers/*.js"),
  ],
};

// Generate the swagger specification
const specs = swaggerJSDoc(options);

// // Add metadata about the fully modular structure
// specs.info.description = `${specs.info.description}

// ## ✅ Fully Modular Documentation Structure

// This API documentation is now completely organized using a modular structure for maximum maintainability:

// ### 📋 Schemas (Fully Modularized)
// - **User Schemas**: Authentication, user management, and profile-related schemas
// - **News Schemas**: News articles, submission, media, geolocation, SEO schemas  
// - **Category Schemas**: Category management and analytics schemas
// - **Common Schemas**: Shared response patterns, errors, pagination schemas

// ### 🛣️ Paths (Fully Modularized)
// - **Authentication Paths**: Login, registration, password management (10 endpoints)
// - **News Management Paths**: CRUD, approval workflow, search, metrics (13 endpoints)
// - **Category Paths**: Category management, search, statistics (8 endpoints)
// - **Admin Paths**: User management, dashboard statistics (9 endpoints)
// - **Health Paths**: System health and status monitoring (2 endpoints)

// ### 🎯 Benefits Achieved
// - ✅ **Maintainable**: Each domain has its own dedicated files
// - ✅ **Organized**: Clear separation of concerns by functionality
// - ✅ **Scalable**: Easy to add new domains without bloating any single file
// - ✅ **Consistent**: Shared patterns and standardized responses
// - ✅ **Team-Friendly**: Multiple developers can work on different modules simultaneously

// ### 📁 Complete File Structure
// \`\`\`
// config/swagger/
// ├── base.js                    # Core API configuration & security
// ├── swagger-modular.js         # Main entry point (this file)
// ├── schemas/
// │   ├── index.js              # Schema aggregator
// │   ├── user.js               # User & auth schemas
// │   ├── news.js               # News & media schemas
// │   ├── category.js           # Category management schemas
// │   └── common.js             # Shared response patterns
// └── paths/
//     ├── index.js              # Path aggregator
//     ├── auth.js               # Authentication endpoints
//     ├── news.js               # News management endpoints
//     ├── category.js           # Category management endpoints
//     ├── admin.js              # Administrative endpoints
//     └── health.js             # Health check endpoints
// \`\`\`

// **Total API Coverage**: 42+ endpoints across 5 functional domains, all fully documented and modularized.
// `;

module.exports = specs;