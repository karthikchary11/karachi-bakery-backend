const { body, param, query, validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// User validation rules
const validateUser = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email address is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .isIn(['admin', 'franchise', 'factory'])
    .withMessage('Role must be admin, franchise, or factory'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Location must not exceed 255 characters'),
  body('factory_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Factory ID must be a positive integer'),
  body('branch')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Branch must not exceed 255 characters'),
  handleValidationErrors
];

// Factory validation rules
const validateFactory = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),
  body('category')
    .isIn(['chocolate', 'biscuits', 'cakes', 'sweets', 'namkeen', 'gift_hamper'])
    .withMessage('Category must be one of: chocolate, biscuits, cakes, sweets, namkeen, gift_hamper'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email address is required'),
  body('location')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Location must be between 2 and 255 characters'),
  body('branches')
    .optional()
    .isArray()
    .withMessage('Branches must be an array'),
  handleValidationErrors
];

// Product validation rules
const validateProduct = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('category')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Category must be between 2 and 100 characters'),
  body('image')
    .optional()
    .isURL()
    .withMessage('Image must be a valid URL'),
  body('factory_id')
    .isInt({ min: 1 })
    .withMessage('Factory ID must be a positive integer'),
  body('packaging')
    .optional()
    .isIn(['tray', 'box'])
    .withMessage('Packaging must be either tray or box'),
  // Custom validation for sweets products
  (req, res, next) => {
    const { category, packaging } = req.body;
    
    // Validate packaging for sweets
    if (category && category.toLowerCase() === 'sweets') {
      if (!packaging) {
        return res.status(400).json({
          success: false,
          message: 'Packaging is required for sweets products'
        });
      }
      
      if (!['tray', 'box'].includes(packaging.toLowerCase())) {
        return res.status(400).json({
          success: false,
          message: 'Packaging must be either tray or box'
        });
      }
    }
    
    next();
  },
  handleValidationErrors
];

// Order validation rules
const validateOrder = [
  body('user_id')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('Items array is required and must not be empty'),
  body('items.*.product_id')
    .isInt({ min: 1 })
    .withMessage('Product ID must be a positive integer'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be a positive integer'),
  body('delivery_date')
    .optional()
    .isISO8601()
    .withMessage('Delivery date must be a valid date'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must not exceed 500 characters'),
  handleValidationErrors
];

// Order status validation
const validateOrderStatus = [
  body('status')
    .optional()
    .isIn(['pending', 'confirmed', 'packed', 'delivered', 'cancelled'])
    .withMessage('Status must be pending, confirmed, packed, delivered, or cancelled'),
  body('payment_status')
    .optional()
    .isIn(['pending', 'paid', 'failed'])
    .withMessage('Payment status must be pending, paid, or failed'),
  handleValidationErrors
];

// Inventory validation rules
const validateInventory = [
  body('product_id')
    .isInt({ min: 1 })
    .withMessage('Product ID must be a positive integer'),
  body('factory_id')
    .isInt({ min: 1 })
    .withMessage('Factory ID must be a positive integer'),
  body('branch')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Branch must be between 2 and 255 characters'),
  body('stock_quantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock quantity must be a non-negative integer'),
  body('min_stock_level')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Min stock level must be a non-negative integer'),
  body('max_stock_level')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Max stock level must be a positive integer'),
  handleValidationErrors
];

// Stock update validation
const validateStockUpdate = [
  body('stock_quantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock quantity must be a non-negative integer'),
  body('min_stock_level')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Min stock level must be a non-negative integer'),
  body('max_stock_level')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Max stock level must be a positive integer'),
  handleValidationErrors
];

// Bulk stock update validation
const validateBulkStockUpdate = [
  body('updates')
    .isArray({ min: 1 })
    .withMessage('Updates array is required and must not be empty'),
  body('updates.*.id')
    .isInt({ min: 1 })
    .withMessage('ID must be a positive integer'),
  body('updates.*.stock_quantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock quantity must be a non-negative integer'),
  body('updates.*.min_stock_level')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Min stock level must be a non-negative integer'),
  body('updates.*.max_stock_level')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Max stock level must be a positive integer'),
  handleValidationErrors
];

// Registration validation (public registration)
const validateRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email address is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .isIn(['franchise', 'factory'])
    .withMessage('Role must be franchise or factory (admin cannot self-register)'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Location must not exceed 255 characters'),
  body('factory_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Factory ID must be a positive integer'),
  body('branch')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Branch must not exceed 255 characters'),
  handleValidationErrors
];

// Login validation
const validateLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email address is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

// Password change validation
const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),
  handleValidationErrors
];

// ID parameter validation
const validateId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID must be a positive integer'),
  handleValidationErrors
];

// Factory ID parameter validation
const validateFactoryId = [
  param('factoryId')
    .isInt({ min: 1 })
    .withMessage('Factory ID must be a positive integer'),
  handleValidationErrors
];

// Pagination validation
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

// Date range validation
const validateDateRange = [
  query('date_from')
    .optional()
    .isISO8601()
    .withMessage('Date from must be a valid date'),
  query('date_to')
    .optional()
    .isISO8601()
    .withMessage('Date to must be a valid date'),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateUser,
  validateFactory,
  validateProduct,
  validateOrder,
  validateOrderStatus,
  validateInventory,
  validateStockUpdate,
  validateBulkStockUpdate,
  validateRegistration,
  validateLogin,
  validatePasswordChange,
  validateId,
  validateFactoryId,
  validatePagination,
  validateDateRange
};
