const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { 
  validateUser, 
  validatePasswordChange, 
  validateId, 
  validatePagination 
} = require('../middleware/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting to all user routes
router.use(apiLimiter);

// Apply authentication to all routes
router.use(authenticateToken);

// GET /api/users - Get all users (Admin only)
router.get('/', 
  authorize('admin'), 
  validatePagination, 
  userController.getAllUsers
);

// GET /api/users/pending - Get pending users (Admin only)
router.get('/pending', 
  authorize('admin'), 
  validatePagination, 
  userController.getPendingUsers
);

// GET /api/users/:id - Get user by ID
router.get('/:id', 
  validateId, 
  userController.getUserById
);

// POST /api/users - Create new user (Admin only)
router.post('/', 
  authorize('admin'), 
  validateUser, 
  userController.createUser
);

// PUT /api/users/:id - Update user
router.put('/:id', 
  validateId, 
  userController.updateUser
);

// DELETE /api/users/:id - Delete user (Admin only)
router.delete('/:id', 
  authorize('admin'), 
  validateId, 
  userController.deleteUser
);

// PUT /api/users/:id/change-password - Change password
router.put('/:id/change-password', 
  validateId, 
  validatePasswordChange, 
  userController.changePassword
);

// PUT /api/users/:id/approve - Approve user (Admin only)
router.put('/:id/approve', 
  authorize('admin'), 
  validateId, 
  userController.approveUser
);

// PUT /api/users/:id/reject - Reject user (Admin only)
router.put('/:id/reject', 
  authorize('admin'), 
  validateId, 
  userController.rejectUser
);

module.exports = router;
