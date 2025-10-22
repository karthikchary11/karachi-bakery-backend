# 🥖 Karachi Bakery Backend API

A comprehensive backend system for Karachi Bakery with real-time WebSocket sound alerts for factory dashboards.

## 🚀 Features

- **Complete CRUD Operations** for Users, Factories, Products, Orders, and Inventory
- **Real-time WebSocket Notifications** with sound alerts
- **Role-based Authentication** (Admin, Factory, Franchise)
- **Advanced Analytics** and reporting
- **Inventory Management** with low-stock alerts
- **Order Management** with status tracking
- **Rate Limiting** and security middleware
- **Database Integration** with MySQL/PostgreSQL
- **Sound Alert System** for factory notifications

## 🏗️ Architecture

```
karachi-bakery-backend/
├── src/
│   ├── controllers/     # API controllers
│   ├── models/         # Sequelize models
│   ├── routes/         # Express routes
│   ├── middleware/     # Custom middleware
│   ├── services/       # Business logic services
│   ├── utils/          # Utility functions
│   └── app.js          # Main application file
├── config/             # Configuration files
├── public/             # Static files and sound alerts
└── package.json        # Dependencies
```

## 🔧 Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd karachi-bakery-backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Setup environment variables**
```bash
# Copy the config file
cp config.env .env

# Edit .env with your database credentials
# Database Configuration (from provided connection info)
DB_HOST=bytexldb.com
DB_PORT=5051
DB_NAME=db_43xmx2cag
DB_USER=user_43xmx2cag
DB_PASSWORD=p43xmx2cag
```

4. **Start the server**
```bash
# Development mode
npm run dev

# Production mode
npm start
```

## 📊 Database Schema

The system uses the following main entities:

- **Users** - Admin, Factory, and Franchise users
- **Factories** - Main, Branch, and Franchise locations
- **Products** - Bakery items with categories
- **Orders** - Customer orders with items
- **Order Items** - Individual products in orders
- **Inventory** - Stock management per factory/branch
- **Analytics** - Daily performance metrics

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile
- `POST /api/auth/refresh` - Refresh token

### Users
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user (Admin only)
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (Admin only)

### Factories
- `GET /api/factories` - Get all factories
- `GET /api/factories/:id` - Get factory by ID
- `POST /api/factories` - Create factory (Admin only)
- `PUT /api/factories/:id` - Update factory (Admin only)
- `GET /api/factories/:id/orders` - Get factory orders
- `GET /api/factories/:id/analytics` - Get factory analytics

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `GET /api/products/categories` - Get all categories
- `GET /api/products/category/:category` - Get products by category

### Orders
- `GET /api/orders` - Get all orders
- `GET /api/orders/:id` - Get order by ID
- `POST /api/orders` - Create new order
- `PUT /api/orders/:id/status` - Update order status
- `GET /api/orders/factory/:factoryId` - Get orders by factory
- `GET /api/orders/branch/:branch` - Get orders by branch

### Inventory
- `GET /api/inventory` - Get all inventory
- `GET /api/inventory/low-stock` - Get low stock items
- `GET /api/inventory/factory/:factoryId` - Get inventory by factory
- `PUT /api/inventory/:id/stock` - Update stock quantity
- `PUT /api/inventory/bulk-update` - Bulk update stock

### Analytics
- `GET /api/analytics/overview` - Get analytics overview (Admin only)
- `GET /api/analytics/factory/:factoryId` - Get factory analytics
- `GET /api/analytics/revenue` - Get revenue analytics (Admin only)
- `GET /api/analytics/products` - Get product analytics

## 🔊 WebSocket Sound Alerts

The system includes real-time WebSocket notifications with sound alerts:

### Sound Types
- `new-order` - New order received
- `order-packed` - Order packed confirmation
- `low-stock` - Low inventory warning
- `order-ready` - Order ready for pickup
- `system-alert` - General system alerts

### WebSocket Connection
```javascript
const ws = new WebSocket('ws://localhost:3001/ws');

// Register for factory notifications
ws.send(JSON.stringify({
  type: 'register',
  factory_id: 1
}));

// Listen for sound alerts
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'sound_alert') {
    const audio = new Audio(`/public/sounds/${data.sound}.mp3`);
    audio.volume = 0.7;
    audio.play();
  }
};
```

## 🛡️ Security Features

- **JWT Authentication** with role-based access control
- **Rate Limiting** to prevent abuse
- **Input Validation** using express-validator
- **CORS Protection** with configurable origins
- **Helmet Security** headers
- **SQL Injection Protection** via Sequelize ORM

## 📈 Analytics & Reporting

The system provides comprehensive analytics:

- **Daily/Weekly/Monthly** performance metrics
- **Factory-wise** analytics and comparisons
- **Product performance** tracking
- **Revenue analytics** with trends
- **Order status** distribution
- **Inventory levels** monitoring

## 🔧 Configuration

### Environment Variables
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_HOST=bytexldb.com
DB_PORT=5051
DB_NAME=db_43xmx2cag
DB_USER=user_43xmx2cag
DB_PASSWORD=p43xmx2cag

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=24h

# WebSocket Configuration
WS_PORT=3001

# Sound Alerts Configuration
SOUND_ALERTS_ENABLED=true
DEFAULT_SOUND_VOLUME=0.7
```

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Using PM2
```bash
npm install -g pm2
pm2 start src/app.js --name "karachi-bakery-api"
pm2 startup
pm2 save
```

## 📝 API Documentation

### Authentication
All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### Response Format
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "pagination": { ... }
}
```

### Error Format
```json
{
  "success": false,
  "message": "Error description",
  "errors": [ ... ]
}
```

## 🧪 Testing

### Test Sound Alerts (Development)
```bash
POST /api/test/sound-alert
{
  "factoryId": 1,
  "soundType": "new-order"
}
```

### Health Check
```bash
GET /health
```

## 📞 Support

For support and questions, please contact the development team.

## 📄 License

This project is licensed under the MIT License.

---

**Built with ❤️ for Karachi Bakery**
This is Express js backend with MySQL as DataBase
