const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const config = require('../../config/config');

// General rate limiter
const generalLimiter = rateLimit({
  windowMs: config.RATE_LIMIT.WINDOW_MS,
  max: config.RATE_LIMIT.MAX_REQUESTS,
  message: {
    success: false,
    message: 'Too many requests, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many requests, please try again later',
      retryAfter: Math.round(config.RATE_LIMIT.WINDOW_MS / 1000)
    });
  }
});

// Strict rate limiter for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // 50 attempts per window (increased for testing)
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many authentication attempts, please try again later',
      retryAfter: 15 * 60 // 15 minutes in seconds
    });
  }
});

// Moderate rate limiter for API endpoints
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // 1000 requests per window (increased for development)
  message: {
    success: false,
    message: 'Too many API requests, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many API requests, please try again later',
      retryAfter: Math.round(15 * 60) // 15 minutes in seconds
    });
  }
});

// Lenient rate limiter for read operations
const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10000, // 10000 requests per window (very high for development)
  message: {
    success: false,
    message: 'Too many read requests, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development mode or for localhost
    return config.NODE_ENV === 'development' || req.ip === '127.0.0.1' || req.ip === '::1';
  },
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many read requests, please try again later',
      retryAfter: Math.round(15 * 60) // 15 minutes in seconds
    });
  }
});

// Speed limiter for gradual slowdown
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 50, // Start slowing down after 50 requests
  delayMs: 500, // Add 500ms delay per request after delayAfter
  maxDelayMs: 20000, // Maximum delay of 20 seconds
  skipSuccessfulRequests: true,
  onLimitReached: (req, res, options) => {
    console.log(`Speed limit reached for IP: ${req.ip}`);
  }
});

// Create custom rate limiter
const createCustomLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message: message || 'Too many requests, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message: message || 'Too many requests, please try again later',
        retryAfter: Math.round(windowMs / 1000)
      });
    }
  });
};

// IP-based rate limiter for specific endpoints
const ipBasedLimiter = (maxRequests, windowMs = 15 * 60 * 1000) => {
  return rateLimit({
    windowMs,
    max: maxRequests,
    keyGenerator: (req) => {
      return req.ip;
    },
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false
  });
};

// User-based rate limiter (requires authentication)
const userBasedLimiter = (maxRequests, windowMs = 15 * 60 * 1000) => {
  return rateLimit({
    windowMs,
    max: maxRequests,
    keyGenerator: (req) => {
      return req.user ? req.user.userId.toString() : req.ip;
    },
    message: {
      success: false,
      message: 'Too many requests, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Skip rate limiting for admin users
      return req.user && req.user.role === 'admin';
    }
  });
};

module.exports = {
  generalLimiter,
  authLimiter,
  apiLimiter,
  readLimiter,
  speedLimiter,
  createCustomLimiter,
  ipBasedLimiter,
  userBasedLimiter
};
