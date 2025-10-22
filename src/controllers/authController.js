const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Factory } = require('../models');
const config = require('../../config/config');

// Generate JWT token
const generateToken = (userId, role, factoryId = null) => {
  return jwt.sign(
    { userId, role, factoryId },
    config.JWT.SECRET,
    { expiresIn: config.JWT.EXPIRES_IN }
  );
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user with factory information (only approved users can login)
    const user = await User.findOne({
      where: { email, is_active: true, status: 'approved' },
      include: [{
        model: Factory,
        as: 'factory',
        attributes: ['id', 'name', 'category', 'location']
      }]
    });

    if (!user) {
      // Check if user exists but is pending or rejected
      const pendingUser = await User.findOne({
        where: { email, is_active: true, status: 'pending' }
      });
      
      const rejectedUser = await User.findOne({
        where: { email, is_active: true, status: 'rejected' }
      });
      
      if (pendingUser) {
        return res.status(401).json({
          success: false,
          message: 'Your account is pending admin approval. Please wait for approval before logging in.'
        });
      }
      
      if (rejectedUser) {
        return res.status(401).json({
          success: false,
          message: 'Your account has been rejected. Please contact an administrator for assistance.'
        });
      }
      
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate token
    const token = generateToken(user.id, user.role, user.factory_id);

    // Remove password from response
    const userResponse = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      location: user.location,
      branch: user.branch,
      factory: user.factory
    };

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Get user profile
const getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await User.findByPk(userId, {
      include: [{
        model: Factory,
        as: 'factory',
        attributes: ['id', 'name', 'category', 'location', 'branches']
      }],
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Refresh token
const refreshToken = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token is required'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, config.JWT.SECRET);
    
    // Check if user still exists and is active
    const user = await User.findByPk(decoded.userId, {
      where: { is_active: true }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found or inactive'
      });
    }

    // Generate new token
    const newToken = generateToken(user.id, user.role, user.factory_id);

    res.json({
      success: true,
      data: { token: newToken }
    });

  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
};

// Register new user (public registration)
const register = async (req, res) => {
  try {
    const { name, email, password, role, location, factory_id, branch } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Validate factory_id if provided
    if (factory_id) {
      const factory = await Factory.findByPk(factory_id);
      if (!factory) {
        return res.status(400).json({
          success: false,
          message: 'Factory not found'
        });
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user with pending status
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      location,
      factory_id,
      branch,
      status: 'pending' // New users start as pending
    });

    // Get user with factory information (without password)
    const userWithFactory = await User.findByPk(user.id, {
      include: [{
        model: Factory,
        as: 'factory',
        attributes: ['id', 'name', 'category', 'location']
      }],
      attributes: { exclude: ['password'] }
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful. Your account is pending admin approval.',
      data: {
        user: userWithFactory,
        status: 'pending'
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

// Logout (client-side token removal)
const logout = async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error occurred'
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  refreshToken,
  logout
};
