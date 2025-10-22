const { Product, Factory, Inventory } = require('../models');
const { Op } = require('sequelize');

// Get all products
const getAllProducts = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      category, 
      factory_id, 
      is_active,
      search 
    } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (category) whereClause.category = category;
    if (factory_id) whereClause.factory_id = factory_id;
    // Default to showing only active products unless explicitly requested
    if (is_active !== undefined) {
      whereClause.is_active = is_active === 'true';
    } else {
      whereClause.is_active = true; // Default to active products only
    }
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows: products } = await Product.findAndCountAll({
      where: whereClause,
      include: [{
        model: Factory,
        as: 'factory',
        attributes: ['id', 'name', 'category', 'location']
      }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all products error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get product by ID
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id, {
      include: [
        {
          model: Factory,
          as: 'factory',
          attributes: ['id', 'name', 'category', 'location', 'branches']
        },
        {
          model: Inventory,
          as: 'inventory',
          attributes: ['id', 'branch', 'stock_quantity', 'min_stock_level', 'max_stock_level']
        }
      ]
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      data: product
    });

  } catch (error) {
    console.error('Get product by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Create new product
const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, image, packaging, factory_id } = req.body;

    // Validate required fields
    if (!name || !price || !category || !factory_id) {
      return res.status(400).json({
        success: false,
        message: 'Name, price, category and factory_id are required'
      });
    }

    // Validate factory exists
    const factory = await Factory.findByPk(factory_id);
    if (!factory) {
      return res.status(400).json({
        success: false,
        message: 'Factory not found'
      });
    }

    // Create product
    const product = await Product.create({
      name,
      description,
      price,
      category,
      image,
      packaging: packaging?.toLowerCase(),
      factory_id
    });

    // Get product with factory information
    const productWithFactory = await Product.findByPk(product.id, {
      include: [{
        model: Factory,
        as: 'factory',
        attributes: ['id', 'name', 'category', 'location']
      }]
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: productWithFactory
    });

  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, category, image, packaging, is_active } = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Update product
    await product.update({
      name: name || product.name,
      description: description !== undefined ? description : product.description,
      price: price || product.price,
      category: category || product.category,
      image: image !== undefined ? image : product.image,
      packaging: packaging !== undefined ? packaging.toLowerCase() : product.packaging,
      is_active: is_active !== undefined ? is_active : product.is_active
    });

    // Get updated product with factory information
    const updatedProduct = await Product.findByPk(id, {
      include: [{
        model: Factory,
        as: 'factory',
        attributes: ['id', 'name', 'category', 'location']
      }]
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct
    });

  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Delete product (hard delete with foreign key handling)
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if product has related order items
    const { OrderItem } = require('../models');
    const orderItemsCount = await OrderItem.count({
      where: { product_id: id }
    });

    if (orderItemsCount > 0) {
      // Product has orders - use soft delete instead
      await product.update({ is_active: false });
      
      res.json({
        success: true,
        message: `Product deactivated successfully. Cannot permanently delete because it has ${orderItemsCount} order(s).`
      });
    } else {
      // No orders - safe to hard delete
      await product.destroy();
      
      res.json({
        success: true,
        message: 'Product deleted permanently from database'
      });
    }

  } catch (error) {
    console.error('Delete product error:', error);
    
    // Handle foreign key constraint errors
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete product because it is referenced in existing orders. Product has been deactivated instead.'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get products by category
const getProductsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const { page = 1, limit = 10, factory_id } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = { 
      category,
      is_active: true // Only show active products
    };
    if (factory_id) whereClause.factory_id = factory_id;

    const { count, rows: products } = await Product.findAndCountAll({
      where: whereClause,
      include: [{
        model: Factory,
        as: 'factory',
        attributes: ['id', 'name', 'category', 'location']
      }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        category,
        products,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get products by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get all categories
const getAllCategories = async (req, res) => {
  try {
    // Return all defined categories instead of just existing ones
    const allCategories = [
      'biscuits',
      'cakes', 
      'chocolate',
      'namkeen',
      'sweets',
      'gift_hamper'
    ];

    res.json({
      success: true,
      data: allCategories
    });

  } catch (error) {
    console.error('Get all categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductsByCategory,
  getAllCategories
};
