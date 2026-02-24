require('dotenv').config();
const mongoose = require('mongoose');
const readline = require('readline');
const User = require('../models/User');
const { connectDB } = require('../config/database');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => {
  return new Promise((resolve) => {
    rl.question(query, resolve);
  });
};

const createAdminAccount = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    const existingAdmin = await User.findOne({ role: 'ADMIN' });
    if (existingAdmin) {
      console.log('❌ Admin account already exists!');
      console.log(`Admin Email: ${existingAdmin.email}`);
      console.log('If you need to create another admin, use the admin panel or API endpoint.');
      process.exit(0);
    }

    console.log('\n🚀 Creating Admin Account...\n');

    const name = await question('Enter admin name: ');
    if (!name || name.trim().length < 2) {
      console.log('❌ Name must be at least 2 characters long');
      process.exit(1);
    }

    const email = await question('Enter admin email: ');
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      console.log('❌ Please enter a valid email address');
      process.exit(1);
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log('❌ User with this email already exists');
      process.exit(1);
    }

    const password = await question('Enter admin password (min 8 chars, must include uppercase, lowercase, number, special char): ');
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/;
    if (password.length < 8 || !passwordRegex.test(password)) {
      console.log('❌ Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character');
      process.exit(1);
    }

    const confirmPassword = await question('Confirm admin password: ');
    if (password !== confirmPassword) {
      console.log('❌ Passwords do not match');
      process.exit(1);
    }

    const admin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'ADMIN',
      status: 'active',
      emailVerified: true
    });

    console.log('\n✅ Admin account created successfully!');
    console.log('Admin Details:');
    console.log(`ID: ${admin._id}`);
    console.log(`Name: ${admin.name}`);
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);
    console.log(`Status: ${admin.status}`);
    console.log(`Created: ${admin.createdAt}`);

    console.log('\n🎉 You can now login with these credentials!');

  } catch (error) {
    console.error('❌ Error creating admin account:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    mongoose.connection.close();
  }
};

if (require.main === module) {
  createAdminAccount();
}

module.exports = createAdminAccount;