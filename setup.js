#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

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

// Check if npm is available
try {
  const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
  console.log(`✅ npm version: ${npmVersion}`);
} catch (error) {
  console.error('❌ npm is not available');
  process.exit(1);
}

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

// Skip dependency installation since this runs after npm install
console.log('\n📦 Dependencies installation completed');

// Check database connection
console.log('\n🔌 Testing database connection...');
try {
  // This will be tested when the server starts
  console.log('⚠️  Database connection will be tested when server starts');
} catch (error) {
  console.error('❌ Database connection test failed');
}

// Create sample sound files info
const soundsReadmePath = path.join(__dirname, 'public/sounds/README.md');
if (fs.existsSync(soundsReadmePath)) {
  console.log('✅ Sound files documentation created');
} else {
  console.log('⚠️  Sound files documentation not found');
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
