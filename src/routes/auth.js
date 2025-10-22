const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateLogin, validateRegistration } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimiter');
const { authenticateToken } = require('../middleware/auth');

// Apply rate limiting to all auth routes
router.use(authLimiter);

// POST /api/auth/register - Public registration (no auth required)
router.post('/register', validateRegistration, authController.register);

// POST /api/auth/login
router.post('/login', validateLogin, authController.login);

// POST /api/auth/logout
router.post('/logout', authenticateToken, authController.logout);

// POST /api/auth/refresh
router.post('/refresh', authController.refreshToken);

// GET /api/auth/profile
router.get('/profile', authenticateToken, authController.getProfile);

module.exports = router;
