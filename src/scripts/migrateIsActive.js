/**
 * Database Migration Script: Add isActive field to existing news articles
 * 
 * Purpose: Fix the issue where existing news articles don't have the isActive field,
 * causing them to be filtered out when querying for active news.
 * 
 * This script adds isActive: true to all news articles that don't have this field,
 * which will make them visible in the public API again.
 * 
 * Run this script once after deploying the fix.
 */

const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
};

// Migration function
const migrateIsActiveField = async () => {
  try {
    console.log('🔍 Starting isActive field migration...');
    
    // Count documents without isActive field
    const countQuery = { isActive: { $exists: false } };
    const totalCount = await mongoose.connection.db.collection('news').countDocuments(countQuery);
    
    console.log(`📊 Found ${totalCount} news articles missing isActive field`);
    
    if (totalCount === 0) {
      console.log('✅ No migration needed - all articles already have isActive field');
      return;
    }
    
    // Update all news articles without isActive field
    const updateQuery = { isActive: { $exists: false } };
    const updateOperation = { $set: { isActive: true } };
    
    const result = await mongoose.connection.db.collection('news').updateMany(
      updateQuery,
      updateOperation
    );
    
    console.log(`✅ Migration completed!`);
    console.log(`   - Documents matched: ${result.matchedCount}`);
    console.log(`   - Documents updated: ${result.modifiedCount}`);
    
    // Verify the migration
    const remainingCount = await mongoose.connection.db.collection('news').countDocuments({ isActive: { $exists: false } });
    console.log(`📊 Verification: ${remainingCount} articles still missing isActive field`);
    
    if (remainingCount === 0) {
      console.log('🎉 Migration successful! All news articles now have isActive field.');
    } else {
      console.log('⚠️  Migration incomplete. Please check the database.');
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    throw error;
  }
};

// Main execution function
const runMigration = async () => {
  try {
    await connectDB();
    await migrateIsActiveField();
    
    console.log('\n🏁 Migration process completed.');
    console.log('💡 You can now test the API - all 14 news articles should be visible.');
    
  } catch (error) {
    console.error('💥 Migration script failed:', error.message);
    process.exit(1);
  } finally {
    // Close database connection
    await mongoose.connection.close();
    console.log('🔌 Database connection closed.');
    process.exit(0);
  }
};

// Run the migration if this script is executed directly
if (require.main === module) {
  console.log('🚀 News isActive Field Migration Script');
  console.log('=====================================');
  runMigration();
}

module.exports = { migrateIsActiveField };