const Ad = require('../models/Ad');

/**
 * Activate ads that are APPROVED and where startTime has passed
 */
const activateAds = async () => {
    try {
        const now = new Date();
        const result = await Ad.updateMany(
            {
                status: 'APPROVED',
                startTime: { $lte: now },
                endTime: { $gt: now }
            },
            {
                $set: { status: 'ACTIVE' }
            }
        );

        if (result.modifiedCount > 0) {
            console.log(`⏰ [AdCron] Activated ${result.modifiedCount} ads.`);
        }

        return { success: true, count: result.modifiedCount };
    } catch (error) {
        console.error('❌ [AdCron] Activation failed:', error.message);
        return { success: false, error: error.message };
    }
};

/**
 * Expire ads that are ACTIVE and where endTime has passed
 */
const expireAds = async () => {
    try {
        const now = new Date();
        const result = await Ad.updateMany(
            {
                status: { $in: ['ACTIVE', 'APPROVED'] },
                endTime: { $lte: now }
            },
            {
                $set: { status: 'EXPIRED' }
            }
        );

        if (result.modifiedCount > 0) {
            console.log(`⏰ [AdCron] Expired ${result.modifiedCount} ads.`);
        }

        return { success: true, count: result.modifiedCount };
    } catch (error) {
        console.error('❌ [AdCron] Expiration failed:', error.message);
        return { success: false, error: error.message };
    }
};

module.exports = {
    activateAds,
    expireAds
};
