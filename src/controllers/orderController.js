const { Order, OrderItem, User, Product, Factory } = require('../models');
const { Op } = require('sequelize');
const notificationService = require('../services/notificationService');

// Generate unique order ID
const generateOrderId = () => {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substr(2, 5).toUpperCase();
  return `KB${timestamp.slice(-6)}${random}`;
};

// Get all orders
const getAllOrders = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      payment_status,
      user_id,
      date_from,
      date_to 
    } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (status) whereClause.status = status;
    if (payment_status) whereClause.payment_status = payment_status;
    if (user_id) whereClause.user_id = user_id;

    const dateFilter = {};
    if (date_from) dateFilter[Op.gte] = new Date(date_from);
    if (date_to) dateFilter[Op.lte] = new Date(date_to);
    if (Object.keys(dateFilter).length > 0) {
      whereClause.order_date = dateFilter;
    }

    const { count, rows: orders } = await Order.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'role', 'location', 'branch']
        },
        {
          model: OrderItem,
          as: 'orderItems',
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['id', 'name', 'category', 'price']
            },
            {
              model: Factory,
              as: 'factory',
              attributes: ['id', 'name', 'category', 'location']
            }
          ]
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get order by ID
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'role', 'location', 'branch']
        },
        {
          model: OrderItem,
          as: 'orderItems',
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['id', 'name', 'description', 'category', 'price', 'image']
            },
            {
              model: Factory,
              as: 'factory',
              attributes: ['id', 'name', 'category', 'location']
            }
          ]
        }
      ]
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: order
    });

  } catch (error) {
    console.error('Get order by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Create new order
const createOrder = async (req, res) => {
  try {
    const { user_id, items, delivery_date, notes } = req.body;

    // Validate required fields
    if (!user_id || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'User ID and items are required'
      });
    }

    // Validate user exists
    const user = await User.findByPk(user_id);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'User not found'
      });
    }

    // Validate products and calculate total
    let totalAmount = 0;
    const validatedItems = [];

    for (const item of items) {
      const { product_id, quantity } = item;

      if (!product_id || !quantity || quantity <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Valid product_id and quantity are required'
        });
      }

      const product = await Product.findByPk(product_id, {
        include: [{
          model: Factory,
          as: 'factory'
        }]
      });

      if (!product || !product.is_active) {
        return res.status(400).json({
          success: false,
          message: `Product with ID ${product_id} not found or inactive`
        });
      }

      const itemTotal = product.price * quantity;
      totalAmount += itemTotal;

      validatedItems.push({
        product_id,
        factory_id: product.factory_id,
        quantity,
        unit_price: product.price,
        total_price: itemTotal
      });
    }

    // Create order
    const order = await Order.create({
      order_id: generateOrderId(),
      user_id,
      total_amount: totalAmount,
      delivery_date,
      notes
    });

    // Create order items
    const orderItems = await Promise.all(
      validatedItems.map(item =>
        OrderItem.create({
          order_id: order.id,
          ...item
        })
      )
    );

    // Get complete order with all details
    const completeOrder = await Order.findByPk(order.id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'role', 'location', 'branch']
        },
        {
          model: OrderItem,
          as: 'orderItems',
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['id', 'name', 'category', 'price']
            },
            {
              model: Factory,
              as: 'factory',
              attributes: ['id', 'name', 'category', 'location']
            }
          ]
        }
      ]
    });

    // Send sound alerts to relevant factories
    const factoryAlerts = new Map();
    orderItems.forEach(item => {
      if (!factoryAlerts.has(item.factory_id)) {
        factoryAlerts.set(item.factory_id, []);
      }
      factoryAlerts.get(item.factory_id).push({
        productName: item.product.name,
        quantity: item.quantity,
        totalPrice: item.total_price
      });
    });

    // Send notifications to each factory
    for (const [factoryId, items] of factoryAlerts) {
      notificationService.sendSoundAlert(factoryId, 'new-order', {
        orderId: order.order_id,
        items,
        totalAmount: order.total_amount,
        user: user.name
      });
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: completeOrder
    });

  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Update order status
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, payment_status } = req.body;

    const order = await Order.findByPk(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Validate status values
    const validStatuses = ['pending', 'confirmed', 'packed', 'delivered', 'cancelled'];
    const validPaymentStatuses = ['pending', 'paid', 'failed'];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value'
      });
    }

    if (payment_status && !validPaymentStatuses.includes(payment_status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment_status value'
      });
    }

    // Update order
    const updateData = {};
    if (status) updateData.status = status;
    if (payment_status) updateData.payment_status = payment_status;

    await order.update(updateData);

    // Send sound alert for status changes
    if (status === 'packed') {
      const orderItems = await OrderItem.findAll({
        where: { order_id: order.id },
        include: [{
          model: Factory,
          as: 'factory'
        }]
      });

      const factoryAlerts = new Set();
      orderItems.forEach(item => {
        factoryAlerts.add(item.factory_id);
      });

      // Send packed notification to all relevant factories
      for (const factoryId of factoryAlerts) {
        notificationService.sendSoundAlert(factoryId, 'order-packed', {
          orderId: order.order_id,
          status: status
        });
      }
    }

    // Get updated order
    const updatedOrder = await Order.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'role', 'location', 'branch']
        },
        {
          model: OrderItem,
          as: 'orderItems',
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['id', 'name', 'category', 'price']
            },
            {
              model: Factory,
              as: 'factory',
              attributes: ['id', 'name', 'category', 'location']
            }
          ]
        }
      ]
    });

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: updatedOrder
    });

  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get orders by factory
const getOrdersByFactory = async (req, res) => {
  try {
    const { factoryId } = req.params;
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = { factory_id: factoryId };
    if (status) whereClause.status = status;

    const { count, rows: orderItems } = await OrderItem.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Order,
          as: 'order',
          include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'name', 'email', 'role', 'location', 'branch']
          }]
        },
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        orderItems,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get orders by factory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get orders by branch
const getOrdersByBranch = async (req, res) => {
  try {
    const { branch } = req.params;
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (status) whereClause.status = status;

    const { count, rows: orders } = await Order.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          where: { branch },
          attributes: ['id', 'name', 'email', 'role', 'location', 'branch']
        },
        {
          model: OrderItem,
          as: 'orderItems',
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['id', 'name', 'category', 'price']
            },
            {
              model: Factory,
              as: 'factory',
              attributes: ['id', 'name', 'category', 'location']
            }
          ]
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        branch,
        orders,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get orders by branch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

module.exports = {
  getAllOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  getOrdersByFactory,
  getOrdersByBranch
};
