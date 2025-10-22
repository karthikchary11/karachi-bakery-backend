const { Factory, User, Product, OrderItem, Analytics } = require('../models');
const { Op } = require('sequelize');

// Get all factories
const getAllFactories = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, is_active } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (category) whereClause.category = category;
    if (is_active !== undefined) whereClause.is_active = is_active === 'true';

    const { count, rows: factories } = await Factory.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        factories,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all factories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get factory by ID
const getFactoryById = async (req, res) => {
  try {
    const { id } = req.params;

    const factory = await Factory.findByPk(id, {
      include: [
        {
          model: User,
          as: 'users',
          attributes: ['id', 'name', 'email', 'role', 'location', 'branch'],
          where: { is_active: true },
          required: false
        },
        {
          model: Product,
          as: 'products',
          attributes: ['id', 'name', 'price', 'category', 'is_active'],
          where: { is_active: true },
          required: false
        }
      ]
    });

    if (!factory) {
      return res.status(404).json({
        success: false,
        message: 'Factory not found'
      });
    }

    res.json({
      success: true,
      data: factory
    });

  } catch (error) {
    console.error('Get factory by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Create new factory
const createFactory = async (req, res) => {
  try {
    const { name, category, email, location, branches } = req.body;

    // Validate required fields
    if (!name || !category || !email || !location) {
      return res.status(400).json({
        success: false,
        message: 'Name, category, email and location are required'
      });
    }

    // Check if factory with email already exists
    const existingFactory = await Factory.findOne({ where: { email } });
    if (existingFactory) {
      return res.status(400).json({
        success: false,
        message: 'Factory with this email already exists'
      });
    }

    // Create factory
    const factory = await Factory.create({
      name,
      category,
      email,
      location,
      branches: branches || []
    });

    res.status(201).json({
      success: true,
      message: 'Factory created successfully',
      data: factory
    });

  } catch (error) {
    console.error('Create factory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Update factory
const updateFactory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, email, location, branches, is_active } = req.body;

    const factory = await Factory.findByPk(id);
    if (!factory) {
      return res.status(404).json({
        success: false,
        message: 'Factory not found'
      });
    }

    // Check if email is being changed and if it already exists
    if (email && email !== factory.email) {
      const existingFactory = await Factory.findOne({ where: { email } });
      if (existingFactory) {
        return res.status(400).json({
          success: false,
          message: 'Factory with this email already exists'
        });
      }
    }

    // Update factory
    await factory.update({
      name: name || factory.name,
      category: category || factory.category,
      email: email || factory.email,
      location: location || factory.location,
      branches: branches !== undefined ? branches : factory.branches,
      is_active: is_active !== undefined ? is_active : factory.is_active
    });

    res.json({
      success: true,
      message: 'Factory updated successfully',
      data: factory
    });

  } catch (error) {
    console.error('Update factory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Delete factory (soft delete)
const deleteFactory = async (req, res) => {
  try {
    const { id } = req.params;

    const factory = await Factory.findByPk(id);
    if (!factory) {
      return res.status(404).json({
        success: false,
        message: 'Factory not found'
      });
    }

    // Soft delete by setting is_active to false
    await factory.update({ is_active: false });

    res.json({
      success: true,
      message: 'Factory deleted successfully'
    });

  } catch (error) {
    console.error('Delete factory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get factory orders
const getFactoryOrders = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10, status, date_from, date_to } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = { factory_id: id };
    if (status) whereClause.status = status;

    const dateFilter = {};
    if (date_from) dateFilter[Op.gte] = new Date(date_from);
    if (date_to) dateFilter[Op.lte] = new Date(date_to);
    if (Object.keys(dateFilter).length > 0) {
      whereClause.created_at = dateFilter;
    }

    const { count, rows: orderItems } = await OrderItem.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: require('./Product'),
          as: 'product',
          attributes: ['id', 'name', 'category', 'price']
        },
        {
          model: require('./Order'),
          as: 'order',
          attributes: ['id', 'order_id', 'total_amount', 'status', 'order_date', 'user_id']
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
    console.error('Get factory orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get factory analytics
const getFactoryAnalytics = async (req, res) => {
  try {
    const { id } = req.params;
    const { period = '30', type = 'days' } = req.query;

    const factory = await Factory.findByPk(id);
    if (!factory) {
      return res.status(404).json({
        success: false,
        message: 'Factory not found'
      });
    }

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    
    switch (type) {
      case 'days':
        startDate.setDate(endDate.getDate() - parseInt(period));
        break;
      case 'weeks':
        startDate.setDate(endDate.getDate() - (parseInt(period) * 7));
        break;
      case 'months':
        startDate.setMonth(endDate.getMonth() - parseInt(period));
        break;
      default:
        startDate.setDate(endDate.getDate() - 30);
    }

    // Get analytics data
    const analytics = await Analytics.findAll({
      where: {
        factory_id: id,
        date: {
          [Op.between]: [startDate, endDate]
        }
      },
      order: [['date', 'ASC']]
    });

    // Calculate totals
    const totals = analytics.reduce((acc, record) => {
      acc.totalOrders += record.total_orders;
      acc.totalRevenue += parseFloat(record.total_revenue);
      acc.totalProductsSold += record.total_products_sold;
      return acc;
    }, { totalOrders: 0, totalRevenue: 0, totalProductsSold: 0 });

    // Get recent orders count
    const recentOrders = await OrderItem.count({
      where: {
        factory_id: id,
        created_at: {
          [Op.gte]: startDate
        }
      }
    });

    res.json({
      success: true,
      data: {
        factory: {
          id: factory.id,
          name: factory.name,
          category: factory.category,
          location: factory.location
        },
        period: {
          type,
          value: period,
          startDate,
          endDate
        },
        analytics,
        totals,
        recentOrders
      }
    });

  } catch (error) {
    console.error('Get factory analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

module.exports = {
  getAllFactories,
  getFactoryById,
  createFactory,
  updateFactory,
  deleteFactory,
  getFactoryOrders,
  getFactoryAnalytics
};
