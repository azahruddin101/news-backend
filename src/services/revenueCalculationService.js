/**
 * Revenue Calculation Service
 * Handles revenue calculations based on the new Ad pricing model
 */

const Ad = require('../models/Ad');

class RevenueCalculationService {
  /**
   * Calculate revenue for a single ad
   * In the new system, revenue is the price paid for the ad
   * @param {Object} ad - Ad document
   * @returns {Number} Calculated revenue
   */
  static calculateAdRevenue(ad) {
    if (!ad || ad.status === 'PENDING' || ad.status === 'REJECTED') {
      return 0;
    }
    return ad.price || 0;
  }

  /**
   * Get total revenue from all non-pending ads
   * @returns {Promise<Object>} Revenue summary
   */
  static async getRevenueSummary() {
    try {
      const ads = await Ad.find({ status: { $nin: ['PENDING', 'REJECTED'] } });
      const totalRevenue = ads.reduce((acc, ad) => acc + (ad.price || 0), 0);

      const statusBreakdown = await Ad.aggregate([
        { $group: { _id: '$status', totalRevenue: { $sum: '$price' }, count: { $sum: 1 } } }
      ]);

      return {
        success: true,
        data: {
          totalRevenue,
          adCount: ads.length,
          statusBreakdown,
          timestamp: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('Error getting revenue summary:', error);
      return { success: false, message: error.message };
    }
  }
}

module.exports = RevenueCalculationService;