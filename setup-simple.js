#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🥖 Karachi Bakery Backend Setup');
console.log('================================\n');

// Check if Node.js version is compatible
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 14) {
  console.error('❌ Node.js version 14 or higher is required');
  console.error(`   Current version: ${nodeVersion}`);
  process.exit(1);
}

console.log(`✅ Node.js version: ${nodeVersion}`);

// Create necessary directories
const directories = [
  'public/uploads',
  'public/sounds',
  'logs'
];

console.log('\n📁 Creating directories...');
directories.forEach(dir => {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`   ✅ Created: ${dir}`);
  } else {
    console.log(`   ⚠️  Already exists: ${dir}`);
  }
});

// Create .env file if it doesn't exist
const envPath = path.join(__dirname, '.env');
const configEnvPath = path.join(__dirname, 'config.env');

if (!fs.existsSync(envPath) && fs.existsSync(configEnvPath)) {
  try {
    fs.copyFileSync(configEnvPath, envPath);
    console.log('✅ Created .env file from config.env');
  } catch (error) {
    console.error('❌ Failed to create .env file:', error.message);
  }
} else if (fs.existsSync(envPath)) {
  console.log('⚠️  .env file already exists');
} else {
  console.log('⚠️  config.env file not found, please create .env manually');
}

console.log('\n🎉 Setup completed successfully!');
console.log('\n📋 Next steps:');
console.log('1. Add your sound files to public/sounds/ directory');
console.log('2. Update .env file with your database credentials');
console.log('3. Run: npm run dev (for development)');
console.log('4. Run: npm start (for production)');
console.log('\n🔗 API will be available at: http://localhost:3000');
console.log('🔌 WebSocket will be available at: ws://localhost:3001/ws');
console.log('\n📚 Check README.md for detailed documentation');
console.log('\nHappy coding! 🚀');
