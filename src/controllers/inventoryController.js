const { Inventory, Product, Factory } = require('../models');
const { Op } = require('sequelize');
const notificationService = require('../services/notificationService');

// Get all inventory
const getAllInventory = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      factory_id, 
      branch,
      low_stock 
    } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (factory_id) whereClause.factory_id = factory_id;
    if (branch) whereClause.branch = branch;
    if (low_stock === 'true') {
      whereClause[Op.and] = [
        { stock_quantity: { [Op.lte]: { [Op.col]: 'min_stock_level' } } }
      ];
    }

    const { count, rows: inventory } = await Inventory.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price', 'is_active']
        },
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'type', 'location']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['last_updated', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        inventory,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get inventory by factory
const getInventoryByFactory = async (req, res) => {
  try {
    const { factoryId } = req.params;
    const { branch, low_stock } = req.query;

    const whereClause = { factory_id: factoryId };
    if (branch) whereClause.branch = branch;
    if (low_stock === 'true') {
      whereClause[Op.and] = [
        { stock_quantity: { [Op.lte]: { [Op.col]: 'min_stock_level' } } }
      ];
    }

    const inventory = await Inventory.findAll({
      where: whereClause,
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price', 'is_active']
        }
      ],
      order: [['product', 'name', 'ASC']]
    });

    res.json({
      success: true,
      data: inventory
    });

  } catch (error) {
    console.error('Get inventory by factory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Update stock quantity
const updateStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { stock_quantity, min_stock_level, max_stock_level } = req.body;

    const inventory = await Inventory.findByPk(id, {
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category']
        },
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'type', 'location']
        }
      ]
    });

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'Inventory record not found'
      });
    }

    // Store old values for comparison
    const oldStockQuantity = inventory.stock_quantity;
    const oldMinStockLevel = inventory.min_stock_level;

    // Update inventory
    await inventory.update({
      stock_quantity: stock_quantity !== undefined ? stock_quantity : inventory.stock_quantity,
      min_stock_level: min_stock_level !== undefined ? min_stock_level : inventory.min_stock_level,
      max_stock_level: max_stock_level !== undefined ? max_stock_level : inventory.max_stock_level,
      last_updated: new Date()
    });

    // Check for low stock alert
    const newStockQuantity = inventory.stock_quantity;
    const newMinStockLevel = inventory.min_stock_level;

    if (newStockQuantity <= newMinStockLevel && newStockQuantity < oldStockQuantity) {
      // Send low stock alert
      notificationService.sendSoundAlert(inventory.factory_id, 'low-stock', {
        productId: inventory.product_id,
        productName: inventory.product.name,
        currentStock: newStockQuantity,
        minLevel: newMinStockLevel,
        branch: inventory.branch,
        factory: inventory.factory.name
      });
    }

    // Get updated inventory with all details
    const updatedInventory = await Inventory.findByPk(id, {
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price', 'is_active']
        },
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'type', 'location']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Stock updated successfully',
      data: updatedInventory
    });

  } catch (error) {
    console.error('Update stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get low stock items
const getLowStockItems = async (req, res) => {
  try {
    const { factory_id, branch } = req.query;

    const whereClause = {
      [Op.and]: [
        { stock_quantity: { [Op.lte]: { [Op.col]: 'min_stock_level' } } }
      ]
    };

    if (factory_id) whereClause.factory_id = factory_id;
    if (branch) whereClause.branch = branch;

    const lowStockItems = await Inventory.findAll({
      where: whereClause,
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price', 'is_active']
        },
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'type', 'location']
        }
      ],
      order: [
        ['stock_quantity', 'ASC'],
        ['product', 'name', 'ASC']
      ]
    });

    res.json({
      success: true,
      data: lowStockItems
    });

  } catch (error) {
    console.error('Get low stock items error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Create inventory record
const createInventory = async (req, res) => {
  try {
    const { product_id, factory_id, branch, stock_quantity, min_stock_level, max_stock_level } = req.body;

    // Validate required fields
    if (!product_id || !factory_id || !branch) {
      return res.status(400).json({
        success: false,
        message: 'Product ID, factory ID and branch are required'
      });
    }

    // Check if inventory record already exists
    const existingInventory = await Inventory.findOne({
      where: { product_id, factory_id, branch }
    });

    if (existingInventory) {
      return res.status(400).json({
        success: false,
        message: 'Inventory record for this product, factory and branch already exists'
      });
    }

    // Validate product and factory exist
    const product = await Product.findByPk(product_id);
    if (!product) {
      return res.status(400).json({
        success: false,
        message: 'Product not found'
      });
    }

    const factory = await Factory.findByPk(factory_id);
    if (!factory) {
      return res.status(400).json({
        success: false,
        message: 'Factory not found'
      });
    }

    // Create inventory record
    const inventory = await Inventory.create({
      product_id,
      factory_id,
      branch,
      stock_quantity: stock_quantity || 0,
      min_stock_level: min_stock_level || 10,
      max_stock_level: max_stock_level || 1000
    });

    // Get complete inventory record
    const completeInventory = await Inventory.findByPk(inventory.id, {
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'category', 'price', 'is_active']
        },
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'type', 'location']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Inventory record created successfully',
      data: completeInventory
    });

  } catch (error) {
    console.error('Create inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Bulk update stock
const bulkUpdateStock = async (req, res) => {
  try {
    const { updates } = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Updates array is required'
      });
    }

    const results = [];
    const lowStockAlerts = [];

    for (const update of updates) {
      const { id, stock_quantity, min_stock_level, max_stock_level } = update;

      if (!id) {
        results.push({
          id: null,
          success: false,
          message: 'ID is required'
        });
        continue;
      }

      try {
        const inventory = await Inventory.findByPk(id, {
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['id', 'name', 'category']
            },
            {
              model: Factory,
              as: 'factory',
              attributes: ['id', 'name', 'type', 'location']
            }
          ]
        });

        if (!inventory) {
          results.push({
            id,
            success: false,
            message: 'Inventory record not found'
          });
          continue;
        }

        const oldStockQuantity = inventory.stock_quantity;

        await inventory.update({
          stock_quantity: stock_quantity !== undefined ? stock_quantity : inventory.stock_quantity,
          min_stock_level: min_stock_level !== undefined ? min_stock_level : inventory.min_stock_level,
          max_stock_level: max_stock_level !== undefined ? max_stock_level : inventory.max_stock_level,
          last_updated: new Date()
        });

        // Check for low stock
        const newStockQuantity = inventory.stock_quantity;
        const newMinStockLevel = inventory.min_stock_level;

        if (newStockQuantity <= newMinStockLevel && newStockQuantity < oldStockQuantity) {
          lowStockAlerts.push({
            factory_id: inventory.factory_id,
            product_id: inventory.product_id,
            productName: inventory.product.name,
            currentStock: newStockQuantity,
            minLevel: newMinStockLevel,
            branch: inventory.branch,
            factory: inventory.factory.name
          });
        }

        results.push({
          id,
          success: true,
          message: 'Updated successfully'
        });

      } catch (error) {
        results.push({
          id,
          success: false,
          message: error.message
        });
      }
    }

    // Send low stock alerts
    for (const alert of lowStockAlerts) {
      notificationService.sendSoundAlert(alert.factory_id, 'low-stock', alert);
    }

    res.json({
      success: true,
      message: 'Bulk update completed',
      data: {
        results,
        lowStockAlerts: lowStockAlerts.length
      }
    });

  } catch (error) {
    console.error('Bulk update stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

module.exports = {
  getAllInventory,
  getInventoryByFactory,
  updateStock,
  getLowStockItems,
  createInventory,
  bulkUpdateStock
};
