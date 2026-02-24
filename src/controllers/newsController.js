const newsService = require("../services/newsService");
const locationService = require("../services/locationService");
const seoService = require("../services/seoService");
const mediaService = require("../services/mediaService");
// const adDisplayService = require("../services/adDisplayService");

const submitNews = async (req, res) => {
  try {
    const {
      title,
      description,
      content,
      category,
      tags,
      language,
      accessType,
      geotag,
      seo,
      monetization,
      state,
      district
    } = req.body;
    const reporterId = req.user.id;

    const submissionLocation = await locationService.getSubmissionLocation(req);

    let media = [];
    if (req.uploadedMedia && req.uploadedMedia.length > 0) {
      // Map uploadedMedia to only the fields expected by the News model
      media = req.uploadedMedia.map((file) => ({
        url: file.url || file.path || "",
        type:
          file.type || file.mimetype?.startsWith("image") ? "image" : "video",
        caption: file.caption || "",
        altText: file.altText || "",
      }));
    }
    // If media is sent as array of URLs/strings, convert to objects
    if (req.body.media && Array.isArray(req.body.media)) {
      media = [
        ...media,
        ...req.body.media.map((item) =>
          typeof item === "string"
            ? { url: item, type: "image", caption: "", altText: "" }
            : item
        ),
      ];
    }

    // Convert media array to array of URLs (strings) for News model
    const mediaUrls = media.map((item) =>
      typeof item === "string" ? item : item.url
    );

    // Process content blocks if provided
    let processedContent = [];
    if (content && Array.isArray(content)) {
      processedContent = content.map((block, index) => {
        const processedBlock = {
          type: block.type,
          data: block.data,
          order: block.order || index + 1
        };

        // Handle image blocks - replace uploaded file references with actual URLs
        if (block.type === 'image' && req.uploadedMedia && req.uploadedMedia.length > 0) {
          // Find corresponding uploaded file
          const imageFile = req.uploadedMedia.find(file =>
            file.originalname === block.data || file.filename === block.data
          );
          if (imageFile) {
            processedBlock.data = imageFile.url || imageFile.path || "";
          }
        }

        return processedBlock;
      });
    }

    const newsData = {
      title: title,
      description: description,
      content: processedContent.length > 0 ? processedContent : undefined,
      category: category,
      tags: tags
        ? Array.isArray(tags)
          ? tags
          : tags.split(",").map((tag) => tag.trim())
        : [],
      language: language || "Hindi",
      accessType: accessType || "free",
      geotag: geotag || (state || district ? { state, district } : {}),
      media: mediaUrls,
      seo: seo || {},
      monetization: monetization || { enableAds: false },
    };



    const optimizedNews = seoService.optimizeNewsForSEO(newsData);

    const news = await newsService.createNews(
      optimizedNews,
      reporterId,
      submissionLocation
    );

    const seoPackage = seoService.generateCompleteSEOPackage(news);

    res.status(201).json({
      success: true,
      message: "News submitted successfully and is pending approval",
      data: {
        news,
        seoScore: seoPackage.seoScore,
        readingTime: seoPackage.readingTime,
      },
    });
  } catch (error) {
    console.error("Submit news error:", error);

    if (req.uploadedMedia && req.uploadedMedia.length > 0) {
      req.uploadedMedia.forEach((file) => {
        mediaService.deleteFile(file.url);
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || "Failed to submit news",
      error: "SUBMISSION_ERROR",
    });
  }
};

const getMyNews = async (req, res) => {
  try {
    const reporterId = req.user.id;
    const { status, category, accessType, page = 1, limit = 10 } = req.query;

    const filters = {};
    if (status) filters.status = status;
    if (category) filters.category = category;
    if (accessType) filters.accessType = accessType;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
    };

    const result = await newsService.getNewsByReporter(
      reporterId,
      filters,
      options
    );

    res.status(200).json({
      success: true,
      message: "News articles retrieved successfully",
      data: {
        news: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalNews: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
      },
    });
  } catch (error) {
    console.error("Get my news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

const updateNews = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;
    const updateData = req.body;

    if (req.uploadedMedia && req.uploadedMedia.length > 0) {
      updateData.media = [...(updateData.media || []), ...req.uploadedMedia];
    }

    // Process content blocks if provided in update
    if (updateData.content && Array.isArray(updateData.content)) {
      updateData.content = updateData.content.map((block, index) => {
        const processedBlock = {
          type: block.type,
          data: block.data,
          order: block.order || index + 1
        };

        // Handle image blocks - replace uploaded file references with actual URLs
        if (block.type === 'image' && req.uploadedMedia && req.uploadedMedia.length > 0) {
          const imageFile = req.uploadedMedia.find(file =>
            file.originalname === block.data || file.filename === block.data
          );
          if (imageFile) {
            processedBlock.data = imageFile.url || imageFile.path || "";
          }
        }

        return processedBlock;
      });
    }

    if (updateData.tags && typeof updateData.tags === "string") {
      updateData.tags = updateData.tags.split(",").map((tag) => tag.trim());
    }



    const optimizedUpdateData = seoService.optimizeNewsForSEO(updateData);

    const news = await newsService.updateNews(
      id,
      optimizedUpdateData,
      userId,
      userRole,
      req.user.name
    );

    res.status(200).json({
      success: true,
      message: "News updated successfully",
      data: { news },
    });
  } catch (error) {
    console.error("Update news error:", error);

    if (req.uploadedMedia && req.uploadedMedia.length > 0) {
      req.uploadedMedia.forEach((file) => {
        mediaService.deleteFile(file.url);
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || "Failed to update news",
      error: "UPDATE_ERROR",
    });
  }
};

const getPendingNews = async (req, res) => {
  try {
    const { category, district, state, language, page = 1, limit = 10 } = req.query;

    const filters = {};
    if (category) filters.category = category;
    if (district) filters.district = district;
    if (state) filters.state = state;
    if (language) filters.language = language;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
    };

    const result = await newsService.getPendingNews(filters, options);

    res.status(200).json({
      success: true,
      message: "Pending news retrieved successfully",
      data: {
        news: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalNews: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
      },
    });
  } catch (error) {
    console.error("Get pending news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve pending news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

const approveNews = async (req, res) => {
  try {
    const { id } = req.params;
    const editorId = req.user.id;

    const news = await newsService.approveNews(id, editorId);

    res.status(200).json({
      success: true,
      message: "News approved and published successfully",
      data: { news },
    });
  } catch (error) {
    console.error("Approve news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to approve news",
      error: "APPROVAL_ERROR",
    });
  }
};

const rejectNews = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const editorId = req.user.id;

    const news = await newsService.rejectNews(id, editorId, reason);

    res.status(200).json({
      success: true,
      message: "News rejected successfully",
      data: { news, reason },
    });
  } catch (error) {
    console.error("Reject news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to reject news",
      error: "REJECTION_ERROR",
    });
  }
};

const getPublishedNews = async (req, res) => {
  try {
    const {
      category,
      district,
      state,
      language,
      featured,
      trending,
      breaking,
      accessType,
      status,
      isActive,
      page = 1,
      limit = 10,
    } = req.query;

    // Get user context
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;
    const userSubscription = req.userSubscription || "free";
    const canAccessPremium = req.canAccessPremium || false;
    const isGuest = req.isGuest || false;
    const subscriptionType = req.subscriptionType || 'guest';
    const showAds = req.showAds !== undefined ? req.showAds : true;
    const advertisementLevel = req.advertisementLevel || 'high';

    const filters = {};
    if (category) filters.category = category;
    if (district) filters.district = district;
    if (state) filters.state = state;
    if (language) filters.language = language;
    if (featured) filters.featured = featured === "true";
    if (trending) filters.trending = trending === "true";
    if (breaking) filters.breaking = breaking === "true";

    // Allow higher roles to filter by status and active state
    if (status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.status = status;
    }
    if (isActive !== undefined && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.isActive = isActive === "true";
    }
    if (accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.accessType = accessType;
    }

    // Apply content filtering based on subscription
    if (req.contentFilter) {
      Object.assign(filters, req.contentFilter);
    }

    // Apply guest user limits
    let effectiveLimit = parseInt(limit);
    if (isGuest && req.guestViews) {
      effectiveLimit = Math.min(effectiveLimit, req.guestViews.remaining);
    }

    const options = {
      page: parseInt(page),
      limit: effectiveLimit,
    };

    const result = await newsService.getAllNews(
      filters,
      options,
      userRole,
      userId,
      userSubscription
    );

    // Get advertisements to display alongside news
    let advertisements = [];
    // if (showAds) {
    //   const userLocation = await locationService.getSubmissionLocation(req);
    //   const adContext = {
    //     userLocation: userLocation,
    //     category: category,
    //     subscriptionType: subscriptionType,
    //     advertisementLevel: advertisementLevel,
    //     showAds: showAds,
    //     pageType: 'home'
    //   };

    //   const adResult = await adDisplayService.getDisplayAds(adContext);
    //   if (adResult.success) {
    //     advertisements = adResult.data.advertisements;
    //   }
    // }

    res.status(200).json({
      success: true,
      message: "Published news retrieved successfully",
      data: {
        news: result.docs,
        advertisements: advertisements,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalNews: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
        subscription: {
          type: subscriptionType,
          canAccessPremium: canAccessPremium,
          isGuest: isGuest,
          dailyViewsRemaining: req.dailyViewsRemaining || 0,
          showAds: showAds,
          advertisementLevel: advertisementLevel
        }
      },
    });
  } catch (error) {
    console.error("Get published news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve published news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

const getNewsBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    // Get user context
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;
    const userSubscription = req.userSubscription || "free";
    const canAccessPremium = req.canAccessPremium || false;
    const isGuest = req.isGuest || false;
    const subscriptionType = req.subscriptionType || 'guest';
    const showAds = req.showAds !== undefined ? req.showAds : true;
    const advertisementLevel = req.advertisementLevel || 'high';

    const news = await newsService.getNewsBySlug(slug, userRole, userId, userSubscription);
    const seoPackage = seoService.generateCompleteSEOPackage(news);

    // Get advertisements for the news article
    let advertisements = [];
    let inlineAds = [];
    let sidebarAds = [];

    // if (showAds) {
    //   const userLocation = await locationService.getSubmissionLocation(req);
    //   const adContext = {
    //     userLocation: userLocation,
    //     category: news.category,
    //     subscriptionType: subscriptionType,
    //     advertisementLevel: advertisementLevel,
    //     showAds: showAds,
    //     contentId: news._id,
    //     pageType: 'news'
    //   };

    //   // Get different types of ads
    //   const [displayAdsResult, inlineAdsResult, sidebarAdsResult] = await Promise.all([
    //     adDisplayService.getDisplayAds(adContext),
    //     adDisplayService.getInlineAds(adContext, {
    //       contentLength: news.content?.length || 1000,
    //       paragraphCount: (news.content?.split('\n\n') || []).length,
    //       readingTime: seoPackage.readingTime?.minutes || 3
    //     }),
    //     adDisplayService.getSidebarAds(adContext)
    //   ]);

    //   if (displayAdsResult.success) {
    //     advertisements = displayAdsResult.data.advertisements;
    //   }

    //   if (inlineAdsResult.success) {
    //     inlineAds = inlineAdsResult.data.advertisements;
    //   }

    //   if (sidebarAdsResult.success) {
    //     sidebarAds = sidebarAdsResult.data.advertisements;
    //   }
    // }

    res.status(200).json({
      success: true,
      message: "News retrieved successfully",
      data: {
        news,
        // advertisements: {
        //   display: advertisements,
        //   inline: inlineAds,
        //   sidebar: sidebarAds
        // },
        seo: {
          structuredData: seoPackage.structuredData,
          openGraph: seoPackage.openGraph,
          twitterCard: seoPackage.twitterCard,
          readingTime: seoPackage.readingTime,
        },
        subscription: {
          type: subscriptionType,
          canAccessPremium: canAccessPremium,
          isGuest: isGuest,
          dailyViewsRemaining: req.dailyViewsRemaining || 0,
          showAds: showAds,
          advertisementLevel: advertisementLevel
        }
      },
    });
  } catch (error) {
    console.error("Get news by slug error:", error);

    if (error.message.includes("premium content")) {
      return res.status(403).json({
        success: false,
        message: error.message,
        error: "PREMIUM_CONTENT_REQUIRED",
      });
    }

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: "News article not found",
        error: "NOT_FOUND",
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

const searchNews = async (req, res) => {
  try {
    const { q, category, district, state, language, status, isActive, accessType, page = 1, limit = 10 } = req.query;

    // Get user context
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;
    const userSubscription = req.userSubscription || req.user?.subscription || "free";

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Search query must be at least 2 characters long",
        error: "INVALID_QUERY",
      });
    }

    const filters = {};
    if (category) filters.category = category;
    if (district) filters.district = district;
    if (state) filters.state = state;
    if (language) filters.language = language;

    // Allow higher roles to filter by status and active state
    if (status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.status = status;
    }
    if (isActive !== undefined && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.isActive = isActive === "true";
    }
    if (accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.accessType = accessType;
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
    };

    const result = await newsService.searchNews(
      q.trim(),
      filters,
      options,
      userRole,
      userId,
      userSubscription
    );

    res.status(200).json({
      success: true,
      message: "Search completed successfully",
      data: {
        query: q.trim(),
        news: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalResults: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
      },
    });
  } catch (error) {
    console.error("Search news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Search failed",
      error: "SEARCH_ERROR",
    });
  }
};

const getPremiumNews = async (req, res) => {
  try {
    if (!req.user || req.user.subscription !== "premium") {
      return res.status(403).json({
        success: false,
        message: "Premium subscription required to access this content",
        error: "PREMIUM_REQUIRED",
      });
    }

    const { category, district, state, language, page = 1, limit = 10 } = req.query;

    const filters = {};
    if (category) filters.category = category;
    if (district) filters.district = district;
    if (state) filters.state = state;
    if (language) filters.language = language;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
    };

    const result = await newsService.getPremiumNews(filters, options);

    res.status(200).json({
      success: true,
      message: "Premium news retrieved successfully",
      data: {
        news: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalNews: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
      },
    });
  } catch (error) {
    console.error("Get premium news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve premium news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

const deleteNews = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const result = await newsService.deleteNews(id, userId, userRole);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Delete news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to delete news",
      error: "DELETE_ERROR",
    });
  }
};

const getNewsStats = async (req, res) => {
  try {
    const { reporterId } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    const filters = {};

    if (userRole === "REPORTER") {
      filters.reporter = userId;
    } else if (
      reporterId &&
      ["EDITOR", "MODERATOR", "ADMIN"].includes(userRole)
    ) {
      filters.reporter = reporterId;
    }

    const stats = await newsService.getNewsStats(filters);

    res.status(200).json({
      success: true,
      message: "News statistics retrieved successfully",
      data: { stats },
    });
  } catch (error) {
    console.error("Get news stats error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve statistics",
      error: "STATS_ERROR",
    });
  }
};

const updateNewsMetrics = async (req, res) => {
  try {
    const { id } = req.params;
    const { likes, shares } = req.body;

    const metrics = {};
    if (likes !== undefined) metrics.likes = parseInt(likes);
    if (shares !== undefined) metrics.shares = parseInt(shares);

    const news = await newsService.updateNewsMetrics(id, metrics);

    res.status(200).json({
      success: true,
      message: "News metrics updated successfully",
      data: {
        news: {
          id: news._id,
          views: news.views,
          likes: news.likes,
          shares: news.shares,
        },
      },
    });
  } catch (error) {
    console.error("Update metrics error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update metrics",
      error: "METRICS_ERROR",
    });
  }
};

/**
 * @swagger
 * /api/news/{id}/field:
 *   patch:
 *     summary: Update a specific field of a news article with audit logging
 *     tags: [News Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: News article ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - field
 *               - value
 *             properties:
 *               field:
 *                 type: string
 *                 enum: [title, description]
 *                 description: Field to update
 *                 example: "title"
 *               value:
 *                 type: string
 *                 description: New value for the field
 *                 example: "Updated News Title"
 *     responses:
 *       200:
 *         description: Field updated successfully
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
 *                   example: "Field updated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     news:
 *                       $ref: '#/components/schemas/News'
 *                     editLog:
 *                       type: object
 *                       properties:
 *                         field:
 *                           type: string
 *                         before:
 *                           type: string
 *                         after:
 *                           type: string
 *                         editedBy:
 *                           type: string
 *                         name:
 *                           type: string
 *                           description: Name of the user who made the edit
 *                         at:
 *                           type: string
 *                           format: date-time
 *       400:
 *         description: Bad request or validation failed
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: News article not found
 */
const patchNews = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;
    const updateData = req.body;

    if (req.uploadedMedia && req.uploadedMedia.length > 0) {
      updateData.media = [...(updateData.media || []), ...req.uploadedMedia];
    }

    // Process content blocks if provided in patch
    if (updateData.content && Array.isArray(updateData.content)) {
      updateData.content = updateData.content.map((block, index) => {
        const processedBlock = {
          type: block.type,
          data: block.data,
          order: block.order || index + 1
        };

        // Handle image blocks - replace uploaded file references with actual URLs
        if (block.type === 'image' && req.uploadedMedia && req.uploadedMedia.length > 0) {
          const imageFile = req.uploadedMedia.find(file =>
            file.originalname === block.data || file.filename === block.data
          );
          if (imageFile) {
            processedBlock.data = imageFile.url || imageFile.path || "";
          }
        }

        return processedBlock;
      });
    }

    // Ensure media is an array of URLs (strings)
    if (updateData.media && Array.isArray(updateData.media)) {
      updateData.media = updateData.media.map((item) =>
        typeof item === "string" ? item : item.url
      );
    }

    if (updateData.tags && typeof updateData.tags === "string") {
      updateData.tags = updateData.tags.split(",").map((tag) => tag.trim());
    }

    const optimizedUpdateData = seoService.optimizeNewsForSEO(updateData);

    const news = await newsService.updateNews(
      id,
      optimizedUpdateData,
      userId,
      userRole,
      req.user.name
    );

    res.status(200).json({
      success: true,
      message: "News updated successfully",
      data: { news },
    });
  } catch (error) {
    console.error("Patch news error:", error);

    if (req.uploadedMedia && req.uploadedMedia.length > 0) {
      req.uploadedMedia.forEach((file) => {
        mediaService.deleteFile(file.url);
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || "Failed to update news",
      error: "PATCH_ERROR",
    });
  }
};

const updateNewsField = async (req, res) => {
  try {
    const { id } = req.params;
    const { field, value } = req.body;
    const editorId = req.user.id;
    const userRole = req.user.role;

    // Validate required fields
    if (!field || value === undefined) {
      return res.status(400).json({
        success: false,
        message: "Field and value are required",
        error: "MISSING_REQUIRED_FIELDS",
      });
    }

    // Validate field type
    if (!["title", "description"].includes(field)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid field. Must be "title" or "description"',
        error: "INVALID_FIELD",
      });
    }

    // Check permissions - only editors and above can update fields
    if (!["EDITOR", "MODERATOR", "ADMIN"].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "Only editors and above can update news fields",
        error: "INSUFFICIENT_PERMISSIONS",
      });
    }

    // Additional validation for field values
    if (field === "title" && (!value.trim() || value.length > 200)) {
      return res.status(400).json({
        success: false,
        message: "Title must be 1-200 characters long",
        error: "INVALID_TITLE_LENGTH",
      });
    }

    if (field === "description" && (!value.trim() || value.length > 10000)) {
      return res.status(400).json({
        success: false,
        message: "Description must be 1-10000 characters long",
        error: "INVALID_DESCRIPTION_LENGTH",
      });
    }

    // Use AI service for field updates with audit logging
    const aiService = require("../services/ai/aiService");
    const result = await aiService.applyEdit(id, field, value.trim(), editorId, req.user.name);

    res.status(200).json({
      success: true,
      message: `${field.charAt(0).toUpperCase() + field.slice(1)
        } updated successfully`,
      data: {
        news: result.news,
        editLog: result.editLog,
      },
    });
  } catch (error) {
    console.error("Update news field error:", error);

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: "News article not found",
        error: "NOT_FOUND",
      });
    }

    if (error.message.includes("Invalid field")) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: "INVALID_FIELD",
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || "Failed to update field",
      error: "UPDATE_ERROR",
    });
  }
};

const enableNews = async (req, res) => {
  try {
    const { id } = req.params;
    const moderatorId = req.user.id;

    const result = await newsService.enableNews(id, moderatorId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Enable news error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (error.message.includes('cannot be enabled')) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: 'ENABLE_NOT_ALLOWED'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to enable news article',
      error: 'ENABLE_ERROR',
      details: error.message
    });
  }
};

const disableNews = async (req, res) => {
  try {
    const { id } = req.params;
    const moderatorId = req.user.id;

    const result = await newsService.disableNews(id, moderatorId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Disable news error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (error.message.includes('cannot be disabled')) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: 'DISABLE_NOT_ALLOWED'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to disable news article',
      error: 'DISABLE_ERROR',
      details: error.message
    });
  }
};

const getNewsStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const result = await newsService.getNewsStatus(id, userId, userRole);

    res.status(200).json(result);
  } catch (error) {
    console.error('Get news status error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (error.message.includes('not authorized')) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this news status',
        error: 'UNAUTHORIZED_ACCESS'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to get news status',
      error: 'STATUS_ERROR',
      details: error.message
    });
  }
};

const setFeaturedStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { featured } = req.body;
    const moderatorId = req.user.id;

    if (typeof featured !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Featured must be a boolean value',
        error: 'INVALID_FEATURED_VALUE'
      });
    }

    const result = await newsService.setFeaturedStatus(id, featured, moderatorId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Set featured status error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (error.message.includes('Only published')) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: 'INVALID_STATUS_FOR_FEATURED'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to set featured status',
      error: 'FEATURED_STATUS_ERROR',
      details: error.message
    });
  }
};

const setTrendingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { trending } = req.body;
    const moderatorId = req.user.id;

    if (typeof trending !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Trending must be a boolean value',
        error: 'INVALID_TRENDING_VALUE'
      });
    }

    const result = await newsService.setTrendingStatus(id, trending, moderatorId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Set trending status error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (error.message.includes('Only published')) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: 'INVALID_STATUS_FOR_TRENDING'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to set trending status',
      error: 'TRENDING_STATUS_ERROR',
      details: error.message
    });
  }
};

/**
 * Set breaking status for a news article
 * Only moderators and admins can set breaking status
 */
const setBreakingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { breaking } = req.body;
    const moderatorId = req.user.id;

    if (typeof breaking !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Breaking must be a boolean value',
        error: 'INVALID_BREAKING_VALUE'
      });
    }

    const result = await newsService.setBreakingStatus(id, breaking, moderatorId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Set breaking status error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (error.message.includes('Only published')) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: 'INVALID_STATUS_FOR_BREAKING'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to set breaking status',
      error: 'BREAKING_STATUS_ERROR',
      details: error.message
    });
  }
};

/**
 * Set sponsored status for a news article
 * Only moderators and admins can set sponsored status
 */
const setSponsoredStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { sponsored } = req.body;
    const moderatorId = req.user.id;

    if (typeof sponsored !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Sponsored must be a boolean value',
        error: 'INVALID_SPONSORED_VALUE'
      });
    }

    const result = await newsService.setSponsoredStatus(id, sponsored, moderatorId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Set sponsored status error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (error.message.includes('Only published')) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: 'INVALID_STATUS_FOR_SPONSORED'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to set sponsored status',
      error: 'SPONSORED_STATUS_ERROR',
      details: error.message
    });
  }
};

const setPriority = async (req, res) => {
  try {
    const { id } = req.params;
    const { priority } = req.body;
    const moderatorId = req.user.id;

    if (!priority) {
      return res.status(400).json({
        success: false,
        message: 'Priority is required',
        error: 'MISSING_PRIORITY'
      });
    }

    const result = await newsService.setPriority(id, priority, moderatorId);

    res.status(200).json(result);
  } catch (error) {
    console.error('Set priority error:', error);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News article not found',
        error: 'NEWS_NOT_FOUND'
      });
    }

    if (error.message.includes('Invalid priority')) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: 'INVALID_PRIORITY'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to set priority',
      error: 'PRIORITY_ERROR',
      details: error.message
    });
  }
};

const getFeaturedNews = async (req, res) => {
  try {
    const {
      category,
      district,
      language,
      accessType,
      status,
      isActive,
      page = 1,
      limit = 10,
    } = req.query;

    // Get user context
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;
    const userSubscription = req.userSubscription || "free";
    const canAccessPremium = req.canAccessPremium || false;
    const isGuest = req.isGuest || false;
    const subscriptionType = req.subscriptionType || 'guest';
    const showAds = req.showAds !== undefined ? req.showAds : true;
    const advertisementLevel = req.advertisementLevel || 'high';

    const filters = {};
    if (category) filters.category = category;
    if (district) filters.district = district;
    if (language) filters.language = language;

    // Allow higher roles to filter by status and active state
    if (status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.status = status;
    }
    if (isActive !== undefined && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.isActive = isActive === "true";
    }
    if (accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.accessType = accessType;
    }

    if (req.contentFilter) {
      Object.assign(filters, req.contentFilter);
    }

    let effectiveLimit = parseInt(limit);
    if (isGuest && req.guestViews) {
      effectiveLimit = Math.min(effectiveLimit, req.guestViews.remaining);
    }

    const options = {
      page: parseInt(page),
      limit: effectiveLimit,
    };

    const result = await newsService.getFeaturedNews(
      filters,
      options,
      userRole,
      userId,
      userSubscription
    );

    res.status(200).json({
      success: true,
      message: "Featured news retrieved successfully",
      data: {
        news: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalNews: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
        subscription: {
          type: subscriptionType,
          canAccessPremium: canAccessPremium,
          isGuest: isGuest,
          dailyViewsRemaining: req.dailyViewsRemaining || 0,
          showAds: showAds,
          advertisementLevel: advertisementLevel
        }
      },
    });
  } catch (error) {
    console.error("Get featured news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve featured news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

const getTrendingNews = async (req, res) => {
  try {
    const {
      category,
      district,
      language,
      accessType,
      status,
      isActive,
      page = 1,
      limit = 10,
    } = req.query;

    // Get user context
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;
    const userSubscription = req.userSubscription || "free";
    const canAccessPremium = req.canAccessPremium || false;
    const isGuest = req.isGuest || false;
    const subscriptionType = req.subscriptionType || 'guest';
    const showAds = req.showAds !== undefined ? req.showAds : true;
    const advertisementLevel = req.advertisementLevel || 'high';

    const filters = {};
    if (category) filters.category = category;
    if (district) filters.district = district;
    if (language) filters.language = language;

    // Allow higher roles to filter by status and active state
    if (status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.status = status;
    }
    if (isActive !== undefined && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.isActive = isActive === "true";
    }
    if (accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.accessType = accessType;
    }

    if (req.contentFilter) {
      Object.assign(filters, req.contentFilter);
    }

    let effectiveLimit = parseInt(limit);
    if (isGuest && req.guestViews) {
      effectiveLimit = Math.min(effectiveLimit, req.guestViews.remaining);
    }

    const options = {
      page: parseInt(page),
      limit: effectiveLimit,
    };

    const result = await newsService.getTrendingNews(
      filters,
      options,
      userRole,
      userId,
      userSubscription
    );

    res.status(200).json({
      success: true,
      message: "Trending news retrieved successfully",
      data: {
        news: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalNews: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
        subscription: {
          type: subscriptionType,
          canAccessPremium: canAccessPremium,
          isGuest: isGuest,
          dailyViewsRemaining: req.dailyViewsRemaining || 0,
          showAds: showAds,
          advertisementLevel: advertisementLevel
        }
      },
    });
  } catch (error) {
    console.error("Get trending news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve trending news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

/**
 * Get breaking news articles with role-based filtering
 */
const getBreakingNews = async (req, res) => {
  try {
    const {
      category,
      district,
      language,
      accessType,
      status,
      isActive,
      page = 1,
      limit = 10,
    } = req.query;

    // Get user context
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;
    const userSubscription = req.userSubscription || "free";
    const canAccessPremium = req.canAccessPremium || false;
    const isGuest = req.isGuest || false;
    const subscriptionType = req.subscriptionType || 'guest';
    const showAds = req.showAds !== undefined ? req.showAds : true;
    const advertisementLevel = req.advertisementLevel || 'high';

    const filters = {};
    if (category) filters.category = category;
    if (district) filters.district = district;
    if (language) filters.language = language;

    // Allow higher roles to filter by status and active state
    if (status && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.status = status;
    }
    if (isActive !== undefined && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.isActive = isActive === "true";
    }
    if (accessType && ['ADMIN', 'MODERATOR', 'EDITOR'].includes(userRole)) {
      filters.accessType = accessType;
    }

    if (req.contentFilter) {
      Object.assign(filters, req.contentFilter);
    }

    let effectiveLimit = parseInt(limit);
    if (isGuest && req.guestViews) {
      effectiveLimit = Math.min(effectiveLimit, req.guestViews.remaining);
    }

    const options = {
      page: parseInt(page),
      limit: effectiveLimit,
    };

    const result = await newsService.getBreakingNews(
      filters,
      options,
      userRole,
      userId,
      userSubscription
    );

    res.status(200).json({
      success: true,
      message: "Breaking news retrieved successfully",
      data: {
        news: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalNews: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
        subscription: {
          type: subscriptionType,
          canAccessPremium: canAccessPremium,
          isGuest: isGuest,
          dailyViewsRemaining: req.dailyViewsRemaining || 0,
          showAds: showAds,
          advertisementLevel: advertisementLevel
        }
      },
    });
  } catch (error) {
    console.error("Get breaking news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve breaking news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

/**
 * Get sponsored news articles with role-based filtering
 */
const getSponsoredNews = async (req, res) => {
  try {
    const {
      category,
      district,
      language,
      accessType,
      status,
      isActive,
      page = 1,
      limit = 10,
    } = req.query;

    // Get user context
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;
    const userSubscription = req.userSubscription || "free";
    const canAccessPremium = req.canAccessPremium || false;
    const isGuest = req.isGuest || false;
    const subscriptionType = req.subscriptionType || 'guest';
    const showAds = req.showAds !== undefined ? req.showAds : true;
    const advertisementLevel = req.advertisementLevel || 'standard';

    const filters = {
      category,
      district,
      language,
      accessType,
      status,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
    };

    // Apply guest view limits if applicable
    let effectiveLimit = parseInt(limit);
    if (isGuest && req.guestViews) {
      effectiveLimit = Math.min(effectiveLimit, req.guestViews.remaining);
    }

    const options = {
      page: parseInt(page),
      limit: effectiveLimit,
    };

    const result = await newsService.getSponsoredNews(
      filters,
      options,
      userRole,
      userId,
      userSubscription
    );

    res.status(200).json({
      success: true,
      message: "Sponsored news retrieved successfully",
      data: {
        news: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalNews: result.totalDocs,
          hasNext: result.hasNextPage,
          hasPrev: result.hasPrevPage,
          limit: result.limit,
        },
        subscription: {
          type: subscriptionType,
          canAccessPremium: canAccessPremium,
          isGuest: isGuest,
          dailyViewsRemaining: req.dailyViewsRemaining || 0,
          showAds: showAds,
          advertisementLevel: advertisementLevel
        }
      },
    });
  } catch (error) {
    console.error("Get sponsored news error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to retrieve sponsored news",
      error: "RETRIEVAL_ERROR",
    });
  }
};

module.exports = {
  submitNews,
  getMyNews,
  updateNews,
  patchNews,
  getPendingNews,
  approveNews,
  rejectNews,
  getPublishedNews,
  getNewsBySlug,
  searchNews,
  getPremiumNews,
  deleteNews,
  getNewsStats,
  updateNewsMetrics,
  updateNewsField,
  enableNews,
  disableNews,
  getNewsStatus,
  setFeaturedStatus,
  setTrendingStatus,
  setBreakingStatus,
  setSponsoredStatus,
  setPriority,
  getFeaturedNews,
  getTrendingNews,
  getBreakingNews,
  getSponsoredNews,
};
