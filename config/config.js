require('dotenv').config({ path: './config.env' });

module.exports = {
  // Server Configuration
  PORT: process.env.PORT || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // Database Configuration
  DB: {
    HOST: process.env.DB_HOST,
    PORT: process.env.DB_PORT,
    NAME: process.env.DB_NAME,
    USER: process.env.DB_USER,
    PASSWORD: process.env.DB_PASSWORD
  },
  
  // JWT Configuration
  JWT: {
    SECRET: process.env.JWT_SECRET || 'karachi_bakery_default_secret',
    EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h'
  },
  
  // WebSocket Configuration
  WS_PORT: process.env.WS_PORT || 3001,
  
  // File Upload Configuration
  UPLOAD: {
    PATH: process.env.UPLOAD_PATH || './public/uploads',
    MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE) || 5242880 // 5MB
  },
  
  // Rate Limiting Configuration
  RATE_LIMIT: {
    WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 minutes
    MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 1000 // Increased for development
  },
  
  // Sound Alerts Configuration
  SOUND_ALERTS: {
    ENABLED: process.env.SOUND_ALERTS_ENABLED === 'true',
    DEFAULT_VOLUME: parseFloat(process.env.DEFAULT_SOUND_VOLUME) || 0.7
  }
};
