require('dotenv').config();
const mongoose = require('mongoose');

// Import models
const User = require('../models/User');
const Category = require('../models/Category');
const News = require('../models/News');
const Ad = require('../models/Ad');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const FactCheck = require('../models/FactCheck');

// Development database URI
const DEVELOPMENT_DB = process.env.MONGODB_URI_DEVELOPMENT || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportalDevelopment';

class TestDataValidator {
  constructor() {
    this.connection = null;
    this.validationResults = {
      passed: 0,
      failed: 0,
      warnings: 0,
      details: [],
      summary: {}
    };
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

  addResult(test, status, message, details = null) {
    const result = {
      test,
      status, // 'pass', 'fail', 'warning'
      message,
      details,
      timestamp: new Date()
    };

    this.validationResults.details.push(result);

    if (status === 'pass') {
      this.validationResults.passed++;
      console.log(`   ✅ ${test}: ${message}`);
    } else if (status === 'fail') {
      this.validationResults.failed++;
      console.log(`   ❌ ${test}: ${message}`);
    } else if (status === 'warning') {
      this.validationResults.warnings++;
      console.log(`   ⚠️  ${test}: ${message}`);
    }

    if (details) {
      console.log(`      📝 Details: ${JSON.stringify(details, null, 2)}`);
    }
  }

  async validateBasicCounts() {
    console.log('\n🔢 Validating basic document counts...');

    const counts = {
      users: await User.countDocuments(),
      categories: await Category.countDocuments(),
      news: await News.countDocuments(),
      ads: await Ad.countDocuments(),
      comments: await Comment.countDocuments(),
      likes: await Like.countDocuments(),
      factChecks: await FactCheck.countDocuments()
    };

    this.validationResults.summary.counts = counts;

    // Test minimum expected counts
    if (counts.users >= 5) {
      this.addResult('User Count', 'pass', `${counts.users} users found (minimum 5 expected)`);
    } else {
      this.addResult('User Count', 'fail', `Only ${counts.users} users found (minimum 5 expected)`);
    }

    if (counts.categories >= 10) {
      this.addResult('Category Count', 'pass', `${counts.categories} categories found (minimum 10 expected)`);
    } else {
      this.addResult('Category Count', 'fail', `Only ${counts.categories} categories found (minimum 10 expected)`);
    }

    if (counts.news >= 40) {
      this.addResult('News Count', 'pass', `${counts.news} news articles found (minimum 40 expected)`);
    } else {
      this.addResult('News Count', 'fail', `Only ${counts.news} news articles found (minimum 40 expected)`);
    }

    return counts;
  }

  async validateUserRoles() {
    console.log('\n👥 Validating user roles...');

    const roleDistribution = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const roles = {};
    roleDistribution.forEach(role => {
      roles[role._id] = role.count;
    });

    this.validationResults.summary.userRoles = roles;

    // Check for essential roles
    const requiredRoles = ['ADMIN', 'MODERATOR', 'EDITOR', 'REPORTER', 'USER'];

    requiredRoles.forEach(role => {
      if (roles[role] && roles[role] > 0) {
        this.addResult(`${role} Role`, 'pass', `${roles[role]} ${role.toLowerCase()}(s) found`);
      } else {
        this.addResult(`${role} Role`, 'fail', `No ${role.toLowerCase()}s found`);
      }
    });

    return roles;
  }

  async validateCategories() {
    console.log('\n📂 Validating categories...');

    const categories = await Category.find({}).select('name isActive newsCount');
    const activeCategories = categories.filter(cat => cat.isActive);

    this.validationResults.summary.categories = {
      total: categories.length,
      active: activeCategories.length,
      inactive: categories.length - activeCategories.length
    };

    if (activeCategories.length >= 10) {
      this.addResult('Active Categories', 'pass', `${activeCategories.length} active categories`);
    } else {
      this.addResult('Active Categories', 'warning', `Only ${activeCategories.length} active categories`);
    }

    // Check for standard categories
    const expectedCategories = ['Politics', 'Sports', 'Entertainment', 'Technology', 'Health', 'Education', 'Business'];
    const foundCategories = categories.map(cat => cat.name);

    expectedCategories.forEach(expectedCat => {
      if (foundCategories.includes(expectedCat)) {
        this.addResult(`Category: ${expectedCat}`, 'pass', 'Category exists');
      } else {
        this.addResult(`Category: ${expectedCat}`, 'warning', 'Category missing');
      }
    });

    return categories;
  }

  async validateNews() {
    console.log('\n📰 Validating news articles...');

    // Basic news statistics
    const newsStats = await News.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          published: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
          premium: { $sum: { $cond: [{ $eq: ['$accessType', 'premium'] }, 1, 0] } },
          featured: { $sum: { $cond: ['$featured', 1, 0] } },
          trending: { $sum: { $cond: ['$trending', 1, 0] } },
          breaking: { $sum: { $cond: ['$breaking', 1, 0] } },
          avgViews: { $avg: '$views' },
          avgLikes: { $avg: '$likes' }
        }
      }
    ]);

    const stats = newsStats[0] || {};
    this.validationResults.summary.newsStats = stats;

    if (stats.total >= 40) {
      this.addResult('News Articles Total', 'pass', `${stats.total} articles found`);
    } else {
      this.addResult('News Articles Total', 'fail', `Only ${stats.total} articles found (minimum 40 expected)`);
    }

    if (stats.published > 0) {
      this.addResult('Published News', 'pass', `${stats.published} published articles`);
    } else {
      this.addResult('Published News', 'warning', 'No published articles found');
    }

    if (stats.premium > 0) {
      this.addResult('Premium Content', 'pass', `${stats.premium} premium articles`);
    } else {
      this.addResult('Premium Content', 'warning', 'No premium content found');
    }

    // Check category distribution
    const categoryDistribution = await News.aggregate([
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'categoryInfo'
        }
      },
      { $unwind: '$categoryInfo' },
      {
        $group: {
          _id: '$categoryInfo.name',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    this.validationResults.summary.categoryDistribution = categoryDistribution;

    if (categoryDistribution.length >= 8) {
      this.addResult('Category Distribution', 'pass', `News distributed across ${categoryDistribution.length} categories`);
    } else {
      this.addResult('Category Distribution', 'warning', `News only in ${categoryDistribution.length} categories`);
    }

    return stats;
  }

  async validateGeographicDistribution() {
    console.log('\n🗺️  Validating geographic distribution...');

    const geoStats = await News.aggregate([
      {
        $group: {
          _id: '$geotag.state',
          count: { $sum: 1 },
          districts: { $addToSet: '$geotag.district' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const totalStates = geoStats.length;
    const totalDistricts = geoStats.reduce((acc, state) => acc + state.districts.length, 0);

    this.validationResults.summary.geographic = {
      states: totalStates,
      districts: totalDistricts,
      distribution: geoStats.slice(0, 10) // Top 10 states
    };

    if (totalStates >= 10) {
      this.addResult('State Coverage', 'pass', `News from ${totalStates} states`);
    } else {
      this.addResult('State Coverage', 'warning', `News from only ${totalStates} states`);
    }

    if (totalDistricts >= 20) {
      this.addResult('District Coverage', 'pass', `News from ${totalDistricts} districts`);
    } else {
      this.addResult('District Coverage', 'warning', `News from only ${totalDistricts} districts`);
    }

    return geoStats;
  }

  async validateLanguageDistribution() {
    console.log('\n🗣️  Validating language distribution...');

    const languageStats = await News.aggregate([
      {
        $group: {
          _id: '$language',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    this.validationResults.summary.languages = languageStats;

    const languages = languageStats.map(lang => lang._id);
    const expectedLanguages = ['Hindi', 'English'];

    expectedLanguages.forEach(lang => {
      const found = languageStats.find(l => l._id === lang);
      if (found) {
        this.addResult(`Language: ${lang}`, 'pass', `${found.count} articles in ${lang}`);
      } else {
        this.addResult(`Language: ${lang}`, 'warning', `No articles in ${lang}`);
      }
    });

    if (languages.length >= 3) {
      this.addResult('Language Diversity', 'pass', `Content in ${languages.length} languages`);
    } else {
      this.addResult('Language Diversity', 'warning', `Content in only ${languages.length} languages`);
    }

    return languageStats;
  }

  async validateMediaContent() {
    console.log('\n🖼️  Validating media content...');

    const mediaStats = await News.aggregate([
      {
        $project: {
          hasMedia: { $gt: [{ $size: { $ifNull: ['$media', []] } }, 0] },
          mediaCount: { $size: { $ifNull: ['$media', []] } }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          withMedia: { $sum: { $cond: ['$hasMedia', 1, 0] } },
          avgMediaCount: { $avg: '$mediaCount' }
        }
      }
    ]);

    const stats = mediaStats[0] || {};
    this.validationResults.summary.media = stats;

    if (stats.withMedia === stats.total && stats.total > 0) {
      this.addResult('Media Coverage', 'pass', `All ${stats.total} articles have media content`);
    } else {
      this.addResult('Media Coverage', 'warning', `Only ${stats.withMedia}/${stats.total} articles have media`);
    }

    // Check for test image usage
    const testImageUsage = await News.countDocuments({
      'media.url': '/uploads/news/images/test_seed_image.jpeg'
    });

    if (testImageUsage > 0) {
      this.addResult('Test Image Usage', 'pass', `${testImageUsage} articles using test image`);
    } else {
      this.addResult('Test Image Usage', 'warning', 'No articles using test seed image');
    }

    return stats;
  }

  async validateDataIntegrity() {
    console.log('\n🔍 Validating data integrity...');

    // Check for orphaned references
    const newsWithInvalidCategory = await News.countDocuments({
      category: { $exists: true },
      $expr: {
        $eq: [
          {
            $size: {
              $filter: {
                input: { $objectToArray: "$$ROOT" },
                cond: { $eq: ["$$this.k", "category"] }
              }
            }
          }, 0
        ]
      }
    });

    if (newsWithInvalidCategory === 0) {
      this.addResult('Category References', 'pass', 'All news articles have valid category references');
    } else {
      this.addResult('Category References', 'fail', `${newsWithInvalidCategory} news articles with invalid category references`);
    }

    // Check for missing required fields
    const newsWithoutTitle = await News.countDocuments({ title: { $exists: false } });
    const newsWithoutDescription = await News.countDocuments({ description: { $exists: false } });
    const newsWithoutReporter = await News.countDocuments({ reporter: { $exists: false } });

    if (newsWithoutTitle === 0) {
      this.addResult('Title Field', 'pass', 'All news articles have titles');
    } else {
      this.addResult('Title Field', 'fail', `${newsWithoutTitle} news articles missing titles`);
    }

    if (newsWithoutDescription === 0) {
      this.addResult('Description Field', 'pass', 'All news articles have descriptions');
    } else {
      this.addResult('Description Field', 'fail', `${newsWithoutDescription} news articles missing descriptions`);
    }

    if (newsWithoutReporter === 0) {
      this.addResult('Reporter Field', 'pass', 'All news articles have reporters assigned');
    } else {
      this.addResult('Reporter Field', 'warning', `${newsWithoutReporter} news articles without reporters`);
    }
  }

  async generateValidationReport() {
    console.log('\n📋 VALIDATION REPORT');
    console.log('=' * 60);

    console.log(`\n📊 Test Results Summary:`);
    console.log(`   ✅ Passed: ${this.validationResults.passed}`);
    console.log(`   ❌ Failed: ${this.validationResults.failed}`);
    console.log(`   ⚠️  Warnings: ${this.validationResults.warnings}`);
    console.log(`   📝 Total Tests: ${this.validationResults.details.length}`);

    const passRate = ((this.validationResults.passed / this.validationResults.details.length) * 100).toFixed(1);
    console.log(`   📈 Pass Rate: ${passRate}%`);

    console.log(`\n📈 Data Summary:`);
    if (this.validationResults.summary.counts) {
      Object.entries(this.validationResults.summary.counts).forEach(([key, value]) => {
        console.log(`   ${key}: ${value}`);
      });
    }

    if (this.validationResults.summary.newsStats) {
      console.log(`\n📰 News Statistics:`);
      console.log(`   Published: ${this.validationResults.summary.newsStats.published}`);
      console.log(`   Premium: ${this.validationResults.summary.newsStats.premium}`);
      console.log(`   Featured: ${this.validationResults.summary.newsStats.featured}`);
      console.log(`   Trending: ${this.validationResults.summary.newsStats.trending}`);
      console.log(`   Breaking: ${this.validationResults.summary.newsStats.breaking}`);
    }

    if (this.validationResults.summary.geographic) {
      console.log(`\n🗺️  Geographic Coverage:`);
      console.log(`   States: ${this.validationResults.summary.geographic.states}`);
      console.log(`   Districts: ${this.validationResults.summary.geographic.districts}`);
    }

    if (this.validationResults.failed > 0) {
      console.log(`\n❌ Failed Tests:`);
      this.validationResults.details
        .filter(result => result.status === 'fail')
        .forEach(result => {
          console.log(`   • ${result.test}: ${result.message}`);
        });
    }

    if (this.validationResults.warnings > 0) {
      console.log(`\n⚠️  Warnings:`);
      this.validationResults.details
        .filter(result => result.status === 'warning')
        .forEach(result => {
          console.log(`   • ${result.test}: ${result.message}`);
        });
    }

    console.log(`\n🔗 Database: ${DEVELOPMENT_DB.split('/').pop()}`);

    if (this.validationResults.failed === 0) {
      console.log('\n🎉 All critical tests passed! The test data is ready for use.');
    } else {
      console.log('\n⚠️  Some tests failed. Please review the issues above.');
    }

    return this.validationResults;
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
      console.log('🔍 Test Data Validation Tool\n');

      await this.connectToDatabase();

      await this.validateBasicCounts();
      await this.validateUserRoles();
      await this.validateCategories();
      await this.validateNews();
      await this.validateGeographicDistribution();
      await this.validateLanguageDistribution();
      await this.validateMediaContent();
      await this.validateDataIntegrity();

      const results = await this.generateValidationReport();

      const duration = Math.round((Date.now() - startTime) / 1000);
      console.log(`\n⏱️  Total time: ${duration} seconds`);

      return results;

    } catch (error) {
      console.error('\n❌ VALIDATION FAILED:', error.message);
      throw error;
    } finally {
      await this.closeConnection();
    }
  }
}

// Script execution
if (require.main === module) {
  const validator = new TestDataValidator();

  validator.run()
    .then((results) => {
      const exitCode = results.failed > 0 ? 1 : 0;
      console.log(`\n✨ Validation completed with exit code: ${exitCode}`);
      process.exit(exitCode);
    })
    .catch((error) => {
      console.error('\n💥 Validation failed:', error.message);
      process.exit(1);
    });
}

module.exports = TestDataValidator;