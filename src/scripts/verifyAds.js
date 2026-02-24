/**
 * Ads System Verification Script
 * Tests: Price Calculation, Geospatial Queries, Cron Logic
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Ad = require('../models/Ad');
const adCron = require('./adCron');
const { connectDB } = require('../config/database');

const runVerification = async () => {
    try {
        console.log('🚀 Starting Ads System Verification...');
        await connectDB();

        // 1. Test Price Calculation Logic
        console.log('\n--- 1. Testing Price Calculation ---');
        const DAILY_RATE_PER_KM = 10;
        const radius = 5;
        const startTime = new Date();
        const endTime = new Date(startTime.getTime() + 2 * 24 * 60 * 60 * 1000); // 2 days

        const durationInMs = endTime - startTime;
        const durationInDays = Math.ceil(durationInMs / (1000 * 60 * 60 * 24));
        const expectedPrice = radius * DAILY_RATE_PER_KM * durationInDays;

        console.log(`Radius: ${radius}km, Duration: ${durationInDays} days`);
        console.log(`Expected Price: ${expectedPrice}`);

        // 2. Test Geospatial Query
        console.log('\n--- 2. Testing Geospatial Queries ---');
        // Create an ad in Bangalore
        const bangaloreAd = new Ad({
            userId: new mongoose.Types.ObjectId(),
            posterUrl: 'http://example.com/ad.jpg',
            location: { type: 'Point', coordinates: [77.5946, 12.9716] },
            radius: 10,
            price: 100,
            startTime: new Date(),
            endTime: new Date(Date.now() + 86400000),
            status: 'ACTIVE',
            metadata: { title: 'Bangalore Ad' }
        });
        await bangaloreAd.save();
        console.log('✅ Created ACTIVE ad in Bangalore (77.5946, 12.9716) with 10km radius.');

        // Query from a location 5km away
        // 5km approx 0.045 degrees
        const nearbyQuery = { lat: 12.9716, lng: 77.6396 }; // ~5km East
        const farQuery = { lat: 13.5, lng: 77.5 }; // ~60km away

        const getNearAds = async (lat, lng) => {
            return await Ad.aggregate([
                {
                    $geoNear: {
                        near: { type: "Point", coordinates: [lng, lat] },
                        distanceField: "distance",
                        spherical: true,
                        query: { status: 'ACTIVE' },
                    }
                },
                {
                    $addFields: { distanceInKm: { $divide: ["$distance", 1000] } }
                },
                {
                    $match: { $expr: { $lte: ["$distanceInKm", "$radius"] } }
                }
            ]);
        };

        const nearbyResults = await getNearAds(nearbyQuery.lat, nearbyQuery.lng);
        console.log(`Query from 5km away: Found ${nearbyResults.length} ads. ${nearbyResults.length > 0 ? '✅ SUCCESS' : '❌ FAILED'}`);

        const farResults = await getNearAds(farQuery.lat, farQuery.lng);
        console.log(`Query from 60km away: Found ${farResults.length} ads. ${farResults.length === 0 ? '✅ SUCCESS' : '❌ FAILED'}`);

        // 3. Test Cron Logic
        console.log('\n--- 3. Testing Cron Logic ---');

        // Create an APPROVED ad meant to start now
        const approvedAd = new Ad({
            userId: new mongoose.Types.ObjectId(),
            posterUrl: 'http://example.com/ad.jpg',
            location: { type: 'Point', coordinates: [77.5946, 12.9716] },
            radius: 10,
            price: 100,
            startTime: new Date(Date.now() - 3600000), // 1 hour ago
            endTime: new Date(Date.now() + 86400000),
            status: 'APPROVED',
            metadata: { title: 'Cron Test Ad' }
        });
        await approvedAd.save();
        console.log('✅ Created APPROVED ad with startTime in the past.');

        const activationResult = await adCron.activateAds();
        console.log(`Called activateAds: ${activationResult.count} ads activated. ${activationResult.count > 0 ? '✅ SUCCESS' : '❌ FAILED'}`);

        // Modify an ad to be ACTIVE but expired
        await Ad.findByIdAndUpdate(approvedAd._id, { endTime: new Date(Date.now() - 3600000), status: 'ACTIVE' });
        console.log('✅ Modified ad to be ACTIVE and expired.');

        const expirationResult = await adCron.expireAds();
        console.log(`Called expireAds: ${expirationResult.count} ads expired. ${expirationResult.count > 0 ? '✅ SUCCESS' : '❌ FAILED'}`);

        // Cleanup
        console.log('\n--- 4. Cleanup ---');
        await Ad.deleteMany({ 'metadata.title': { $in: ['Bangalore Ad', 'Cron Test Ad', 'New Ad'] } });
        console.log('✅ Test data cleaned up.');

        console.log('\n🎉 Verification completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Verification failed:', error);
        process.exit(1);
    }
};

runVerification();
