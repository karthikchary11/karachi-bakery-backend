const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { 
  validateInventory, 
  validateStockUpdate, 
  validateBulkStockUpdate, 
  validateId, 
  validateFactoryId, 
  validatePagination 
} = require('../middleware/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting to all inventory routes
router.use(apiLimiter);

// Apply authentication to all routes
router.use(authenticateToken);

// GET /api/inventory - Get all inventory
router.get('/', 
  validatePagination, 
  inventoryController.getAllInventory
);

// GET /api/inventory/low-stock - Get low stock items
router.get('/low-stock', 
  inventoryController.getLowStockItems
);

// GET /api/inventory/factory/:factoryId - Get inventory by factory
router.get('/factory/:factoryId', 
  authorize('admin', 'factory'), 
  validateFactoryId, 
  inventoryController.getInventoryByFactory
);

// POST /api/inventory - Create inventory record (Admin/Factory only)
router.post('/', 
  authorize('admin', 'factory'), 
  validateInventory, 
  inventoryController.createInventory
);

// PUT /api/inventory/:id/stock - Update stock quantity
router.put('/:id/stock', 
  authorize('admin', 'factory'), 
  validateId, 
  validateStockUpdate, 
  inventoryController.updateStock
);

// PUT /api/inventory/bulk-update - Bulk update stock
router.put('/bulk-update', 
  authorize('admin', 'factory'), 
  validateBulkStockUpdate, 
  inventoryController.bulkUpdateStock
);

module.exports = router;
