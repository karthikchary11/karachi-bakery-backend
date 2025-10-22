const { Sequelize } = require('sequelize');
const config = require('../../config/config');

// Determine database configuration
const isSQLite = config.DB.NAME && config.DB.NAME.includes('.sqlite');
const dbConfig = {
  dialect: isSQLite ? 'sqlite' : 'mysql',
  logging: config.NODE_ENV === 'development' ? console.log : false,
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: true
  }
};

// Add SQLite-specific configuration
if (isSQLite) {
  dbConfig.storage = config.DB.NAME;
} else {
  // Add MySQL-specific configuration
  dbConfig.host = config.DB.HOST;
  dbConfig.port = config.DB.PORT;
  dbConfig.pool = {
    max: 20,
    min: 5,
    acquire: 30000,
    idle: 10000
  };
}

// Create Sequelize instance
const sequelize = new Sequelize(
  config.DB.NAME,
  config.DB.USER || '',
  config.DB.PASSWORD || '',
  dbConfig
);

// Test database connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established successfully.');
  } catch (error) {
    console.error('❌ Unable to connect to the database:', error);
    process.exit(1);
  }
};

// Sync database (create tables if they don't exist)
const syncDatabase = async (force = false) => {
  try {
    await sequelize.sync({ force });
    console.log('✅ Database synchronized successfully.');
  } catch (error) {
    console.error('❌ Database synchronization failed:', error);
    throw error;
  }
};

module.exports = {
  sequelize,
  testConnection,
  syncDatabase
};
