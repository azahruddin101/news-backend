/**
 * Script to add database indexes for efficient statistics queries
 * Run this script after implementing role-specific statistics APIs
 */

require('dotenv').config();
const mongoose = require('mongoose');
const News = require('./models/News');
const User = require('./models/User');

const addStatsIndexes = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // News collection indexes for statistics
    console.log('Adding News collection indexes...');
    
    // Compound index for reporter statistics
    await News.collection.createIndex({ 
      reporter: 1, 
      createdAt: -1 
    }, { name: 'reporter_created_stats' });
    
    // Compound index for status and date-based queries
    await News.collection.createIndex({ 
      status: 1, 
      createdAt: -1 
    }, { name: 'status_created_stats' });
    
    // Compound index for editor statistics (approved/rejected)
    await News.collection.createIndex({ 
      approvedBy: 1, 
      approvedAt: -1 
    }, { name: 'editor_approved_stats' });
    
    await News.collection.createIndex({ 
      rejectedBy: 1, 
      rejectedAt: -1 
    }, { name: 'editor_rejected_stats' });
    
    // Compound index for category-based statistics
    await News.collection.createIndex({ 
      category: 1, 
      status: 1, 
      createdAt: -1 
    }, { name: 'category_status_stats' });
    
    // Compound index for geographic statistics
    await News.collection.createIndex({ 
      'geotag.state': 1, 
      'geotag.district': 1, 
      createdAt: -1 
    }, { name: 'geo_created_stats' });
    
    // Index for performance metrics queries
    await News.collection.createIndex({ 
      status: 1, 
      views: -1, 
      createdAt: -1 
    }, { name: 'performance_stats' });
    
    // Index for AI enhancement tracking
    await News.collection.createIndex({ 
      'editLogs.editedBy': 1, 
      'editLogs.at': -1 
    }, { name: 'edit_logs_stats' });
    
    // Index for language-based statistics
    await News.collection.createIndex({ 
      language: 1, 
      status: 1, 
      createdAt: -1 
    }, { name: 'language_stats' });

    // User collection indexes for moderator statistics
    console.log('Adding User collection indexes...');
    
    // Compound index for user management statistics
    await User.collection.createIndex({ 
      approvedBy: 1, 
      approvedAt: -1 
    }, { name: 'user_approved_stats' });
    
    await User.collection.createIndex({ 
      disabledBy: 1, 
      disabledAt: -1 
    }, { name: 'user_disabled_stats' });
    
    // Index for role-based user statistics
    await User.collection.createIndex({ 
      role: 1, 
      status: 1, 
      createdAt: -1 
    }, { name: 'role_status_stats' });

    console.log('All statistics indexes added successfully!');
    console.log('\nIndexes added:');
    console.log('News Collection:');
    console.log('- reporter_created_stats: { reporter: 1, createdAt: -1 }');
    console.log('- status_created_stats: { status: 1, createdAt: -1 }');
    console.log('- editor_approved_stats: { approvedBy: 1, approvedAt: -1 }');
    console.log('- editor_rejected_stats: { rejectedBy: 1, rejectedAt: -1 }');
    console.log('- category_status_stats: { category: 1, status: 1, createdAt: -1 }');
    console.log('- geo_created_stats: { "geotag.state": 1, "geotag.district": 1, createdAt: -1 }');
    console.log('- performance_stats: { status: 1, views: -1, createdAt: -1 }');
    console.log('- edit_logs_stats: { "editLogs.editedBy": 1, "editLogs.at": -1 }');
    console.log('- language_stats: { language: 1, status: 1, createdAt: -1 }');
    console.log('\nUser Collection:');
    console.log('- user_approved_stats: { approvedBy: 1, approvedAt: -1 }');
    console.log('- user_disabled_stats: { disabledBy: 1, disabledAt: -1 }');
    console.log('- role_status_stats: { role: 1, status: 1, createdAt: -1 }');

  } catch (error) {
    console.error('Error adding statistics indexes:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
};

// Run the script
if (require.main === module) {
  addStatsIndexes();
}

module.exports = addStatsIndexes;