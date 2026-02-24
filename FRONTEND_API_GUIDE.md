# Frontend API Documentation Guide 🚀

This guide provides a comprehensive overview of the backend APIs for the News Portal application.

## 📌 General Information

- **Base URL**: `http://localhost:5001` (Development)
- **Content Type**: `application/json` (except for file uploads which use `multipart/form-data`)
- **Authentication**: Bearer Token in Authorization header.
  - Header: `Authorization: Bearer <TOKEN>`

---

## 🔐 1. Authentication APIs

Endpoints for user registration, login, and profile management.

### Register User
`POST /api/auth/register`
- **Body**: `{ "username", "email", "password", "firstName", "lastName" }`
- **Response**: `201 Created` with user data.

### Login
`POST /api/auth/login`
- **Body**: `{ "email", "password" }`
- **Response**: `200 OK` with `{ "token", "user": { ... } }`

### Get Profile
`GET /api/auth/me`
- **Header**: `Authorization: Bearer <TOKEN>`
- **Response**: Returns current user object.

### Change Password
`PUT /api/auth/change-password`
- **Body**: `{ "currentPassword", "newPassword" }`

---

## 📰 2. News & Articles APIs

### Get Published News (Public)
`GET /api/news`
- **Query Params**: `page`, `limit`, `category`, `language`, `search`
- **Response**: Array of published articles with pagination info.

### Get News by Slug (Public)
`GET /api/news/:slug`
- **Response**: Full article details.

### Submit News (Reporter+)
`POST /api/news/submit`
- **Auth**: Required
- **Format**: `multipart/form-data`
- **Fields**: `title`, `description`, `content`, `category`, `language`, `isPremium`
- **File**: `featuredImage` (the main article image)

---

## 👍 3. Engagement (Likes & Comments)

### Toggle Like
`POST /api/news/:id/like`
- **Response**: Toggles like status and returns current count.

### Get Article Comments
`GET /api/news/:id/comments`
- **Query Params**: `page`, `limit`, `sort` (newest|oldest|popular)

### Post Comment
`POST /api/news/:id/comments`
- **Body**: `{ "content" }`

### Reply to Comment
`POST /api/news/:id/comments/:commentId/reply`
- **Body**: `{ "content" }`
- **Note**: Supports up to 3 levels of nesting.

---

## 📺 4. NEW Ads System (Strict Location-Based)

The system is now location-aware and time-bound. 

### 4.1 Visibility (Frontend Display)
**Get Near Ads (Public)**
`GET /api/ads/near?lat=12.9716&lng=77.5946`
- **Query Params**: `lat` (Latitude), `lng` (Longitude)
- **Logic**: Filters ads that are `ACTIVE` and where the user's location is within the ad's `radius` (in km).
- **Format**: Returns ads sorted by distance.

### 4.2 User Management (Create/Edit)
**Calculate Price**
`POST /api/ads/calculate-price`
- **Body**: `{ "radius", "startTime", "endTime" }`
- **Response**: Returns total price based on ₹10 per km per day.

**Create New Ad**
`POST /api/ads`
- **Auth**: Required
- **Format**: `multipart/form-data`
- **Fields**:
  - `title`: Ad title (max 100 chars)
  - `description`: Ad description (max 500 chars)
  - `ctaLink`: Call to action URL
  - `lat`, `lng`: Target center point
  - `radius`: Target radius in KM
  - `startTime`: ISO Date string
  - `endTime`: ISO Date string
- **File**: `media` (Ad poster image)
- **Response**: Moves to `PENDING` status awaiting admin approval.

**Edit Ad (Pending Only)**
`PATCH /api/ads/:id`
- **Note**: Only works for ads in `PENDING` status. If already approved/active, users cannot edit.

### 4.3 Ad Lifecycle & Statuses
- `PENDING`: Waiting for Admin review.
- `APPROVED`: Admin approved, waiting for `startTime` to trigger.
- `ACTIVE`: Ad is currently live and visible to users in radius.
- `EXPIRED`: Ad has passed its `endTime`.
- `REJECTED`: Admin rejected the ad (check `adminActionLog` for reason).

---

## 🛠️ 5. Admin & Moderation

### Moderating Ads
`PATCH /api/ads/:id/moderate`
- **Auth**: Admin only
- **Body**: `{ "action", "reason" }`
- **Actions**: `APPROVED`, `REJECTED`, `DISABLED`, `ACTIVE`.
- **Note**: Rejection requires a `reason`.

### Get All Ads (Admin Filter)
`GET /api/ads/admin/all`
- **Query Params**: `status`, `user` (userId), `startDate`, `endDate`

---

## 💰 6. Subscriptions

### Get Plans
`GET /api/subscriptions/plans`
- **Response**: List of available tiers (Free, Premium, etc.)

### Upgrade Plan
`POST /api/subscriptions/upgrade`
- **Body**: `{ "planId" }`

---

## 🤖 7. AI & Fact-Checking

### Suggest Title (Editor+)
`POST /api/ai/news/:id/suggest-title`
- **Response**: Returns 3 AI-optimized headlines.

### Verify Text (Fact-Check)
`POST /api/fact-check/verify`
- **Body**: `{ "text", "language" }`
- **Response**: Returns credibility score and sources.

---

## 📊 8. Dashboard & Statistics

### Role-Based Stats
- **Reporter**: `GET /api/stats/reporter`
- **Editor**: `GET /api/stats/editor`
- **Admin**: `GET /api/stats/admin`
- **AI Usage**: `GET /api/stats/ai-overview`

---

## 🏥 9. System Health
- **Basic Check**: `GET /api/health`
- **Database Status**: `GET /api/health/database`

---

## 📁 10. Handling File Uploads

For any endpoint that accepts images or videos (like News submission or Ad creation), use the `FormData` browser API:

```javascript
const formData = new FormData();
formData.append('title', 'My Awesome Ad');
formData.append('media', fileInput.files[0]); // The file object
// ... add other fields

fetch('/api/ads', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
    // Note: Do NOT set Content-Type header, 
    // the browser will set it automatically with the boundary string
  },
  body: formData
});
```

### Supported Formats
- **Images**: JPG, PNG, WebP
- **Videos**: MP4, WebM (where applicable)

---

## 📍 Coordinate System Note
This API uses **GeoJSON** format standard:
- Coordinates are internally stored as `[longitude, latitude]`.
- **API Param Rule**: Always pass `lat` first then `lng` in query strings for consistency, but remember that standard GeoJSON arrays are `[lng, lat]`.

## 🖼️ Media Management
Most images are served from `/uploads/`.
Example: `http://localhost:5001/uploads/advertisements/images/ad-123.jpg`
