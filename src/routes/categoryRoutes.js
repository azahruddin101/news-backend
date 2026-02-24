const express = require("express");
const categoryController = require("../controllers/categoryController");
const categoryValidation = require("../validators/categoryValidation");
const { authenticate, authorize } = require("../middleware/auth");
const { strictLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

// Public routes - no authentication required
router.get("/active", categoryController.getActiveCategories);
router.get(
  "/search",
  categoryValidation.searchCategories,
  categoryController.searchCategories
);
router.get(
  "/slug/:slug",
  categoryValidation.getCategoryBySlug,
  categoryController.getCategoryBySlug
);

// Protected routes - authentication required
// Public route - get all categories
router.get(
  "/",
  categoryValidation.getAllCategories,
  categoryController.getAllCategories
);

router.get(
  "/stats",
  authenticate,
  authorize("ADMIN", "MODERATOR"),
  categoryController.getCategoryStats
);

router.get(
  "/:id",
  categoryValidation.getCategoryById,
  categoryController.getCategoryById
);

// Admin/Moderator only routes
router.post(
  "/",
  authenticate,
  authorize("ADMIN", "MODERATOR"),
  strictLimiter,
  categoryValidation.createCategory,
  categoryController.createCategory
);

router.put(
  "/:id",
  authenticate,
  authorize("ADMIN", "MODERATOR"),
  strictLimiter,
  categoryValidation.updateCategory,
  categoryController.updateCategory
);

router.patch(
  "/:id/toggle-status",
  authenticate,
  authorize("ADMIN", "MODERATOR"),
  strictLimiter,
  categoryValidation.toggleCategoryStatus,
  categoryController.toggleCategoryStatus
);

router.put(
  "/reorder",
  authenticate,
  authorize("ADMIN", "MODERATOR"),
  strictLimiter,
  categoryValidation.reorderCategories,
  categoryController.reorderCategories
);

// Admin only routes
router.delete(
  "/:id",
  authenticate,
  authorize(["ADMIN"]),
  strictLimiter,
  categoryValidation.deleteCategory,
  categoryController.deleteCategory
);

module.exports = router;
