require('dotenv').config();
const mongoose = require('mongoose');

// Database URIs
const PRODUCTION_DB = process.env.MONGODB_URI_PRODUCTION || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportal';
const DEVELOPMENT_DB = process.env.MONGODB_URI_DEVELOPMENT || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportalDevelopment';

class DatabaseComparator {
  constructor() {
    this.prodConnection = null;
    this.devConnection = null;
    this.comparisonResults = {
      collections: {
        onlyInProd: [],
        onlyInDev: [],
        inBoth: [],
        summary: {}
      },
      indexes: {
        differences: [],
        summary: {}
      },
      dataComparison: {
        counts: {},
        samples: {}
      }
    };
  }

  async connectToDatabases() {
    try {
      console.log('🔌 Connecting to databases...');
      
      this.prodConnection = await mongoose.createConnection(PRODUCTION_DB, {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
      
      this.devConnection = await mongoose.createConnection(DEVELOPMENT_DB, {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
      
      console.log(`✅ Connected to Production: ${this.prodConnection.host}`);
      console.log(`✅ Connected to Development: ${this.devConnection.host}`);
      
    } catch (error) {
      throw new Error(`Failed to connect to databases: ${error.message}`);
    }
  }

  async getCollectionNames(connection) {
    try {
      const db = connection.db;
      const collections = await db.listCollections().toArray();
      return collections.map(col => col.name).sort();
    } catch (error) {
      throw new Error(`Failed to get collection names: ${error.message}`);
    }
  }

  async compareCollections() {
    console.log('\n📂 Comparing collections...');
    
    const prodCollections = await this.getCollectionNames(this.prodConnection);
    const devCollections = await this.getCollectionNames(this.devConnection);
    
    // Find collections only in production
    const onlyInProd = prodCollections.filter(col => !devCollections.includes(col));
    
    // Find collections only in development
    const onlyInDev = devCollections.filter(col => !prodCollections.includes(col));
    
    // Find collections in both
    const inBoth = prodCollections.filter(col => devCollections.includes(col));
    
    this.comparisonResults.collections = {
      onlyInProd,
      onlyInDev,
      inBoth,
      summary: {
        prodTotal: prodCollections.length,
        devTotal: devCollections.length,
        common: inBoth.length,
        prodOnly: onlyInProd.length,
        devOnly: onlyInDev.length
      }
    };
    
    console.log(`   Production collections: ${prodCollections.length}`);
    console.log(`   Development collections: ${devCollections.length}`);
    console.log(`   Common collections: ${inBoth.length}`);
    
    if (onlyInProd.length > 0) {
      console.log(`   Only in production: ${onlyInProd.join(', ')}`);
    }
    
    if (onlyInDev.length > 0) {
      console.log(`   Only in development: ${onlyInDev.join(', ')}`);
    }
    
    return { prodCollections, devCollections, inBoth };
  }

  async getCollectionIndexes(connection, collectionName) {
    try {
      const collection = connection.db.collection(collectionName);
      const indexes = await collection.indexes();
      
      return indexes.map(index => ({
        name: index.name,
        key: index.key,
        unique: index.unique || false,
        sparse: index.sparse || false,
        background: index.background || false
      }));
    } catch (error) {
      console.warn(`Warning: Could not get indexes for ${collectionName}: ${error.message}`);
      return [];
    }
  }

  async compareIndexes(commonCollections) {
    console.log('\n🔍 Comparing indexes...');
    
    const indexDifferences = [];
    
    for (const collectionName of commonCollections) {
      try {
        const prodIndexes = await this.getCollectionIndexes(this.prodConnection, collectionName);
        const devIndexes = await this.getCollectionIndexes(this.devConnection, collectionName);
        
        // Compare index counts
        if (prodIndexes.length !== devIndexes.length) {
          indexDifferences.push({
            collection: collectionName,
            type: 'count_difference',
            prodCount: prodIndexes.length,
            devCount: devIndexes.length
          });
        }
        
        // Compare individual indexes
        const prodIndexNames = prodIndexes.map(idx => idx.name);
        const devIndexNames = devIndexes.map(idx => idx.name);
        
        const missingInDev = prodIndexNames.filter(name => !devIndexNames.includes(name));
        const extraInDev = devIndexNames.filter(name => !prodIndexNames.includes(name));
        
        if (missingInDev.length > 0) {
          indexDifferences.push({
            collection: collectionName,
            type: 'missing_in_dev',
            indexes: missingInDev
          });
        }
        
        if (extraInDev.length > 0) {
          indexDifferences.push({
            collection: collectionName,
            type: 'extra_in_dev',
            indexes: extraInDev
          });
        }
        
        console.log(`   ${collectionName}: ${prodIndexes.length} prod indexes, ${devIndexes.length} dev indexes`);
        
      } catch (error) {
        console.warn(`   Warning: Could not compare indexes for ${collectionName}: ${error.message}`);
      }
    }
    
    this.comparisonResults.indexes = {
      differences: indexDifferences,
      summary: {
        collectionsCompared: commonCollections.length,
        collectionsWithDifferences: indexDifferences.length
      }
    };
    
    return indexDifferences;
  }

  async getCollectionCount(connection, collectionName) {
    try {
      const collection = connection.db.collection(collectionName);
      return await collection.countDocuments();
    } catch (error) {
      console.warn(`Warning: Could not count documents in ${collectionName}: ${error.message}`);
      return 0;
    }
  }

  async compareDataCounts(commonCollections) {
    console.log('\n📊 Comparing data counts...');
    
    const counts = {};
    
    for (const collectionName of commonCollections) {
      try {
        const prodCount = await this.getCollectionCount(this.prodConnection, collectionName);
        const devCount = await this.getCollectionCount(this.devConnection, collectionName);
        
        counts[collectionName] = {
          production: prodCount,
          development: devCount,
          difference: devCount - prodCount,
          percentageChange: prodCount > 0 ? ((devCount - prodCount) / prodCount * 100).toFixed(1) : 'N/A'
        };
        
        console.log(`   ${collectionName}: prod=${prodCount}, dev=${devCount} (${counts[collectionName].percentageChange}%)`);
        
      } catch (error) {
        console.warn(`   Warning: Could not compare counts for ${collectionName}: ${error.message}`);
        counts[collectionName] = {
          production: 'Error',
          development: 'Error',
          difference: 'Error',
          percentageChange: 'Error'
        };
      }
    }
    
    this.comparisonResults.dataComparison.counts = counts;
    return counts;
  }

  async getSampleData(connection, collectionName, limit = 3) {
    try {
      const collection = connection.db.collection(collectionName);
      const samples = await collection.find({}).limit(limit).toArray();
      
      return samples.map(doc => {
        // Remove _id and other sensitive fields for cleaner comparison
        const { _id, __v, password, ...cleanDoc } = doc;
        return cleanDoc;
      });
    } catch (error) {
      console.warn(`Warning: Could not get sample data for ${collectionName}: ${error.message}`);
      return [];
    }
  }

  async compareSampleData(commonCollections) {
    console.log('\n🔬 Comparing sample data structures...');
    
    const samples = {};
    const structureDifferences = [];
    
    for (const collectionName of commonCollections.slice(0, 5)) { // Limit to first 5 collections
      try {
        const prodSamples = await this.getSampleData(this.prodConnection, collectionName, 1);
        const devSamples = await this.getSampleData(this.devConnection, collectionName, 1);
        
        if (prodSamples.length > 0 && devSamples.length > 0) {
          const prodKeys = Object.keys(prodSamples[0]).sort();
          const devKeys = Object.keys(devSamples[0]).sort();
          
          const missingInDev = prodKeys.filter(key => !devKeys.includes(key));
          const extraInDev = devKeys.filter(key => !prodKeys.includes(key));
          
          if (missingInDev.length > 0 || extraInDev.length > 0) {
            structureDifferences.push({
              collection: collectionName,
              missingInDev,
              extraInDev
            });
          }
          
          samples[collectionName] = {
            prodFieldCount: prodKeys.length,
            devFieldCount: devKeys.length,
            commonFields: prodKeys.filter(key => devKeys.includes(key)).length
          };
          
          console.log(`   ${collectionName}: ${prodKeys.length} prod fields, ${devKeys.length} dev fields`);
        }
      } catch (error) {
        console.warn(`   Warning: Could not compare sample data for ${collectionName}: ${error.message}`);
      }
    }
    
    this.comparisonResults.dataComparison.samples = samples;
    this.comparisonResults.dataComparison.structureDifferences = structureDifferences;
    
    return { samples, structureDifferences };
  }

  async generateComparisonReport() {
    console.log('\n📋 DATABASE COMPARISON REPORT');
    console.log('=' * 60);
    
    // Collections Summary
    console.log('\n📂 Collections Summary:');
    console.log(`   Production: ${this.comparisonResults.collections.summary.prodTotal} collections`);
    console.log(`   Development: ${this.comparisonResults.collections.summary.devTotal} collections`);
    console.log(`   Common: ${this.comparisonResults.collections.summary.common} collections`);
    
    if (this.comparisonResults.collections.onlyInProd.length > 0) {
      console.log(`   Only in Production: ${this.comparisonResults.collections.onlyInProd.join(', ')}`);
    }
    
    if (this.comparisonResults.collections.onlyInDev.length > 0) {
      console.log(`   Only in Development: ${this.comparisonResults.collections.onlyInDev.join(', ')}`);
    }
    
    // Index Summary
    console.log('\n🔍 Index Summary:');
    console.log(`   Collections compared: ${this.comparisonResults.indexes.summary.collectionsCompared}`);
    console.log(`   Collections with index differences: ${this.comparisonResults.indexes.summary.collectionsWithDifferences}`);
    
    if (this.comparisonResults.indexes.differences.length > 0) {
      console.log('\n   Index Differences:');
      this.comparisonResults.indexes.differences.forEach(diff => {
        console.log(`   • ${diff.collection}: ${diff.type}`);
        if (diff.indexes) {
          console.log(`     ${diff.indexes.join(', ')}`);
        }
      });
    }
    
    // Data Count Summary
    console.log('\n📊 Data Count Comparison:');
    Object.entries(this.comparisonResults.dataComparison.counts).forEach(([collection, data]) => {
      const change = data.percentageChange !== 'N/A' ? ` (${data.percentageChange}%)` : '';
      console.log(`   ${collection}: ${data.production} → ${data.development}${change}`);
    });
    
    // Structure Summary
    if (this.comparisonResults.dataComparison.structureDifferences) {
      console.log('\n🔬 Data Structure Differences:');
      if (this.comparisonResults.dataComparison.structureDifferences.length === 0) {
        console.log('   No structural differences found in sampled collections');
      } else {
        this.comparisonResults.dataComparison.structureDifferences.forEach(diff => {
          console.log(`   ${diff.collection}:`);
          if (diff.missingInDev.length > 0) {
            console.log(`     Missing in dev: ${diff.missingInDev.join(', ')}`);
          }
          if (diff.extraInDev.length > 0) {
            console.log(`     Extra in dev: ${diff.extraInDev.join(', ')}`);
          }
        });
      }
    }
    
    // Overall Assessment
    console.log('\n🎯 Overall Assessment:');
    const hasCollectionDifferences = this.comparisonResults.collections.onlyInProd.length > 0 || 
                                   this.comparisonResults.collections.onlyInDev.length > 0;
    const hasIndexDifferences = this.comparisonResults.indexes.differences.length > 0;
    const hasStructureDifferences = this.comparisonResults.dataComparison.structureDifferences && 
                                   this.comparisonResults.dataComparison.structureDifferences.length > 0;
    
    if (!hasCollectionDifferences && !hasIndexDifferences && !hasStructureDifferences) {
      console.log('   ✅ Databases are structurally similar');
    } else {
      console.log('   ⚠️  Databases have some differences:');
      if (hasCollectionDifferences) console.log('      - Collection differences detected');
      if (hasIndexDifferences) console.log('      - Index differences detected');
      if (hasStructureDifferences) console.log('      - Data structure differences detected');
    }
    
    console.log(`\n🔗 Production: ${PRODUCTION_DB.split('/').pop()}`);
    console.log(`🔗 Development: ${DEVELOPMENT_DB.split('/').pop()}`);
    
    return this.comparisonResults;
  }

  async closeConnections() {
    if (this.prodConnection) {
      await this.prodConnection.close();
      console.log('\n🔌 Closed production database connection');
    }
    
    if (this.devConnection) {
      await this.devConnection.close();
      console.log('🔌 Closed development database connection');
    }
  }

  async run() {
    const startTime = Date.now();
    
    try {
      console.log('🔄 Database Structure Comparison Tool\n');
      
      await this.connectToDatabases();
      
      const { inBoth } = await this.compareCollections();
      await this.compareIndexes(inBoth);
      await this.compareDataCounts(inBoth);
      await this.compareSampleData(inBoth);
      
      const results = await this.generateComparisonReport();
      
      const duration = Math.round((Date.now() - startTime) / 1000);
      console.log(`\n⏱️  Total time: ${duration} seconds`);
      
      return results;
      
    } catch (error) {
      console.error('\n❌ COMPARISON FAILED:', error.message);
      throw error;
    } finally {
      await this.closeConnections();
    }
  }
}

// Script execution
if (require.main === module) {
  const comparator = new DatabaseComparator();
  
  comparator.run()
    .then(() => {
      console.log('\n✨ Comparison completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Comparison failed:', error.message);
      process.exit(1);
    });
}

module.exports = DatabaseComparator;