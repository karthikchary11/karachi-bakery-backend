const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { 
  validateOrder, 
  validateOrderStatus, 
  validateId, 
  validateFactoryId, 
  validatePagination,
  validateDateRange 
} = require('../middleware/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting to all order routes
router.use(apiLimiter);

// Apply authentication to all routes
router.use(authenticateToken);

// GET /api/orders - Get all orders
router.get('/', 
  validatePagination, 
  validateDateRange, 
  orderController.getAllOrders
);

// GET /api/orders/:id - Get order by ID
router.get('/:id', 
  validateId, 
  orderController.getOrderById
);

// POST /api/orders - Create new order
router.post('/', 
  validateOrder, 
  orderController.createOrder
);

// PUT /api/orders/:id/status - Update order status
router.put('/:id/status', 
  validateId, 
  validateOrderStatus, 
  orderController.updateOrderStatus
);

// GET /api/orders/factory/:factoryId - Get orders by factory
router.get('/factory/:factoryId', 
  authorize('admin', 'factory'), 
  validateFactoryId, 
  validatePagination, 
  orderController.getOrdersByFactory
);

// GET /api/orders/branch/:branch - Get orders by branch
router.get('/branch/:branch', 
  validatePagination, 
  orderController.getOrdersByBranch
);

module.exports = router;
