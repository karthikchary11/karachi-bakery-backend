const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { 
  validateFactoryId, 
  validateDateRange 
} = require('../middleware/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const { readLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting to all analytics routes
router.use(readLimiter);

// Apply authentication to all routes
router.use(authenticateToken);

// GET /api/analytics/overview - Get analytics overview (Admin only)
router.get('/overview', 
  authorize('admin'), 
  validateDateRange, 
  analyticsController.getAnalyticsOverview
);

// GET /api/analytics/factory/:factoryId - Get factory analytics
router.get('/factory/:factoryId', 
  authorize('admin', 'factory'), 
  validateFactoryId, 
  validateDateRange, 
  analyticsController.getFactoryAnalytics
);

// GET /api/analytics/revenue - Get revenue analytics (Admin only)
router.get('/revenue', 
  authorize('admin'), 
  validateDateRange, 
  analyticsController.getRevenueAnalytics
);

// GET /api/analytics/products - Get product analytics
router.get('/products', 
  validateDateRange, 
  analyticsController.getProductAnalytics
);

module.exports = router;
