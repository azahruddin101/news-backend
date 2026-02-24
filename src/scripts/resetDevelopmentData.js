require('dotenv').config();
const mongoose = require('mongoose');
const readline = require('readline');

// Import models
const User = require('../models/User');
const Category = require('../models/Category');
const News = require('../models/News');
const Advertisement = require('../models/Advertisement');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const FactCheck = require('../models/FactCheck');

// Development database URI
const DEVELOPMENT_DB = process.env.MONGODB_URI_DEVELOPMENT || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportalDevelopment';

class DevelopmentDataResetter {
  constructor() {
    this.connection = null;
    this.collections = [
      { name: 'News', model: News },
      { name: 'FactCheck', model: FactCheck },
      { name: 'Comment', model: Comment },
      { name: 'Like', model: Like },
      { name: 'Advertisement', model: Advertisement },
      { name: 'Category', model: Category },
      { name: 'User', model: User }
    ];
  }

  async connectToDatabase() {
    try {
      this.connection = await mongoose.connect(DEVELOPMENT_DB, {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
      
      console.log(`✅ Connected to Development Database: ${this.connection.connection.host}`);
      console.log(`📊 Database: ${this.connection.connection.name}`);
    } catch (error) {
      throw new Error(`Failed to connect to database: ${error.message}`);
    }
  }

  async confirmReset() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    console.log('\n⚠️  WARNING: This will delete ALL data from the development database!');
    console.log('📊 Database:', DEVELOPMENT_DB);
    console.log('🗑️  Collections to be cleared:', this.collections.map(c => c.name).join(', '));

    const answer = await new Promise((resolve) => {
      rl.question('\n❓ Are you sure you want to proceed? (yes/no): ', (answer) => {
        rl.close();
        resolve(answer.toLowerCase().trim());
      });
    });

    if (answer !== 'yes' && answer !== 'y') {
      console.log('❌ Reset cancelled by user');
      return false;
    }

    return true;
  }

  async getCollectionStats() {
    console.log('\n📊 Current database statistics:');
    
    const stats = {};
    
    for (const collection of this.collections) {
      try {
        const count = await collection.model.countDocuments();
        stats[collection.name] = count;
        console.log(`   ${collection.name}: ${count} documents`);
      } catch (error) {
        stats[collection.name] = 'Error';
        console.log(`   ${collection.name}: Error counting documents`);
      }
    }

    return stats;
  }

  async resetCollection(collection) {
    try {
      const beforeCount = await collection.model.countDocuments();
      
      if (beforeCount === 0) {
        console.log(`   ⏭️  ${collection.name}: Already empty`);
        return { deleted: 0, success: true };
      }

      const result = await collection.model.deleteMany({});
      console.log(`   ✅ ${collection.name}: Deleted ${result.deletedCount} documents`);
      
      return { deleted: result.deletedCount, success: true };
    } catch (error) {
      console.log(`   ❌ ${collection.name}: Error - ${error.message}`);
      return { deleted: 0, success: false, error: error.message };
    }
  }

  async resetAllCollections() {
    console.log('\n🧹 Resetting collections...');
    
    const results = {
      totalDeleted: 0,
      successCount: 0,
      errorCount: 0,
      details: {}
    };

    for (const collection of this.collections) {
      const result = await this.resetCollection(collection);
      
      results.details[collection.name] = result;
      results.totalDeleted += result.deleted;
      
      if (result.success) {
        results.successCount++;
      } else {
        results.errorCount++;
      }
    }

    return results;
  }

  async resetIndexes() {
    console.log('\n🔄 Recreating indexes...');
    
    try {
      // Drop and recreate indexes for each collection
      for (const collection of this.collections) {
        try {
          await collection.model.collection.dropIndexes();
          await collection.model.ensureIndexes();
          console.log(`   ✅ ${collection.name}: Indexes recreated`);
        } catch (error) {
          // Some collections might not have indexes, ignore those errors
          if (!error.message.includes('ns not found')) {
            console.log(`   ⚠️  ${collection.name}: Index warning - ${error.message}`);
          }
        }
      }
    } catch (error) {
      console.log(`   ❌ Index recreation error: ${error.message}`);
    }
  }

  async validateReset() {
    console.log('\n✅ Validating reset...');
    
    let totalDocuments = 0;
    let emptyCollections = 0;
    
    for (const collection of this.collections) {
      try {
        const count = await collection.model.countDocuments();
        totalDocuments += count;
        
        if (count === 0) {
          emptyCollections++;
          console.log(`   ✅ ${collection.name}: Empty ✓`);
        } else {
          console.log(`   ⚠️  ${collection.name}: Still has ${count} documents`);
        }
      } catch (error) {
        console.log(`   ❌ ${collection.name}: Validation error - ${error.message}`);
      }
    }

    console.log(`\n📊 Validation Summary:`);
    console.log(`   Empty collections: ${emptyCollections}/${this.collections.length}`);
    console.log(`   Total remaining documents: ${totalDocuments}`);
    
    return totalDocuments === 0;
  }

  async generateReport(beforeStats, resetResults, isValid) {
    console.log('\n📋 RESET REPORT');
    console.log('=' * 50);
    
    console.log('\n📊 Before Reset:');
    Object.entries(beforeStats).forEach(([name, count]) => {
      console.log(`   ${name}: ${count}`);
    });
    
    console.log('\n🧹 Reset Results:');
    console.log(`   Collections processed: ${this.collections.length}`);
    console.log(`   Successful resets: ${resetResults.successCount}`);
    console.log(`   Failed resets: ${resetResults.errorCount}`);
    console.log(`   Total documents deleted: ${resetResults.totalDeleted}`);
    
    if (resetResults.errorCount > 0) {
      console.log('\n❌ Errors encountered:');
      Object.entries(resetResults.details).forEach(([name, result]) => {
        if (!result.success) {
          console.log(`   ${name}: ${result.error}`);
        }
      });
    }
    
    console.log(`\n✅ Database validation: ${isValid ? 'PASSED' : 'FAILED'}`);
    
    if (isValid) {
      console.log('\n🎉 Development database has been successfully reset!');
      console.log('💡 You can now run the seeding script to populate test data.');
    } else {
      console.log('\n⚠️  Reset completed but some data may remain. Check the logs above.');
    }
  }

  async closeConnection() {
    if (this.connection) {
      await mongoose.disconnect();
      console.log('\n🔌 Database connection closed');
    }
  }

  async run() {
    const startTime = Date.now();
    
    try {
      console.log('🗑️  Development Database Reset Tool\n');
      
      await this.connectToDatabase();
      
      const beforeStats = await this.getCollectionStats();
      
      const shouldProceed = await this.confirmReset();
      if (!shouldProceed) {
        return;
      }
      
      const resetResults = await this.resetAllCollections();
      await this.resetIndexes();
      const isValid = await this.validateReset();
      
      await this.generateReport(beforeStats, resetResults, isValid);
      
      const duration = Math.round((Date.now() - startTime) / 1000);
      console.log(`\n⏱️  Total time: ${duration} seconds`);
      
    } catch (error) {
      console.error('\n❌ RESET FAILED:', error.message);
      throw error;
    } finally {
      await this.closeConnection();
    }
  }
}

// Script execution
if (require.main === module) {
  const resetter = new DevelopmentDataResetter();
  
  resetter.run()
    .then(() => {
      console.log('\n✨ Reset completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Reset failed:', error.message);
      process.exit(1);
    });
}

module.exports = DevelopmentDataResetter;