const bcrypt = require('bcryptjs');
const { User, Factory } = require('./src/models');

async function createAdminUser() {
  try {
    console.log('🔧 Creating admin user...');

    // First, create a default factory for the admin
    const factory = await Factory.create({
      name: "Karachi Bakery - Main Factory",
      category: "biscuits", // Single category instead of type and categories array
      email: "main@karachibakery.com",
      location: "Hyderabad, Telangana",
      branches: ["main-branch", "secunderabad", "hitec-city"]
    });

    console.log('✅ Factory created:', factory.name);

    // Hash the password
    const hashedPassword = await bcrypt.hash('admin123456', 12);

    // Create admin user
    const adminUser = await User.create({
      name: "Admin User",
      email: "admin@karachibakery.com",
      password: hashedPassword,
      role: "admin",
      location: "Hyderabad, Telangana",
      factory_id: factory.id,
      branch: "main-branch"
    });

    console.log('✅ Admin user created successfully!');
    console.log('📧 Email:', adminUser.email);
    console.log('🔑 Password: admin123456');
    console.log('👤 Role:', adminUser.role);
    console.log('🏭 Factory ID:', adminUser.factory_id);

    console.log('\n🎉 Setup complete! You can now login with:');
    console.log('Email: admin@karachibakery.com');
    console.log('Password: admin123456');

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      console.log('⚠️  Admin user already exists!');
      console.log('📧 Email: admin@karachibakery.com');
      console.log('🔑 Password: admin123456');
    }
  }
}

// Run the script
createAdminUser().then(() => {
  console.log('\n✅ Script completed');
  process.exit(0);
}).catch(error => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});

