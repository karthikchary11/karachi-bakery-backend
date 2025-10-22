const express = require('express');
const router = express.Router();
const factoryController = require('../controllers/factoryController');
const { 
  validateFactory, 
  validateFactoryId, 
  validatePagination,
  validateDateRange 
} = require('../middleware/validation');
const { authenticateToken, authorize, authorizeFactory } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting to all factory routes
router.use(apiLimiter);

// Apply authentication to all routes
router.use(authenticateToken);

// GET /api/factories - Get all factories
router.get('/', 
  validatePagination, 
  factoryController.getAllFactories
);

// GET /api/factories/:id - Get factory by ID
router.get('/:id', 
  validateFactoryId, 
  factoryController.getFactoryById
);

// POST /api/factories - Create new factory (Admin only)
router.post('/', 
  authorize('admin'), 
  validateFactory, 
  factoryController.createFactory
);

// PUT /api/factories/:id - Update factory (Admin only)
router.put('/:id', 
  authorize('admin'), 
  validateFactoryId, 
  factoryController.updateFactory
);

// DELETE /api/factories/:id - Delete factory (Admin only)
router.delete('/:id', 
  authorize('admin'), 
  validateFactoryId, 
  factoryController.deleteFactory
);

// GET /api/factories/:factoryId/orders - Get factory orders
router.get('/:factoryId/orders', 
  authorizeFactory, 
  validateFactoryId, 
  validatePagination, 
  factoryController.getFactoryOrders
);

// GET /api/factories/:factoryId/analytics - Get factory analytics
router.get('/:factoryId/analytics', 
  authorizeFactory, 
  validateFactoryId, 
  validateDateRange, 
  factoryController.getFactoryAnalytics
);

module.exports = router;
