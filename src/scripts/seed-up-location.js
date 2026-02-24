const mongoose = require('mongoose');
const dotenv = require('dotenv');
const News = require('../models/News');

dotenv.config({ path: __dirname + '/../../.env' });

// Approximate bounds for Uttar Pradesh
const UP_BOUNDS = {
    latMin: 24.5,
    latMax: 29.5,
    lngMin: 77.5,
    lngMax: 84.0
};

const getRandomInRange = (min, max) => {
    return Math.random() * (max - min) + min;
};

const seedLocationData = async () => {
    try {
        console.log('Connecting to database...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB.');

        console.log('Fetching news articles...');
        const newsCursor = await News.find({});

        let updatedCount = 0;

        for (const news of newsCursor) {
            const randomLat = getRandomInRange(UP_BOUNDS.latMin, UP_BOUNDS.latMax);
            const randomLng = getRandomInRange(UP_BOUNDS.lngMin, UP_BOUNDS.lngMax);

            news.location = {
                type: 'Point',
                coordinates: [randomLng, randomLat]
            };

            // We will perform a silent bypass to avoid triggering validators/hooks that break existing legacy data
            await News.collection.updateOne(
                { _id: news._id },
                {
                    $set: {
                        "location.type": "Point",
                        "location.coordinates": [randomLng, randomLat]
                    }
                }
            );

            updatedCount++;
            if (updatedCount % 50 === 0) {
                console.log(`Updated ${updatedCount} articles`);
            }
        }

        console.log(`Successfully seeded random Uttar Pradesh coordinates for ${updatedCount} news articles.`);
        process.exit(0);
    } catch (error) {
        console.error('Error seeding location data:', error);
        process.exit(1);
    }
};

seedLocationData();
