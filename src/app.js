const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const http = require('http');
const path = require('path');

// Import configuration
const config = require('../config/config');

// Import database
const { testConnection, syncDatabase } = require('./utils/database');

// Import middleware
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { generalLimiter } = require('./middleware/rateLimiter');

// Import notification service
const notificationService = require('./services/notificationService');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const factoryRoutes = require('./routes/factories');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const inventoryRoutes = require('./routes/inventory');
const analyticsRoutes = require('./routes/analytics');

// Create Express app
const app = express();

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket notification service
notificationService.initialize(server);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "ws:", "wss:"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
}));

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://yourdomain.com'] // Replace with your frontend domain
    : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:8080', 'http://127.0.0.1:3000', 'http://127.0.0.1:8080'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Compression middleware
app.use(compression());

// Rate limiting
app.use(generalLimiter);

// Logging middleware
if (config.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use('/public', express.static(path.join(__dirname, '../public')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Karachi Bakery API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: config.NODE_ENV
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/factories', factoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/analytics', analyticsRoutes);

// WebSocket connection info endpoint
app.get('/api/ws/info', (req, res) => {
  const wsStats = notificationService.getStats();
  res.json({
    success: true,
    data: {
      wsEnabled: config.SOUND_ALERTS.ENABLED,
      wsPort: config.WS_PORT,
      connections: wsStats,
      soundAlerts: {
        enabled: config.SOUND_ALERTS.ENABLED,
        volume: config.SOUND_ALERTS.DEFAULT_VOLUME
      }
    }
  });
});

// Test sound alert endpoint (for development)
if (config.NODE_ENV === 'development') {
  app.post('/api/test/sound-alert', (req, res) => {
    const { factoryId, soundType } = req.body;
    
    if (!factoryId) {
      return res.status(400).json({
        success: false,
        message: 'Factory ID is required'
      });
    }

    notificationService.testSoundAlert(factoryId, soundType);
    
    res.json({
      success: true,
      message: 'Test sound alert sent',
      factoryId,
      soundType: soundType || 'system-alert'
    });
  });

  // Rate limit reset endpoint (development only)
  app.post('/api/reset-rate-limit', (req, res) => {
    // Clear all rate limit stores
    const rateLimit = require('express-rate-limit');
    const stores = rateLimit.store || {};
    
    // Reset all stores
    Object.keys(stores).forEach(key => {
      if (stores[key] && typeof stores[key].resetAll === 'function') {
        stores[key].resetAll();
      }
    });
    
    res.json({
      success: true,
      message: 'Rate limit cache cleared',
      timestamp: new Date().toISOString()
    });
  });
}

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// Database connection and server startup
const startServer = async () => {
  try {
    // Test database connection
    await testConnection();
    console.log('✅ Database connection established');

    // Sync database (create tables if they don't exist)
    await syncDatabase();
    console.log('✅ Database synchronized');

    // Start server
    server.listen(config.PORT, () => {
      console.log(`🚀 Karachi Bakery API server running on port ${config.PORT}`);
      console.log(`🔊 WebSocket server running on port ${config.WS_PORT}`);
      console.log(`🌍 Environment: ${config.NODE_ENV}`);
      console.log(`📊 Sound alerts: ${config.SOUND_ALERTS.ENABLED ? 'Enabled' : 'Disabled'}`);
      console.log(`🔗 API Base URL: http://localhost:${config.PORT}/api`);
      console.log(`🔌 WebSocket URL: ws://localhost:${config.WS_PORT}/ws`);
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
const gracefulShutdown = (signal) => {
  console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
  
  server.close(() => {
    console.log('✅ HTTP server closed');
    
    // Close WebSocket connections
    notificationService.close();
    console.log('✅ WebSocket server closed');
    
    console.log('👋 Server shutdown complete');
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    console.error('❌ Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
startServer();

module.exports = app;
