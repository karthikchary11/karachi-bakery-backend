// Application constants

// Order statuses
const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PACKED: 'packed',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled'
};

// Payment statuses
const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed'
};

// User roles
const USER_ROLES = {
  ADMIN: 'admin',
  FRANCHISE: 'franchise',
  FACTORY: 'factory'
};

// Factory types
const FACTORY_TYPES = {
  MAIN: 'main',
  BRANCH: 'branch',
  FRANCHISE: 'franchise'
};

// Order item statuses
const ORDER_ITEM_STATUS = {
  PENDING: 'pending',
  PACKED: 'packed',
  READY: 'ready'
};

// Sound alert types
const SOUND_ALERTS = {
  NEW_ORDER: 'new-order',
  ORDER_PACKED: 'order-packed',
  LOW_STOCK: 'low-stock',
  ORDER_READY: 'order-ready',
  SYSTEM_ALERT: 'system-alert'
};

// Product categories (Karachi Bakery categories)
const PRODUCT_CATEGORIES = [
  'biscuits',
  'cakes',
  'chocolate', 
  'namkeen',
  'sweets',
  'gift_hamper'
];

// HTTP status codes
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500
};

// Pagination defaults
const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100
};

// File upload limits
const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  UPLOAD_PATH: './public/uploads'
};

// Database constraints
const DB_CONSTRAINTS = {
  MAX_STRING_LENGTH: 255,
  MAX_TEXT_LENGTH: 1000,
  MAX_EMAIL_LENGTH: 255,
  MIN_PASSWORD_LENGTH: 6,
  MAX_PASSWORD_LENGTH: 255
};

// Rate limiting
const RATE_LIMITS = {
  AUTH_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  AUTH_MAX_ATTEMPTS: 5,
  API_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  API_MAX_REQUESTS: 100,
  READ_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  READ_MAX_REQUESTS: 200
};

// JWT settings
const JWT_SETTINGS = {
  EXPIRES_IN: '24h',
  ALGORITHM: 'HS256'
};

// WebSocket events
const WS_EVENTS = {
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  REGISTER: 'register',
  PING: 'ping',
  PONG: 'pong',
  SOUND_ALERT: 'sound_alert',
  ERROR: 'error'
};

// Analytics periods
const ANALYTICS_PERIODS = {
  DAYS: 'days',
  WEEKS: 'weeks',
  MONTHS: 'months',
  YEARS: 'years'
};

// Inventory levels
const INVENTORY_LEVELS = {
  DEFAULT_MIN_STOCK: 10,
  DEFAULT_MAX_STOCK: 1000,
  CRITICAL_STOCK_THRESHOLD: 5
};

// Error messages
const ERROR_MESSAGES = {
  UNAUTHORIZED: 'Authentication required',
  FORBIDDEN: 'Insufficient permissions',
  NOT_FOUND: 'Resource not found',
  VALIDATION_FAILED: 'Validation failed',
  DUPLICATE_ENTRY: 'Resource already exists',
  INVALID_CREDENTIALS: 'Invalid email or password',
  TOKEN_EXPIRED: 'Token expired',
  INVALID_TOKEN: 'Invalid token',
  SERVER_ERROR: 'Internal server error',
  DATABASE_ERROR: 'Database operation failed',
  FILE_UPLOAD_ERROR: 'File upload failed',
  RATE_LIMIT_EXCEEDED: 'Too many requests'
};

// Success messages
const SUCCESS_MESSAGES = {
  CREATED: 'Resource created successfully',
  UPDATED: 'Resource updated successfully',
  DELETED: 'Resource deleted successfully',
  LOGIN_SUCCESS: 'Login successful',
  LOGOUT_SUCCESS: 'Logout successful',
  PASSWORD_CHANGED: 'Password changed successfully',
  ORDER_CREATED: 'Order created successfully',
  ORDER_UPDATED: 'Order updated successfully',
  STOCK_UPDATED: 'Stock updated successfully',
  SOUND_ALERT_SENT: 'Sound alert sent successfully'
};

// API response structure
const API_RESPONSE = {
  SUCCESS: {
    success: true,
    message: '',
    data: null,
    pagination: null
  },
  ERROR: {
    success: false,
    message: '',
    errors: null
  }
};

// Date formats
const DATE_FORMATS = {
  ISO: 'YYYY-MM-DDTHH:mm:ss.sssZ',
  DATE_ONLY: 'YYYY-MM-DD',
  TIME_ONLY: 'HH:mm:ss',
  DISPLAY: 'MMM DD, YYYY HH:mm'
};

// Currency settings
const CURRENCY = {
  DEFAULT: 'INR',
  SYMBOL: '₹',
  DECIMAL_PLACES: 2
};

// Notification settings
const NOTIFICATION_SETTINGS = {
  SOUND_ENABLED: true,
  DEFAULT_VOLUME: 0.7,
  MAX_RETRY_ATTEMPTS: 3,
  RETRY_DELAY_MS: 1000
};

module.exports = {
  ORDER_STATUS,
  PAYMENT_STATUS,
  USER_ROLES,
  FACTORY_TYPES,
  ORDER_ITEM_STATUS,
  SOUND_ALERTS,
  PRODUCT_CATEGORIES,
  HTTP_STATUS,
  PAGINATION,
  FILE_UPLOAD,
  DB_CONSTRAINTS,
  RATE_LIMITS,
  JWT_SETTINGS,
  WS_EVENTS,
  ANALYTICS_PERIODS,
  INVENTORY_LEVELS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  API_RESPONSE,
  DATE_FORMATS,
  CURRENCY,
  NOTIFICATION_SETTINGS
};
