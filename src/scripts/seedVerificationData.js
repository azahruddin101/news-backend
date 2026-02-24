require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Ad = require('../models/Ad');
const { connectDB } = require('../config/database');

const seedVerificationData = async () => {
    try {
        await connectDB();
        console.log('Connected to MongoDB');

        // Create Admin
        const adminEmail = 'admin_verify@example.com';
        let admin = await User.findOne({ email: adminEmail });
        if (!admin) {
            admin = await User.create({
                name: 'Admin Verify',
                email: adminEmail,
                password: 'Password123!',
                role: 'ADMIN',
                status: 'active',
                emailVerified: true
            });
            console.log('✅ Admin created');
        } else {
            console.log('ℹ️ Admin already exists');
        }

        // Create User
        const userEmail = 'user_verify@example.com';
        let user = await User.findOne({ email: userEmail });
        if (!user) {
            user = await User.create({
                name: 'User Verify',
                email: userEmail,
                password: 'Password123!',
                role: 'USER',
                status: 'active',
                emailVerified: true
            });
            console.log('✅ User created');
        } else {
            console.log('ℹ️ User already exists');
        }

        // Create a Pending Ad for testing
        const startTime = new Date();
        startTime.setMinutes(startTime.getMinutes() + 5); // 5 mins in future
        const endTime = new Date();
        endTime.setHours(endTime.getHours() + 24); // 24 hours in future

        const ad = await Ad.create({
            userId: user._id,
            posterUrl: '/uploads/advertisements/test-poster.jpg',
            location: {
                type: 'Point',
                coordinates: [77.5946, 12.9716] // Bangalore
            },
            radius: 10,
            startTime,
            endTime,
            price: 100,
            metadata: {
                title: 'Test Ad',
                description: 'Verification ad description',
                ctaLink: 'https://example.com'
            },
            status: 'PENDING'
        });
        console.log('✅ Pending Ad created:', ad._id);

        console.log('\nVerification Data Ready:');
        console.log('Admin:', adminEmail);
        console.log('User:', userEmail);
        console.log('Ad ID:', ad._id);

        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
        process.exit(1);
    }
};

seedVerificationData();
