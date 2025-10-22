const { sequelize } = require('../utils/database');

// Import all models
const User = require('./User');
const Factory = require('./Factory');
const Product = require('./Product');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const Inventory = require('./Inventory');
const Analytics = require('./Analytics');

// Define associations
// User associations
User.belongsTo(Factory, { foreignKey: 'factory_id', as: 'factory' });
Factory.hasMany(User, { foreignKey: 'factory_id', as: 'users' });

// Product associations
Product.belongsTo(Factory, { foreignKey: 'factory_id', as: 'factory' });
Factory.hasMany(Product, { foreignKey: 'factory_id', as: 'products' });

// Order associations
Order.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(Order, { foreignKey: 'user_id', as: 'orders' });

Order.hasMany(OrderItem, { foreignKey: 'order_id', as: 'orderItems' });
OrderItem.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });

// OrderItem associations
OrderItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
Product.hasMany(OrderItem, { foreignKey: 'product_id', as: 'orderItems' });

OrderItem.belongsTo(Factory, { foreignKey: 'factory_id', as: 'factory' });
Factory.hasMany(OrderItem, { foreignKey: 'factory_id', as: 'orderItems' });

// Inventory associations
Inventory.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
Product.hasMany(Inventory, { foreignKey: 'product_id', as: 'inventory' });

Inventory.belongsTo(Factory, { foreignKey: 'factory_id', as: 'factory' });
Factory.hasMany(Inventory, { foreignKey: 'factory_id', as: 'inventory' });

// Analytics associations
Analytics.belongsTo(Factory, { foreignKey: 'factory_id', as: 'factory' });
Factory.hasMany(Analytics, { foreignKey: 'factory_id', as: 'analytics' });

// Export all models and sequelize instance
module.exports = {
  sequelize,
  User,
  Factory,
  Product,
  Order,
  OrderItem,
  Inventory,
  Analytics
};
