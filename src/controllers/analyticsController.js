const { Analytics, Factory, Order, OrderItem, Product } = require('../models');
const { Op, fn, col, literal } = require('sequelize');

// Get analytics overview
const getAnalyticsOverview = async (req, res) => {
  try {
    const { period = '30', type = 'days' } = req.query;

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

    // Get overall statistics
    const totalOrders = await Order.count({
      where: {
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      }
    });

    const totalRevenue = await Order.sum('total_amount', {
      where: {
        created_at: {
          [Op.between]: [startDate, endDate]
        },
        payment_status: 'paid'
      }
    });

    const totalProductsSold = await OrderItem.sum('quantity', {
      where: {
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      }
    });

    // Get factory-wise statistics
    const factoryStats = await OrderItem.findAll({
      where: {
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'category', 'location']
        }
      ],
      attributes: [
        'factory_id',
        [fn('COUNT', col('OrderItem.id')), 'total_orders'],
        [fn('SUM', col('OrderItem.total_price')), 'total_revenue'],
        [fn('SUM', col('OrderItem.quantity')), 'total_products_sold']
      ],
      group: ['factory_id', 'factory.id'],
      order: [[fn('SUM', col('OrderItem.total_price')), 'DESC']]
    });

    // Get top products
    const topProducts = await OrderItem.findAll({
      where: {
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price']
        }
      ],
      attributes: [
        'product_id',
        [fn('SUM', col('OrderItem.quantity')), 'total_quantity_sold'],
        [fn('SUM', col('OrderItem.total_price')), 'total_revenue']
      ],
      group: ['product_id', 'product.id'],
      order: [[fn('SUM', col('OrderItem.quantity')), 'DESC']],
      limit: 10
    });

    // Get daily analytics
    const dailyAnalytics = await Analytics.findAll({
      where: {
        date: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'category']
        }
      ],
      order: [['date', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        period: {
          type,
          value: period,
          startDate,
          endDate
        },
        overview: {
          totalOrders,
          totalRevenue: totalRevenue || 0,
          totalProductsSold: totalProductsSold || 0
        },
        factoryStats,
        topProducts,
        dailyAnalytics
      }
    });

  } catch (error) {
    console.error('Get analytics overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get factory analytics
const getFactoryAnalytics = async (req, res) => {
  try {
    const { factoryId } = req.params;
    const { period = '30', type = 'days' } = req.query;

    const factory = await Factory.findByPk(factoryId);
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

    // Get factory statistics
    const totalOrders = await OrderItem.count({
      where: {
        factory_id: factoryId,
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      }
    });

    const totalRevenue = await OrderItem.sum('total_price', {
      where: {
        factory_id: factoryId,
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      }
    });

    const totalProductsSold = await OrderItem.sum('quantity', {
      where: {
        factory_id: factoryId,
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      }
    });

    // Get top products for this factory
    const topProducts = await OrderItem.findAll({
      where: {
        factory_id: factoryId,
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price']
        }
      ],
      attributes: [
        'product_id',
        [fn('SUM', col('OrderItem.quantity')), 'total_quantity_sold'],
        [fn('SUM', col('OrderItem.total_price')), 'total_revenue']
      ],
      group: ['product_id', 'product.id'],
      order: [[fn('SUM', col('OrderItem.quantity')), 'DESC']],
      limit: 10
    });

    // Get daily analytics for this factory
    const dailyAnalytics = await Analytics.findAll({
      where: {
        factory_id: factoryId,
        date: {
          [Op.between]: [startDate, endDate]
        }
      },
      order: [['date', 'ASC']]
    });

    // Get order status distribution
    const orderStatusDistribution = await OrderItem.findAll({
      where: {
        factory_id: factoryId,
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      },
      attributes: [
        'status',
        [fn('COUNT', col('OrderItem.id')), 'count']
      ],
      group: ['status'],
      order: [[fn('COUNT', col('OrderItem.id')), 'DESC']]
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
        statistics: {
          totalOrders,
          totalRevenue: totalRevenue || 0,
          totalProductsSold: totalProductsSold || 0
        },
        topProducts,
        dailyAnalytics,
        orderStatusDistribution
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

// Get revenue analytics
const getRevenueAnalytics = async (req, res) => {
  try {
    const { period = '30', type = 'days', groupBy = 'day' } = req.query;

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

    let dateFormat;
    switch (groupBy) {
      case 'day':
        dateFormat = '%Y-%m-%d';
        break;
      case 'week':
        dateFormat = '%Y-%u';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }

    // Get revenue by date
    const revenueByDate = await OrderItem.findAll({
      where: {
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'category']
        }
      ],
      attributes: [
        [fn('DATE_FORMAT', col('OrderItem.created_at'), dateFormat), 'date'],
        [fn('SUM', col('OrderItem.total_price')), 'revenue'],
        [fn('COUNT', col('OrderItem.id')), 'orders_count']
      ],
      group: [fn('DATE_FORMAT', col('OrderItem.created_at'), dateFormat)],
      order: [[fn('DATE_FORMAT', col('OrderItem.created_at'), dateFormat), 'ASC']]
    });

    // Get revenue by factory
    const revenueByFactory = await OrderItem.findAll({
      where: {
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      },
      include: [
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'category', 'location']
        }
      ],
      attributes: [
        'factory_id',
        [fn('SUM', col('OrderItem.total_price')), 'revenue'],
        [fn('COUNT', col('OrderItem.id')), 'orders_count']
      ],
      group: ['factory_id', 'factory.id'],
      order: [[fn('SUM', col('OrderItem.total_price')), 'DESC']]
    });

    // Calculate total revenue
    const totalRevenue = revenueByDate.reduce((sum, item) => {
      return sum + parseFloat(item.dataValues.revenue || 0);
    }, 0);

    res.json({
      success: true,
      data: {
        period: {
          type,
          value: period,
          startDate,
          endDate,
          groupBy
        },
        totalRevenue,
        revenueByDate,
        revenueByFactory
      }
    });

  } catch (error) {
    console.error('Get revenue analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get product analytics
const getProductAnalytics = async (req, res) => {
  try {
    const { period = '30', type = 'days', factory_id } = req.query;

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

    const whereClause = {
      created_at: {
        [Op.between]: [startDate, endDate]
      }
    };

    if (factory_id) {
      whereClause.factory_id = factory_id;
    }

    // Get top selling products
    const topSellingProducts = await OrderItem.findAll({
      where: whereClause,
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price']
        },
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'category']
        }
      ],
      attributes: [
        'product_id',
        [fn('SUM', col('OrderItem.quantity')), 'total_quantity_sold'],
        [fn('SUM', col('OrderItem.total_price')), 'total_revenue'],
        [fn('COUNT', col('OrderItem.id')), 'order_count']
      ],
      group: ['product_id', 'product.id'],
      order: [[fn('SUM', col('OrderItem.quantity')), 'DESC']],
      limit: 20
    });

    // Get category-wise sales
    const categorySales = await OrderItem.findAll({
      where: whereClause,
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['category']
        }
      ],
      attributes: [
        [col('product.category'), 'category'],
        [fn('SUM', col('OrderItem.quantity')), 'total_quantity_sold'],
        [fn('SUM', col('OrderItem.total_price')), 'total_revenue'],
        [fn('COUNT', col('OrderItem.id')), 'order_count']
      ],
      group: [col('product.category')],
      order: [[fn('SUM', col('OrderItem.quantity')), 'DESC']]
    });

    res.json({
      success: true,
      data: {
        period: {
          type,
          value: period,
          startDate,
          endDate
        },
        topSellingProducts,
        categorySales
      }
    });

  } catch (error) {
    console.error('Get product analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

module.exports = {
  getAnalyticsOverview,
  getFactoryAnalytics,
  getRevenueAnalytics,
  getProductAnalytics
};
