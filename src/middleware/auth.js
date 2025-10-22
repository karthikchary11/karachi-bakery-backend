const jwt = require('jsonwebtoken');
const { User } = require('../models');
const config = require('../../config/config');

// JWT Authentication middleware
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, config.JWT.SECRET);
    
    // Check if user still exists and is active
    const user = await User.findByPk(decoded.userId, {
      where: { is_active: true }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found or inactive'
      });
    }

    // Add user info to request
    req.user = {
      userId: user.id,
      role: user.role,
      factoryId: user.factory_id,
      email: user.email
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Authentication failed'
    });
  }
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }

    next();
  };
};

// Factory-specific authorization
const authorizeFactory = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  // Admin can access all factories
  if (req.user.role === 'admin') {
    return next();
  }

  // Factory users can only access their own factory
  const requestedFactoryId = req.params.factoryId || req.params.id;
  
  if (req.user.role === 'factory' && req.user.factoryId != requestedFactoryId) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this factory'
    });
  }

  next();
};

// Optional authentication (for public endpoints that can benefit from user context)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, config.JWT.SECRET);
      const user = await User.findByPk(decoded.userId, {
        where: { is_active: true }
      });

      if (user) {
        req.user = {
          userId: user.id,
          role: user.role,
          factoryId: user.factory_id,
          email: user.email
        };
      }
    }

    next();
  } catch (error) {
    // Continue without authentication for optional auth
    next();
  }
};

module.exports = {
  authenticateToken,
  authorize,
  authorizeFactory,
  optionalAuth
};
