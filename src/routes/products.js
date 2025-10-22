const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { 
  validateProduct, 
  validateId, 
  validatePagination 
} = require('../middleware/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const { readLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting to all product routes
router.use(readLimiter);

// Apply authentication to all routes
router.use(authenticateToken);

// GET /api/products - Get all products
router.get('/', 
  validatePagination, 
  productController.getAllProducts
);

// GET /api/products/categories - Get all categories
router.get('/categories', 
  productController.getAllCategories
);

// GET /api/products/category/:category - Get products by category
router.get('/category/:category', 
  validatePagination, 
  productController.getProductsByCategory
);

// GET /api/products/:id - Get product by ID
router.get('/:id', 
  validateId, 
  productController.getProductById
);

// POST /api/products - Create new product (Admin/Factory only)
router.post('/', 
  authorize('admin', 'factory'), 
  validateProduct, 
  productController.createProduct
);

// PUT /api/products/:id - Update product (Admin/Factory only)
router.put('/:id', 
  authorize('admin', 'factory'), 
  validateId, 
  productController.updateProduct
);

// DELETE /api/products/:id - Delete product (Admin only)
router.delete('/:id', 
  authorize('admin'), 
  validateId, 
  productController.deleteProduct
);

module.exports = router;
