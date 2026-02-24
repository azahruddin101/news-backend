# News Portal API

A comprehensive Node.js Express backend with MongoDB for a news portal application featuring user management, role-based access control, news content management, **AI-assisted editing**, premium/free content system, IP-based location tracking, and complete Swagger documentation.

## 🚀 Features

- **User Management System**

  - User registration and authentication
  - Role-based access control (USER, REPORTER, EDITOR, MODERATOR, ADMIN)
  - Account approval workflow
  - Account status management (active, pending, disabled)

- **News Content Management**

  - News article submission and approval workflow
  - **AI-powered content enhancement and editing assistance**
  - **Intelligent title and description suggestions**
  - **Editorial workflow with AI recommendations**
  - Premium/Free content classification
  - **Sponsored content management** with dedicated API endpoints
  - **Enable/disable news articles** for instant visibility control
  - Media file uploads (images and videos)
  - SEO optimization with meta tags and structured data
  - Geotag support for location-based news
  - IP-based location tracking for submissions
  - Category and tag management
  - Search functionality with full-text search
  - **User engagement system with likes and comments**
  - **Threaded comment system with nested replies (up to 3 levels)**
  - **Comment moderation and management tools**
  - **GDPR-compliant user data management**

- **Premium Content System**

  - Free and premium content access control
  - Subscription-based content filtering
  - Premium user validation
  - Complete subscription management with multiple plans

- **🤖 AI-Assisted Editing System**

  - **OpenAI-powered content enhancement** for professional news editing
  - **Intelligent title suggestions** - Generate up to 3 alternative headlines
  - **Smart description optimization** - Rewrite descriptions for clarity and SEO (<160 chars)
  - **Multi-language support** - AI assistance for Hindi, English, Punjabi, Urdu, Bengali
  - **Editorial audit trail** - Complete edit history with before/after tracking
  - **Cost controls** - Daily token limits per editor (5000 tokens/day)
  - **Security features** - PII scrubbing and input sanitization
  - **Status workflow** - SUBMITTED → AI_ENHANCING → ENHANCED → APPROVED → PUBLISHED
  - **Usage analytics** - Track AI token consumption and editor productivity

- **👍 User Engagement System**

  - **Like/Unlike System** - Users can like and unlike news articles with premium access control
  - **Real-time Like Tracking** - Instant like count updates with user-specific status tracking
  - **Threaded Comment System** - Multi-level nested comments with up to 3 levels of depth
  - **Comment Moderation** - Admin/moderator tools for comment approval, hiding, and deletion
  - **Reply System** - Users can reply to comments creating conversational threads
  - **User Engagement Analytics** - Track likes, comments, engagement rates, and trending content
  - **Premium Content Engagement** - Like and comment access control for premium articles
  - **GDPR Compliance** - Users can delete all their likes and comments for data privacy
  - **Rate Limiting** - Anti-spam protection with configurable limits (10 likes/min, 30 comments/hour)
  - **Engagement Insights** - Detailed analytics for content creators and administrators
  - **Comment Edit History** - Track comment modifications with timestamps and reasons
  - **Soft Delete System** - Comments are soft-deleted to maintain thread integrity

- **Security Features**

  - JWT authentication
  - Password hashing with bcrypt
  - Rate limiting
  - Input validation and sanitization
  - Security headers with Helmet
  - Account lockout after failed attempts
  - File upload security validation

- **Admin & Editorial Features**

  - Admin dashboard with comprehensive statistics
  - **Role-specific analytics dashboards** for reporters, editors, and moderators
  - User account management with approval workflows
  - News moderation and approval system
  - Editorial workflow management with AI integration
  - **Performance metrics and productivity tracking**
  - Approve/reject pending accounts and news
  - Enable/disable user accounts
  - **Enable/disable news articles and advertisements** for content control
  - Content analytics and reporting
  - **Real-time dashboard statistics** with timeframe filtering

- **📺 Advertisement Management System**

  - Complete advertisement creation and management workflow
  - Geographic targeting with district/state filtering
  - Budget management with daily/total spending limits
  - Campaign scheduling with start/end dates and time slots
  - Media upload support (images and videos)
  - Advertisement moderation and approval system
  - **Enable/disable advertisements** for instant content control
  - Analytics and performance tracking (impressions, clicks, CTR)
  - Revenue tracking and budget utilization
  - Business information management with GST/PAN support

- **💰 Subscription Management System**

  - Multiple subscription plans (Free, Premium Monthly, Premium Yearly, Enterprise)
  - User subscription upgrade/downgrade functionality
  - Payment processing integration support
  - Subscription analytics and reporting
  - Content access validation based on subscription level
  - Daily content view limits for free users
  - Subscription history and usage tracking
  - Admin subscription management tools

- **🔍 Fact-Check Verification System**

  - **AI-powered fact verification** with external API integration
  - **Multi-language support** for Hindi and English fact-checking
  - **News article tracking** - Link fact-checks to specific news articles with newsID
  - **Public fact-check database** with search and filtering capabilities
  - **Credibility scoring** - 0-100 scale with verification results (TRUE, FALSE, NEEDS_REVIEW, etc.)
  - **Source verification** - Multiple source validation with relevance scoring
  - **User fact-check history** - Track individual user's fact-checking requests
  - **Content moderation** - Admin/moderator approval system for public fact-checks
  - **Rate limiting** - Anti-spam protection with configurable limits
  - **Analytics and insights** - Track verification trends and credibility patterns
  - **Guest access** - Anonymous fact-checking with optional user attribution

- **Advanced Features**

  - Automatic IP geolocation for news submissions
  - SEO-friendly URLs with slug generation
  - Comprehensive logging with Winston
  - Media file management with local storage
  - Pagination and filtering
  - District-first news targeting

- **API Documentation**
  - Complete Swagger/OpenAPI documentation
  - Interactive API testing interface
  - Comprehensive endpoint documentation
  - File upload testing capabilities

## 🏗️ Project Structure

```
newsportal/
├── config/
│   ├── database.js          # MongoDB connection
│   └── swagger.js           # Enhanced Swagger configuration with news schemas
├── controllers/
│   ├── authController.js    # Authentication endpoints
│   ├── adminController.js   # Admin management endpoints
│   ├── newsController.js    # News management endpoints
│   ├── likeController.js    # Like/unlike functionality endpoints
│   ├── commentController.js # Comment system endpoints
│   ├── aiController.js      # AI enhancement endpoints
│   ├── factCheckController.js # Fact verification endpoints
│   ├── roleStatsController.js # Role-specific statistics endpoints
│   ├── subscriptionController.js # Subscription management endpoints
│   └── advertisementController.js # Advertisement management endpoints
├── middleware/
│   ├── auth.js              # Authentication & authorization
│   ├── rateLimiter.js       # Rate limiting configurations
│   ├── upload.js            # File upload handling with Multer
│   └── premiumAccess.js     # Premium content access control
├── models/
│   ├── User.js              # User schema with subscription management
│   ├── News.js              # News schema with premium/free fields and engagement counts
│   ├── Like.js              # Like schema with user-article tracking
│   ├── Comment.js           # Comment schema with threaded reply system
│   ├── FactCheck.js         # Fact-check schema with verification results and news tracking
│   └── Advertisement.js     # Advertisement schema with analytics
├── routes/
│   ├── authRoutes.js        # Authentication routes
│   ├── adminRoutes.js       # Admin routes
│   ├── newsRoutes.js        # News management routes
│   ├── aiRoutes.js          # AI enhancement routes
│   ├── factCheckRoutes.js   # Fact-check verification routes
│   ├── roleStatsRoutes.js   # Role-specific statistics routes
│   ├── subscriptionRoutes.js # Subscription management routes
│   └── advertisementRoutes.js # Advertisement management routes
├── services/
│   ├── userService.js       # User business logic
│   ├── newsService.js       # News business logic with AI workflow
│   ├── engagementService.js # Like and comment analytics with caching
│   ├── factCheckService.js  # Fact verification business logic with external API
│   ├── locationService.js   # IP geolocation functionality
│   ├── mediaService.js      # File upload and media management
│   ├── seoService.js        # SEO optimization and metadata
│   ├── roleStatsService.js  # Role-specific statistics aggregation
│   ├── subscriptionService.js # Subscription plans and management
│   ├── advertisementService.js # Advertisement business logic
│   ├── adDisplayService.js  # Advertisement display and targeting
│   └── ai/                  # AI enhancement services
│       ├── openaiClient.js  # OpenAI API wrapper with retry logic
│       ├── promptBuilder.js # AI prompt generation and parsing
│       └── aiService.js     # AI workflow coordination
├── utils/
│   ├── logger.js            # Winston logging configuration
│   └── ipLocation.js        # IP location utilities
├── validators/
│   ├── userValidation.js    # User input validation schemas
│   ├── newsValidation.js    # News input validation schemas
│   ├── engagementValidation.js # Like and comment validation schemas
│   ├── aiValidation.js      # AI enhancement validation schemas
│   ├── factCheckValidation.js # Fact-check verification validation schemas
│   ├── subscriptionValidation.js # Subscription validation schemas
│   └── advertisementValidation.js # Advertisement validation schemas
├── uploads/                 # Media file storage
│   ├── news/
│   │   ├── images/          # News images
│   │   └── videos/          # News videos
│   └── advertisements/
│       ├── images/          # Advertisement images
│       └── videos/          # Advertisement videos
├── logs/                    # Application logs (auto-created)
├── scripts/
│   ├── createAdmin.js       # Admin account creation script
│   └── addStatsIndexes.js   # Database optimization for statistics queries
├── .env                     # Environment variables
├── .gitignore
├── package.json
├── README.md
└── server.js               # Main application file
```

## 🔧 Installation & Setup

### Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account or local MongoDB installation
- Git

### Installation Steps

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd newsportal
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Setup**

   Create a `.env` file in the root directory with the following variables:

   ```env
   # Database Configuration
   MONGODB_URI=mongodb://localhost:27017/newsportal
   # or for MongoDB Atlas:
   # MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/newsportal

   # Connection Pool Settings (Optional - Optimized defaults will be used)
   # Production recommended: DB_MAX_POOL_SIZE=20, DB_MIN_POOL_SIZE=5
   # Development recommended: DB_MAX_POOL_SIZE=5, DB_MIN_POOL_SIZE=1
   DB_MAX_POOL_SIZE=5
   DB_MIN_POOL_SIZE=1
   DB_MAX_IDLE_TIME_MS=30000
   DB_SERVER_SELECTION_TIMEOUT_MS=30000
   DB_SOCKET_TIMEOUT_MS=45000
   DB_CONNECT_TIMEOUT_MS=30000

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random
   JWT_EXPIRE=30d

   # Server Configuration
   PORT=5001
   NODE_ENV=development

   # OpenAI Configuration (for AI-assisted editing)
   OPENAI_API_KEY=your-openai-api-key-here
   ```


4. **Create Admin Account**

   ```bash
   npm run create-admin
   ```

   Follow the prompts to create your first admin account.

5. **Start the server**

   ```bash
   # Development mode with auto-restart
   npm run dev

   # Production mode
   npm start
   ```

## 📚 API Documentation

Once the server is running, access the interactive API documentation at:

**Swagger UI**: http://localhost:5001/api-docs

The Swagger documentation includes:

- Complete endpoint documentation
- Request/response schemas
- Authentication requirements
- Interactive testing interface
- Example requests and responses

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### User Roles & Permissions

| Role          | Description           | Permissions                                   |
| ------------- | --------------------- | --------------------------------------------- |
| **USER**      | Regular users         | Access basic features, active by default      |
| **REPORTER**  | Content reporters     | Create and manage reports, requires approval  |
| **EDITOR**    | Content editors       | Edit and review content, requires approval    |
| **MODERATOR** | Content moderators    | Moderate content and users, requires approval |
| **ADMIN**     | System administrators | Full system access, manage all users          |

### Account Status

- **Active**: Full access to features
- **Pending**: Awaiting admin approval (REPORTER, EDITOR, MODERATOR only)
- **Disabled**: Account temporarily disabled by admin

### Password Reset Workflow

The API includes a complete password reset system **without email integration**:

1. **Forgot Password** (`POST /api/auth/forgot-password`)

   - User provides their email address
   - System generates a secure reset token (15-minute expiration)
   - **Token is returned in the API response** (normally would be sent via email)

2. **Verify Reset Token** (`POST /api/auth/verify-reset-token`) - Optional

   - Validates if a reset token is still valid
   - Returns token information and remaining time

3. **Reset Password** (`POST /api/auth/reset-password`)
   - User provides the reset token and new password
   - System validates token and updates password
   - Clears any account lockouts

**Note**: In a production environment, the reset token would be sent via email instead of returned in the API response.

## 🛠️ API Endpoints

### Authentication Endpoints

| Method | Endpoint                       | Description                   | Auth Required |
| ------ | ------------------------------ | ----------------------------- | ------------- |
| POST   | `/api/auth/register`           | Register new user             | No            |
| POST   | `/api/auth/login`              | User login                    | No            |
| POST   | `/api/auth/logout`             | User logout                   | No            |
| GET    | `/api/auth/me`                 | Get current user              | Yes           |
| GET    | `/api/auth/profile`            | Get user profile              | Yes           |
| PUT    | `/api/auth/profile`            | Update profile                | Yes           |
| PUT    | `/api/auth/change-password`    | Change password               | Yes           |
| POST   | `/api/auth/forgot-password`    | Generate password reset token | No            |
| POST   | `/api/auth/reset-password`     | Reset password with token     | No            |
| POST   | `/api/auth/verify-reset-token` | Verify reset token validity   | No            |
| DELETE | `/api/auth/delete-account`     | Delete account                | Yes           |

### Admin Endpoints

| Method | Endpoint                       | Description               | Auth Required |
| ------ | ------------------------------ | ------------------------- | ------------- |
| GET    | `/api/admin/dashboard/stats`   | Dashboard statistics      | Admin         |
| GET    | `/api/admin/users`             | Get all users (paginated) | Admin         |
| GET    | `/api/admin/users/pending`     | Get pending accounts      | Admin         |
| GET    | `/api/admin/users/:id`         | Get user by ID            | Admin         |
| POST   | `/api/admin/users/:id/approve` | Approve pending account   | Admin         |
| POST   | `/api/admin/users/:id/reject`  | Reject pending account    | Admin         |
| POST   | `/api/admin/users/:id/disable` | Disable user account      | Admin         |
| POST   | `/api/admin/users/:id/enable`  | Enable user account       | Admin         |
| DELETE | `/api/admin/users/:id`         | Delete user account       | Admin         |
| POST   | `/api/admin/create-admin`      | Create admin account      | Admin         |

### News Management Endpoints

| Method | Endpoint                       | Description                   | Auth Required |
| ------ | ------------------------------ | ----------------------------- | ------------- |
| POST   | `/api/news/submit`             | Submit news article           | Reporter+     |
| GET    | `/api/news/my-posts`           | Get my submitted articles     | Reporter+     |
| PUT    | `/api/news/:id/update`         | Update news article           | Owner/Editor+ |
| PATCH  | `/api/news/:id/field`          | Update specific field with audit | Editor+     |
| GET    | `/api/news/pending`            | Get pending articles          | Editor+       |
| POST   | `/api/news/:id/approve`        | Approve news article          | Editor+       |
| POST   | `/api/news/:id/reject`         | Reject news article           | Editor+       |
| GET    | `/api/news`                    | Get published articles        | No            |
| GET    | `/api/news/:slug`              | Get article by slug           | No*           |
| GET    | `/api/news/search`             | Search articles               | No            |
| GET    | `/api/news/premium`            | Get premium articles          | Premium User  |
| GET    | `/api/news/stats`              | Get news statistics           | Reporter+     |
| PUT    | `/api/news/:id/metrics`        | Update article metrics        | No            |
| POST   | `/api/news/:id/enable`         | Enable news article           | Moderator+    |
| POST   | `/api/news/:id/disable`        | Disable news article          | Moderator+    |
| GET    | `/api/news/:id/status`         | Get news article status       | Auth Required |
| DELETE | `/api/news/:id`                | Delete news article           | Owner/Editor+ |
| POST   | `/api/news/:id/sponsored`      | Set sponsored status          | Moderator+    |
| GET    | `/api/news/sponsored`          | Get sponsored articles        | No*           |

### 🤖 AI Enhancement Endpoints

| Method | Endpoint                           | Description                      | Auth Required |
| ------ | ---------------------------------- | -------------------------------- | ------------- |
| POST   | `/api/ai/news/:id/suggest-title`   | Generate AI title suggestions    | Editor+       |
| POST   | `/api/ai/news/:id/suggest-description` | Generate AI description suggestions | Editor+   |
| GET    | `/api/ai/news/:id/suggestions`     | Get current AI suggestions       | Editor+       |
| DELETE | `/api/ai/news/:id/suggestions`     | Clear AI suggestions             | Editor+       |
| GET    | `/api/ai/news/:id/edit-history`    | Get article edit history         | Editor+       |
| GET    | `/api/ai/usage-stats`              | Get editor's AI usage statistics | Editor+       |

### 👍 News Engagement Endpoints

#### Like System
| Method | Endpoint                           | Description                      | Auth Required |
| ------ | ---------------------------------- | -------------------------------- | ------------- |
| POST   | `/api/news/:id/like`               | Toggle like on news article     | Yes           |
| GET    | `/api/news/:id/like/status`        | Get like status for current user | Yes           |
| GET    | `/api/news/:id/likes`              | Get likes for news article      | No            |
| GET    | `/api/news/:id/likes/analytics`    | Get like analytics               | Editor+       |
| GET    | `/api/news/likes/my-likes`         | Get user's liked articles        | Yes           |
| DELETE | `/api/news/likes/my-likes`         | Remove all user's likes (GDPR)   | Yes           |

#### Comment System
| Method | Endpoint                           | Description                      | Auth Required |
| ------ | ---------------------------------- | -------------------------------- | ------------- |
| POST   | `/api/news/:id/comments`           | Create comment on news article   | Yes           |
| GET    | `/api/news/:id/comments`           | Get comments for news article    | No*           |
| POST   | `/api/news/:id/comments/:commentId/reply` | Reply to a comment       | Yes           |
| GET    | `/api/news/:id/comments/:commentId/replies` | Get replies to comment | No*       |
| PUT    | `/api/news/:id/comments/:commentId` | Update/Edit comment             | Yes           |
| DELETE | `/api/news/:id/comments/:commentId` | Delete comment                  | Yes           |
| POST   | `/api/news/:id/comments/:commentId/moderate` | Moderate comment       | Moderator+    |
| GET    | `/api/news/:id/comments/:commentId/thread` | Get comment thread      | No*           |
| GET    | `/api/news/comments/my-comments`   | Get user's comments              | Yes           |

### 💰 Subscription Management Endpoints

| Method | Endpoint                              | Description                         | Auth Required |
| ------ | ------------------------------------- | ----------------------------------- | ------------- |
| GET    | `/api/subscriptions/plans`            | Get all available subscription plans | Public       |
| GET    | `/api/subscriptions/plans/:planId`    | Get specific plan details           | Public       |
| GET    | `/api/subscriptions/validate-access`  | Validate content access             | Public       |
| GET    | `/api/subscriptions/status`           | Get user's subscription status      | Private      |
| POST   | `/api/subscriptions/upgrade`          | Upgrade user subscription           | Private      |
| POST   | `/api/subscriptions/downgrade`        | Downgrade user subscription         | Private      |
| POST   | `/api/subscriptions/cancel`           | Cancel user subscription            | Private      |
| POST   | `/api/subscriptions/renew`            | Renew user subscription             | Private      |
| GET    | `/api/subscriptions/history`          | Get subscription history            | Private      |
| GET    | `/api/subscriptions/analytics`        | Get subscription analytics          | Admin/Mod    |
| POST   | `/api/subscriptions/admin/users/:userId/upgrade` | Admin upgrade user subscription | Admin |
| POST   | `/api/subscriptions/admin/users/:userId/downgrade` | Admin downgrade user subscription | Admin |

### 📺 Advertisement Management Endpoints

| Method | Endpoint                              | Description                         | Auth Required |
| ------ | ------------------------------------- | ----------------------------------- | ------------- |
| GET    | `/api/advertisements/public`          | Get public advertisements           | Public       |
| POST   | `/api/advertisements/:id/impression`  | Record advertisement impression     | Public       |
| POST   | `/api/advertisements/:id/click`       | Record advertisement click          | Public       |
| GET    | `/api/advertisements`                 | Get user's advertisements           | Private      |
| POST   | `/api/advertisements`                 | Create new advertisement            | Private      |
| GET    | `/api/advertisements/:id`             | Get advertisement by ID             | Private      |
| PUT    | `/api/advertisements/:id`             | Update advertisement                | Private      |
| DELETE | `/api/advertisements/:id`             | Delete advertisement                | Private      |
| POST   | `/api/advertisements/:id/submit`      | Submit advertisement for review     | Private      |
| GET    | `/api/advertisements/:id/analytics`   | Get advertisement analytics         | Private      |
| GET    | `/api/advertisements/moderation/queue` | Get moderation queue               | Moderator+   |
| POST   | `/api/advertisements/:id/approve`     | Approve advertisement               | Moderator+   |
| POST   | `/api/advertisements/:id/reject`      | Reject advertisement                | Moderator+   |
| POST   | `/api/advertisements/:id/enable`      | Enable advertisement                | Moderator+   |
| POST   | `/api/advertisements/:id/disable`     | Disable advertisement               | Moderator+   |
| GET    | `/api/advertisements/categories/stats` | Get category statistics            | Moderator+   |
| GET    | `/api/advertisements/locations/stats` | Get location statistics             | Moderator+   |
| GET    | `/api/advertisements/analytics/overview` | Get overall analytics            | Admin        |

### 📊 Role-Specific Statistics Endpoints

| Method | Endpoint                       | Description                      | Auth Required |
| ------ | ------------------------------ | -------------------------------- | ------------- |
| GET    | `/api/stats/reporter`          | Get reporter dashboard stats     | Reporter+     |
| GET    | `/api/stats/editor`            | Get editor dashboard stats       | Editor+       |
| GET    | `/api/stats/moderator`         | Get moderator dashboard stats    | Moderator+    |
| GET    | `/api/stats/admin`             | Get enhanced admin stats         | Admin         |
| GET    | `/api/stats/ai-overview`       | Get AI usage overview            | Editor/Admin  |

### 🔍 Fact-Check Verification Endpoints

| Method | Endpoint                              | Description                         | Auth Required |
| ------ | ------------------------------------- | ----------------------------------- | ------------- |
| POST   | `/api/fact-check/verify`              | Submit text for fact verification   | Public*       |
| GET    | `/api/fact-check/my-checks`           | Get user's fact-check history       | Private       |
| GET    | `/api/fact-check/search`              | Search fact-checks by text          | Public        |
| GET    | `/api/fact-check/languages`           | Get supported languages             | Public        |
| GET    | `/api/fact-check/stats`               | Get fact-check statistics           | Editor+       |
| DELETE | `/api/fact-check/cleanup`             | Clean up old failed fact-checks    | Admin         |
| GET    | `/api/fact-check`                     | Get public fact-checks              | Public        |
| GET    | `/api/fact-check/:id`                 | Get specific fact-check result      | Public*       |
| POST   | `/api/fact-check/:id/moderate`        | Moderate fact-check                 | Moderator+    |
| POST   | `/api/fact-check/:id/share`           | Share fact-check (increment count)  | Public        |
| GET    | `/api/fact-check/:id/analytics`       | Get fact-check analytics            | Editor+       |
| GET    | `/api/fact-check/news/:newsId`        | Get fact-checks for news article    | Public        |
| GET    | `/api/fact-check/news/:newsId/status` | Check if news was fact-checked      | Public        |

**\* Premium articles require authentication and premium subscription**
**\* Public fact-check endpoints support optional authentication for enhanced features**

### Health Endpoints

| Method | Endpoint               | Description                           |
| ------ | ---------------------- | ------------------------------------- |
| GET    | `/`                    | API information                       |
| GET    | `/api/health`          | Basic health check                    |
| GET    | `/api/health/database` | Database connection & pool statistics |

## 📰 News Management Features

### Content Categories

- **Politics** - Government and political news
- **Local News** - District and city-specific news  
- **Sports** - Sports events and updates
- **Entertainment** - Movies, music, and celebrity news
- **Technology** - Tech news and innovations
- **Health** - Healthcare and medical news
- **Education** - Educational institutions and policies
- **Business** - Economic and business news
- **Crime** - Criminal activities and law enforcement
- **Weather** - Weather updates and forecasts
- **Other** - Miscellaneous news

### Subscription Management System

The platform includes a comprehensive subscription management system with multiple tiers and features:

#### Available Subscription Plans

1. **Free Plan (Basic)**
   - Access to free articles only
   - Limited daily views (20 articles)
   - Basic news categories
   - Community features
   - Advertisement display

2. **Premium Monthly**
   - Unlimited article access
   - Ad-free experience
   - Premium exclusive content
   - Offline reading capability
   - Priority customer support
   - Early access to breaking news
   - Price: ₹199/month

3. **Premium Yearly**
   - All Premium Monthly features
   - Annual subscriber exclusive content
   - 2 months free (16.67% discount)
   - Savings: ₹398 per year
   - Price: ₹1,999/year

4. **Enterprise Plan**
   - All premium features
   - Multi-user access (up to 10 users)
   - API access for integration
   - Custom news digest
   - Dedicated account manager
   - Advanced analytics
   - White-label options
   - Price: ₹4,999/year

#### Subscription Features

- **Upgrade/Downgrade**: Seamless plan transitions
- **Payment Integration**: Support for multiple payment methods
- **Content Access Control**: Automatic filtering based on subscription status
- **Usage Tracking**: Daily view limits and consumption monitoring
- **Analytics**: Comprehensive subscription and usage analytics
- **Admin Management**: Full administrative control over user subscriptions

### Advertisement Management System

The platform provides a complete advertisement management ecosystem for businesses and advertisers:

#### Advertisement Categories

- **Business** - Corporate and business advertisements
- **Real Estate** - Property and real estate listings
- **Automotive** - Vehicle sales and services
- **Electronics** - Technology and gadget advertisements
- **Fashion** - Clothing and lifestyle products
- **Food & Restaurant** - Dining and food services
- **Healthcare** - Medical and health services
- **Education** - Educational institutions and courses
- **Services** - Professional and personal services
- **Entertainment** - Events and entertainment
- **Travel** - Tourism and travel services
- **Sports** - Sports equipment and events
- **Technology** - Tech products and services
- **Jobs** - Employment opportunities
- **Matrimonial** - Marriage and relationship services
- **Other** - Miscellaneous advertisements

#### Advertisement Workflow

1. **Creation** (`draft`): Advertiser creates advertisement with media uploads
2. **Submission** (`submitted`): Advertisement submitted for moderation review
3. **Review** (`under_review`): Moderators review content for compliance
4. **Approval** (`approved`): Advertisement approved and ready for display
5. **Active Display**: Live advertisement with impression/click tracking
6. **Analytics**: Real-time performance metrics and ROI tracking

#### Advertisement Features

- **Geographic Targeting**: District/state-based advertisement display
- **Budget Management**: Daily and total spending limits with auto-pause
- **Campaign Scheduling**: Start/end dates with time slot targeting
- **Media Support**: Image and video upload capabilities
- **Performance Analytics**: Impressions, clicks, CTR, and conversion tracking
- **Business Integration**: GST/PAN number management for compliance
- **Revenue Tracking**: Cost per click/impression monitoring
- **Moderation System**: Content review and approval workflow

### News Workflow

#### Traditional Workflow
1. **Reporter Submission**: Reporters submit news with automatic IP location tracking
2. **Pending Review**: Articles await editor approval
3. **Editorial Review**: Editors can approve, reject, or edit articles
4. **Publication**: Approved articles become publicly available
5. **Analytics**: Track views, likes, shares, and engagement

#### 🤖 AI-Enhanced Editorial Workflow
1. **Submission** (`SUBMITTED`): Reporter submits article with original content preserved
2. **AI Enhancement** (`AI_ENHANCING`): Editor requests AI suggestions for titles/descriptions
3. **Enhanced Content** (`ENHANCED`): AI provides optimized suggestions, editor reviews and selects
4. **Fact Checking** (`FACT_CHECKED`): Optional fact-checking stage for sensitive content
5. **Approval** (`APPROVED`): Final editor approval after AI enhancement
6. **Publication** (`PUBLISHED`): Article goes live with enhanced content
7. **Audit Trail**: Complete edit history with before/after tracking and editor attribution

#### AI Enhancement Features
- **Smart Title Generation**: Up to 3 alternative headlines under 12 words each
- **Description Optimization**: SEO-friendly descriptions under 160 characters
- **Multi-language Support**: AI assistance for Hindi, English, Punjabi, Urdu, Bengali
- **Cost Management**: 5000 token daily limit per editor with usage tracking
- **Security**: PII scrubbing, input sanitization, and content quality checks

### Location Features

- **IP Geolocation**: Automatic location detection on submission
- **Geotag Support**: Manual location tagging for news articles
- **District-First**: Location-based news filtering and targeting
- **Privacy Compliant**: No exact coordinates stored, only approximate location

### Media Management

- **File Uploads**: Support for images and videos
- **Security Validation**: File type and size restrictions
- **Local Storage**: Files stored in organized directory structure
- **Future S3 Ready**: Easy migration to cloud storage

### SEO Features

- **Auto-generated Slugs**: SEO-friendly URLs
- **Meta Tags**: Automatic meta title and description generation
- **Structured Data**: JSON-LD schema for search engines
- **Keywords**: Automatic keyword extraction from content
- **Reading Time**: Calculated reading time for articles

## 🔧 Configuration

### Rate Limiting

- **General**: 100 requests per 15 minutes
- **Login**: 5 attempts per 15 minutes
- **Registration**: 3 attempts per hour
- **Admin operations**: 10 requests per 15 minutes
- **AI operations**: 20 requests per 15 minutes per editor
- **Like operations**: 10 likes per minute per user
- **Comment operations**: 30 comments per hour per user
- **Statistics**: 100 requests per 15 minutes (general rate limit)
- **Advertisement creation**: Strict rate limiting for content creation
- **Subscription changes**: Standard rate limiting for plan modifications
- **Fact-check operations**: 10 verifications per 15 minutes, 30 searches per 5 minutes, 20 shares per minute

### AI Configuration

- **Daily Token Limit**: 5000 tokens per editor per day
- **Token Cleanup**: AI suggestions auto-deleted after 30 days
- **Supported Languages**: Hindi, English, Punjabi, Urdu, Bengali
- **Title Suggestions**: Maximum 3 alternatives, under 12 words each
- **Description Limit**: 160 characters for SEO optimization
- **Timeout**: 5 seconds per AI request with 3 retry attempts
- **Security**: PII scrubbing (emails, phones, SSNs) before AI processing

### Security Features

- Password requirements: Minimum 6 characters with uppercase, lowercase, and number
- Admin passwords: Minimum 8 characters with special characters
- Account lockout: 5 failed login attempts = 2 hour lockout
- JWT expiration: 30 days (configurable)

## 🧪 Testing the API

### Using Swagger UI

1. Visit http://localhost:5001/api-docs
2. Click "Authorize" and enter your JWT token
3. Test endpoints interactively

### Using curl

**Register a user:**

```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "Password@123",
    "confirmPassword": "Password@123",
    "role": "USER"
  }'
```

**Login:**

```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "Password@123"
  }'
```

**Get profile (with auth):**

```bash
curl -X GET http://localhost:5001/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Forgot password:**

```bash
curl -X POST http://localhost:5001/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com"
  }'
```

**Reset password:**

```bash
curl -X POST http://localhost:5001/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "token": "RESET_TOKEN_FROM_FORGOT_PASSWORD_RESPONSE",
    "newPassword": "NewPassword@123",
    "confirmPassword": "NewPassword@123"
  }'
```

### 🤖 AI Enhancement Examples

**Generate AI title suggestions:**

```bash
curl -X POST http://localhost:5001/api/ai/news/NEWS_ID/suggest-title \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

**Generate AI description suggestions:**

```bash
curl -X POST http://localhost:5001/api/ai/news/NEWS_ID/suggest-description \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

**Update article field with audit logging:**

```bash
curl -X PATCH http://localhost:5001/api/news/NEWS_ID/field \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "field": "title",
    "value": "Enhanced News Title from AI Suggestion"
  }'
```

**Get AI usage statistics:**

```bash
curl -X GET http://localhost:5001/api/ai/usage-stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get edit history for an article:**

```bash
curl -X GET http://localhost:5001/api/ai/news/NEWS_ID/edit-history \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 📊 Role-Specific Statistics Examples

**Get reporter dashboard statistics:**

```bash
curl -X GET 'http://localhost:5001/api/stats/reporter?timeframe=30' \
  -H "Authorization: Bearer YOUR_REPORTER_JWT_TOKEN"
```

**Get editor dashboard statistics:**

```bash
curl -X GET 'http://localhost:5001/api/stats/editor?timeframe=7' \
  -H "Authorization: Bearer YOUR_EDITOR_JWT_TOKEN"
```

**Get moderator dashboard statistics:**

```bash
curl -X GET 'http://localhost:5001/api/stats/moderator?timeframe=30' \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN"
```

**Get enhanced admin statistics:**

```bash
curl -X GET 'http://localhost:5001/api/stats/admin?timeframe=30' \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

**Get AI usage overview:**

```bash
curl -X GET 'http://localhost:5001/api/stats/ai-overview' \
  -H "Authorization: Bearer YOUR_EDITOR_JWT_TOKEN"
```

### 👍 News Engagement Examples

**Toggle like on news article:**

```bash
curl -X POST http://localhost:5001/api/news/NEWS_ID/like \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get like status for current user:**

```bash
curl -X GET http://localhost:5001/api/news/NEWS_ID/like/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get likes for news article:**

```bash
curl -X GET 'http://localhost:5001/api/news/NEWS_ID/likes?page=1&limit=20&includeUsers=true'
```

**Get like analytics (Editor/Admin only):**

```bash
curl -X GET 'http://localhost:5001/api/news/NEWS_ID/likes/analytics?startDate=2024-01-01&endDate=2024-01-31&groupBy=day' \
  -H "Authorization: Bearer YOUR_EDITOR_JWT_TOKEN"
```

**Create comment on news article:**

```bash
curl -X POST http://localhost:5001/api/news/NEWS_ID/comments \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "This is a great article! Very informative and well-written.",
    "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "ipAddress": "192.168.1.100"
  }'
```

**Get comments for news article:**

```bash
curl -X GET 'http://localhost:5001/api/news/NEWS_ID/comments?page=1&limit=10&sort=newest&includeReplies=true'
```

**Reply to a comment:**

```bash
curl -X POST http://localhost:5001/api/news/NEWS_ID/comments/COMMENT_ID/reply \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "I completely agree with your analysis. Thanks for sharing this perspective!"
  }'
```

**Update/Edit comment:**

```bash
curl -X PUT http://localhost:5001/api/news/NEWS_ID/comments/COMMENT_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "This is an updated version of my comment with additional thoughts.",
    "reason": "Added more context and fixed typos"
  }'
```

**Moderate comment (Moderator/Admin only):**

```bash
curl -X POST http://localhost:5001/api/news/NEWS_ID/comments/COMMENT_ID/moderate \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "approve",
    "reason": "Comment approved after review - meets community guidelines"
  }'
```

**Get current user's liked articles:**

```bash
curl -X GET 'http://localhost:5001/api/news/likes/my-likes?page=1&limit=10' \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get current user's comments:**

```bash
curl -X GET 'http://localhost:5001/api/news/comments/my-comments?page=1&limit=10&status=active' \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Remove all user's likes (GDPR compliance):**

```bash
curl -X DELETE http://localhost:5001/api/news/likes/my-likes \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get comment thread with nested replies:**

```bash
curl -X GET http://localhost:5001/api/news/NEWS_ID/comments/COMMENT_ID/thread
```

### 🔍 Fact-Check Verification Examples

**Submit text for fact verification:**

```bash
curl -X POST http://localhost:5001/api/fact-check/verify \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "The Prime Minister announced new policies for economic growth",
    "language": "en",
    "newsId": "507f1f77bcf86cd799439011"
  }'
```

**Submit fact-check without news tracking (guest user):**

```bash
curl -X POST http://localhost:5001/api/fact-check/verify \
  -H "Content-Type: application/json" \
  -d '{
    "text": "वायु प्रदूषण दिल्ली में खतरनाक स्तर पर पहुंच गया है",
    "language": "hi"
  }'
```

**Get user's fact-check history:**

```bash
curl -X GET 'http://localhost:5001/api/fact-check/my-checks?page=1&limit=10&status=verified' \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Search public fact-checks:**

```bash
curl -X GET 'http://localhost:5001/api/fact-check/search?q=pollution&page=1&limit=10&language=en'
```

**Get specific fact-check result:**

```bash
curl -X GET http://localhost:5001/api/fact-check/FACT_CHECK_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get public fact-checks with filtering:**

```bash
curl -X GET 'http://localhost:5001/api/fact-check?page=1&limit=20&verificationResult=TRUE&language=hi'
```

**Get fact-checks for specific news article:**

```bash
curl -X GET http://localhost:5001/api/fact-check/news/NEWS_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Check if news article has been fact-checked:**

```bash
curl -X GET http://localhost:5001/api/fact-check/news/NEWS_ID/status
```

**Share fact-check (increment share count):**

```bash
curl -X POST http://localhost:5001/api/fact-check/FACT_CHECK_ID/share
```

**Get fact-check statistics (Editor/Admin):**

```bash
curl -X GET 'http://localhost:5001/api/fact-check/stats?language=en&dateFrom=2024-01-01&dateTo=2024-12-31' \
  -H "Authorization: Bearer YOUR_EDITOR_JWT_TOKEN"
```

**Moderate fact-check (Moderator/Admin):**

```bash
curl -X POST http://localhost:5001/api/fact-check/FACT_CHECK_ID/moderate \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "approved",
    "notes": "Content verified and approved for public display",
    "isPublic": true
  }'
```

**Get fact-check analytics (Editor/Admin):**

```bash
curl -X GET http://localhost:5001/api/fact-check/FACT_CHECK_ID/analytics \
  -H "Authorization: Bearer YOUR_EDITOR_JWT_TOKEN"
```

**Get supported languages:**

```bash
curl -X GET http://localhost:5001/api/fact-check/languages
```

**Clean up old failed fact-checks (Admin only):**

```bash
curl -X DELETE 'http://localhost:5001/api/fact-check/cleanup?daysOld=7' \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

### 💰 Subscription Management Examples

**Get available subscription plans:**

```bash
curl -X GET http://localhost:5001/api/subscriptions/plans
```

**Get user subscription status:**

```bash
curl -X GET http://localhost:5001/api/subscriptions/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Upgrade to premium subscription:**

```bash
curl -X POST http://localhost:5001/api/subscriptions/upgrade \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "planId": "premium",
    "paymentDetails": {
      "paymentId": "payment_123456",
      "paymentMethod": "card",
      "amount": 199
    }
  }'
```

**Get subscription history:**

```bash
curl -X GET 'http://localhost:5001/api/subscriptions/history?page=1&limit=10' \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Admin upgrade user subscription:**

```bash
curl -X POST http://localhost:5001/api/subscriptions/admin/users/USER_ID/upgrade \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "planId": "premium_yearly",
    "reason": "Admin promotion"
  }'
```

### 📺 Advertisement Management Examples

**Create new advertisement:**

```bash
curl -X POST http://localhost:5001/api/advertisements \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "title=Premium Business Service" \
  -F "description=Professional business consulting services for growth" \
  -F "category=business" \
  -F "contactInfo.name=John Doe" \
  -F "contactInfo.phone=+91-9876543210" \
  -F "contactInfo.email=john@business.com" \
  -F "contactInfo.address.city=Mumbai" \
  -F "contactInfo.address.district=Mumbai" \
  -F "contactInfo.address.state=Maharashtra" \
  -F "scheduling.startDate=2024-01-01" \
  -F "scheduling.endDate=2024-12-31" \
  -F "pricing.budget.total=50000" \
  -F "media=@advertisement_image.jpg"
```

**Get public advertisements:**

```bash
curl -X GET 'http://localhost:5001/api/advertisements/public?district=Mumbai&limit=5'
```

**Record advertisement impression:**

```bash
curl -X POST http://localhost:5001/api/advertisements/AD_ID/impression \
  -H "Content-Type: application/json" \
  -d '{
    "userLocation": {
      "state": "Maharashtra",
      "district": "Mumbai"
    }
  }'
```

**Get advertisement analytics:**

```bash
curl -X GET http://localhost:5001/api/advertisements/AD_ID/analytics \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get moderation queue (Moderator):**

```bash
curl -X GET 'http://localhost:5001/api/advertisements/moderation/queue?page=1&limit=20' \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN"
```

**Approve advertisement (Moderator):**

```bash
curl -X POST http://localhost:5001/api/advertisements/AD_ID/approve \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "comments": "Advertisement approved for publication"
  }'
```

**Enable advertisement:**
```bash
curl -X POST http://localhost:5001/api/advertisements/AD_ID/enable \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN"
```

**Disable advertisement:**
```bash
curl -X POST http://localhost:5001/api/advertisements/AD_ID/disable \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN"
```

### 📰 News Enable/Disable Examples

**Enable news article:**
```bash
curl -X POST http://localhost:5001/api/news/NEWS_ID/enable \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN"
```

**Disable news article:**
```bash
curl -X POST http://localhost:5001/api/news/NEWS_ID/disable \
  -H "Authorization: Bearer YOUR_MODERATOR_JWT_TOKEN"
```

**Get news status:**
```bash
curl -X GET http://localhost:5001/api/news/NEWS_ID/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 📝 Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm run create-admin` - Create admin account interactively
- `npm run seed-categories` - Seed news categories into database
- `node scripts/addStatsIndexes.js` - Add database indexes for statistics optimization
- `node scripts/createAdmin.js` - Create admin account via script
- `node scripts/seedCategories.js` - Populate categories collection
- `node scripts/fixFactCheckTextIndex.js` - Fix fact-check text index for multilingual support

## 🐛 Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "fieldName",
      "message": "Field-specific error message"
    }
  ]
}
```

## 🔒 Security Best Practices

- Environment variables for sensitive data
- Password hashing with bcrypt
- JWT token expiration
- Rate limiting to prevent abuse
- Input validation and sanitization
- Account lockout mechanism
- Secure HTTP headers with Helmet
- CORS configuration

## ⚡ Performance & Database Optimization

### Connection Pooling
The application implements **MongoDB connection pooling** for optimal performance:

- **Automatic Pool Management**: Environment-based pool sizing
- **Development Settings**: 5 max connections, 1 minimum
- **Production Settings**: 20 max connections, 5 minimum
- **Connection Monitoring**: Real-time connection statistics
- **Health Monitoring**: Database health check endpoint (`/api/health/database`)

### Connection Pool Configuration
```env
# Optional environment variables (defaults provided)
DB_MAX_POOL_SIZE=20        # Maximum connections in pool
DB_MIN_POOL_SIZE=5         # Minimum connections maintained
DB_MAX_IDLE_TIME_MS=30000  # Idle connection timeout
DB_SERVER_SELECTION_TIMEOUT_MS=30000  # Server selection timeout
DB_SOCKET_TIMEOUT_MS=45000             # Socket operation timeout
DB_CONNECT_TIMEOUT_MS=30000            # Initial connection timeout
```

### Performance Benefits
- **30-50% improved response times** under load
- **Reduced database server stress** through connection reuse
- **Better resource utilization** with intelligent pooling
- **Automatic connection recovery** on network issues
- **Graceful shutdown** with proper connection cleanup

## 🚀 Deployment

### Environment Variables for Production

```env
NODE_ENV=production
MONGODB_URI=your_production_mongodb_uri
JWT_SECRET=your_strong_production_secret
PORT=5000
OPENAI_API_KEY=your_production_openai_api_key
```

### Recommended Production Setup

1. Use a strong JWT secret (32+ characters)
2. Enable MongoDB authentication
3. Set up reverse proxy (nginx)
4. Enable HTTPS
5. Configure proper CORS origins
6. Set up logging and monitoring
7. Use PM2 for process management

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support or questions, please contact the development team or create an issue in the repository.

## 📄 License

This project is licensed under the MIT License.

---

**Happy coding! 🎉**


---

## 🔍 Fact-Check System Features

### Verification Workflow

1. **Text Submission**: Users submit text for fact-checking with optional news article tracking
2. **AI Processing**: External AI API processes the claim and provides verification results
3. **Credibility Assessment**: 0-100 credibility score with detailed analysis
4. **Source Validation**: Multiple authoritative sources with relevance scoring
5. **Result Classification**: TRUE, FALSE, NEEDS_REVIEW, PARTIALLY_TRUE, UNVERIFIABLE, MISLEADING
6. **Public Database**: Verified fact-checks become part of searchable public database

### News Article Integration

- **NewsID Tracking**: Link fact-checks to specific news articles for verification history
- **Verification Status**: Check if any news article has been fact-checked
- **Multiple Verifications**: Track multiple fact-checks for the same news article
- **Editorial Integration**: Seamless integration with news workflow and AI enhancement

### Multi-Language Support

- **Supported Languages**: English ('en') and Hindi ('hi')
- **Unicode Support**: Proper handling of Devanagari script for Hindi text
- **Language-Specific Validation**: Appropriate character validation for each language
- **Multilingual Search**: Search fact-checks across different languages

### Analytics and Moderation

- **Usage Statistics**: Track verification trends and patterns
- **Content Moderation**: Admin/moderator approval system for public visibility
- **User History**: Individual user fact-check history and analytics
- **Performance Metrics**: View counts, share counts, and engagement tracking

### Security and Rate Limiting

- **Guest Access**: Anonymous fact-checking with optional user attribution
- **Rate Limiting**: Anti-spam protection with configurable limits
- **Content Validation**: Input sanitization and harmful content detection
- **Privacy Compliant**: Minimal data collection with user consent

---

**Happy coding! 🎉**