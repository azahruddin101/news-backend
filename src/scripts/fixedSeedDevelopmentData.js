require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');

// Import models
const User = require('../models/User');
const Category = require('../models/Category'); 
const News = require('../models/News');

// Database URIs
const PRODUCTION_DB = process.env.MONGODB_URI_PRODUCTION || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportal';
const DEVELOPMENT_DB = process.env.MONGODB_URI_DEVELOPMENT || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportalDevelopment';

// Indian cities (subset for simplicity)
const INDIAN_LOCATIONS = [
  { city: 'New Delhi', district: 'New Delhi', state: 'Delhi', coordinates: { latitude: 28.6139, longitude: 77.2090 } },
  { city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', coordinates: { latitude: 19.0760, longitude: 72.8777 } },
  { city: 'Bangalore', district: 'Bangalore Urban', state: 'Karnataka', coordinates: { latitude: 12.9716, longitude: 77.5946 } },
  { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', coordinates: { latitude: 13.0827, longitude: 80.2707 } },
  { city: 'Kolkata', district: 'Kolkata', state: 'West Bengal', coordinates: { latitude: 22.5726, longitude: 88.3639 } },
  { city: 'Hyderabad', district: 'Hyderabad', state: 'Telangana', coordinates: { latitude: 17.3850, longitude: 78.4867 } },
  { city: 'Pune', district: 'Pune', state: 'Maharashtra', coordinates: { latitude: 18.5204, longitude: 73.8567 } },
  { city: 'Ahmedabad', district: 'Ahmedabad', state: 'Gujarat', coordinates: { latitude: 23.0225, longitude: 72.5714 } }
];

// Simple news templates
const NEWS_TEMPLATES = {
  'Politics': [
    { title: 'Government Announces New Policy Changes', description: 'The government has announced several new policy changes that will affect citizens across the country. These changes include updates to taxation, education, and healthcare policies.', tags: ['politics', 'government', 'policy'], language: 'English' },
    { title: 'नई शिक्षा नीति लागू', description: 'सरकार ने नई शिक्षा नीति को लागू करने की घोषणा की है। इससे शिक्षा व्यवस्था में महत्वपूर्ण बदलाव होंगे।', tags: ['राजनीति', 'शिक्षा'], language: 'Hindi' },
    { title: 'Election Commission Prepares for Upcoming Elections', description: 'The Election Commission has started preparations for the upcoming state elections scheduled for next month. All necessary arrangements are being made.', tags: ['election', 'politics'], language: 'English' }
  ],
  'Sports': [
    { title: 'Local Cricket Team Wins Championship', description: 'The local cricket team has won the district championship after defeating the defending champions in a thrilling final match.', tags: ['cricket', 'sports', 'championship'], language: 'English' },
    { title: 'फुटबॉल टूर्नामेंट शुरू', description: 'जिला स्तरीय फुटबॉल टूर्नामेंट का आरंभ हो गया है। इसमें 16 टीमें भाग ले रही हैं।', tags: ['फुटबॉल', 'खेल'], language: 'Hindi' },
    { title: 'Youth Olympics Training Camp Begins', description: 'A training camp for young athletes preparing for the Youth Olympics has begun in the city. Expert coaches will train participants.', tags: ['olympics', 'youth', 'training'], language: 'English' }
  ],
  'Technology': [
    { title: 'Smart City Project Launched', description: 'The smart city project has been officially launched with new digital infrastructure and IoT implementations across the city.', tags: ['smart city', 'technology', 'IoT'], language: 'English' },
    { title: 'डिजिटल इंडिया कार्यक्रम का विस्तार', description: 'डिजिटल इंडिया कार्यक्रम के तहत नई सुविधाएं शुरू की गई हैं। इससे नागरिकों को बेहतर सेवाएं मिलेंगी।', tags: ['डिजिटल', 'तकनीक'], language: 'Hindi' },
    { title: 'New Tech Hub Opens in City', description: 'A new technology hub has opened in the city, bringing together startups and established tech companies under one roof.', tags: ['technology', 'startup', 'hub'], language: 'English' }
  ],
  'Health': [
    { title: 'Free Health Checkup Camp Organized', description: 'A free health checkup camp was organized by the local health department. Over 500 people benefited from the camp.', tags: ['health', 'medical', 'camp'], language: 'English' },
    { title: 'टीकाकरण अभियान सफल', description: 'जिले में चलाया गया टीकाकरण अभियान सफल रहा है। 95% लक्ष्य पूरा हुआ है।', tags: ['स्वास्थ्य', 'टीकाकरण'], language: 'Hindi' },
    { title: 'New Hospital Wing Inaugurated', description: 'A new wing of the district hospital was inaugurated, adding 100 more beds and modern medical facilities.', tags: ['hospital', 'healthcare', 'infrastructure'], language: 'English' }
  ],
  'Education': [
    { title: 'School Merit Awards Distributed', description: 'Annual merit awards were distributed to outstanding students in various categories including academics, sports, and cultural activities.', tags: ['education', 'awards', 'students'], language: 'English' },
    { title: 'नई लाइब्रेरी का उद्घाटन', description: 'शहर में एक नई आधुनिक लाइब्रेरी का उद्घाटन हुआ है। इसमें डिजिटल सुविधाएं भी उपलब्ध हैं।', tags: ['शिक्षा', 'पुस्तकालय'], language: 'Hindi' },
    { title: 'Teacher Training Program Conducted', description: 'A comprehensive teacher training program was conducted focusing on modern teaching methods and digital tools.', tags: ['teacher', 'training', 'education'], language: 'English' }
  ],
  'Business': [
    { title: 'Local Industries Report Growth', description: 'Local manufacturing industries have reported significant growth this quarter with increased production and employment.', tags: ['business', 'industry', 'growth'], language: 'English' },
    { title: 'नया व्यापारिक केंद्र खुला', description: 'शहर में नया व्यापारिक केंद्र खुला है। इससे रोजगार के नए अवसर मिलेंगे।', tags: ['व्यापार', 'रोजगार'], language: 'Hindi' },
    { title: 'Export Business Shows Promise', description: 'The export business in the region has shown promising trends with new international partnerships being formed.', tags: ['export', 'business', 'trade'], language: 'English' }
  ],
  'Entertainment': [
    { title: 'Cultural Festival Begins', description: 'The annual cultural festival has begun with performances by local artists and cultural groups from across the region.', tags: ['culture', 'festival', 'arts'], language: 'English' },
    { title: 'फिल्म फेस्टिवल का आयोजन', description: 'शहर में फिल्म फेस्टिवल का आयोजन किया गया है। इसमें क्षेत्रीय और राष्ट्रीय फिल्में दिखाई जाएंगी।', tags: ['फिल्म', 'मनोरंजन'], language: 'Hindi' },
    { title: 'Music Concert Attracts Large Audience', description: 'A music concert featuring renowned artists attracted a large audience and was praised for its organization.', tags: ['music', 'concert', 'entertainment'], language: 'English' }
  ],
  'Crime': [
    { title: 'Police Conduct Anti-Crime Operation', description: 'Local police conducted a successful anti-crime operation resulting in several arrests and recovery of stolen goods.', tags: ['police', 'crime', 'law enforcement'], language: 'English' },
    { title: 'साइबर सुरक्षा जागरूकता', description: 'साइबर अपराधों से बचने के लिए जागरूकता कार्यक्रम आयोजित किया गया। नागरिकों को सुरक्षा के तरीके बताए गए।', tags: ['साइबर', 'सुरक्षा'], language: 'Hindi' },
    { title: 'Community Safety Initiative Launched', description: 'A new community safety initiative has been launched involving local residents and law enforcement agencies.', tags: ['safety', 'community', 'initiative'], language: 'English' }
  ],
  'Weather': [
    { title: 'Monsoon Arrives Earlier Than Expected', description: 'The monsoon has arrived two weeks earlier than expected, bringing relief from the heat and good news for farmers.', tags: ['monsoon', 'weather', 'agriculture'], language: 'English' },
    { title: 'तापमान में गिरावट', description: 'अचानक मौसम बदलने से तापमान में गिरावट आई है। मौसम विभाग ने और बारिश की संभावना जताई है।', tags: ['मौसम', 'तापमान'], language: 'Hindi' },
    { title: 'Weather Warning Issued for Heavy Rains', description: 'The meteorological department has issued a weather warning for heavy rains in the next 48 hours.', tags: ['weather', 'warning', 'rain'], language: 'English' }
  ],
  'Local News': [
    { title: 'New Market Complex Opens', description: 'A new market complex has opened providing better facilities for vendors and shoppers in the area.', tags: ['market', 'local', 'infrastructure'], language: 'English' },
    { title: 'सड़क निर्माण कार्य शुरू', description: 'शहर की मुख्य सड़कों के सुधार का कार्य शुरू हो गया है। यह काम तीन महीने में पूरा होगा।', tags: ['सड़क', 'निर्माण'], language: 'Hindi' },
    { title: 'Community Center Renovated', description: 'The local community center has been renovated with new facilities and modern amenities for residents.', tags: ['community', 'renovation', 'local'], language: 'English' }
  ],
  'Other': [
    { title: 'Environmental Awareness Campaign', description: 'An environmental awareness campaign has been launched to promote tree plantation and waste management among citizens.', tags: ['environment', 'awareness', 'campaign'], language: 'English' },
    { title: 'स्वच्छता अभियान सफल', description: 'शहर में चलाया गया स्वच्छता अभियान सफल रहा है। नागरिकों ने बढ़-चढ़कर हिस्सा लिया।', tags: ['स्वच्छता', 'अभियान'], language: 'Hindi' },
    { title: 'Heritage Walk Program Launched', description: 'A heritage walk program has been launched to promote local history and attract tourists to historical sites.', tags: ['heritage', 'tourism', 'history'], language: 'English' }
  ]
};

// Configuration
const CONFIG = {
  ARTICLES_PER_CATEGORY: parseInt(process.env.ARTICLES_PER_CATEGORY) || 5,
  TEST_IMAGE_PATH: '/uploads/news/images/test_seed_image.jpeg'
};

class FixedDevelopmentDataSeeder {
  constructor() {
    this.prodConnection = null;
    this.devConnection = null;
    this.categories = [];
    this.users = [];
    this.reporters = [];
    this.editors = [];
    this.seedStats = {
      categoriesSeeded: 0,
      usersSeeded: 0,
      newsSeeded: 0,
      errors: []
    };
  }

  async connectToDatabase(uri, dbName) {
    try {
      const connection = await mongoose.createConnection(uri);
      console.log(`Connected to ${dbName}: ${connection.host}`);
      return connection;
    } catch (error) {
      throw new Error(`Failed to connect to ${dbName}: ${error.message}`);
    }
  }

  async initializeConnections() {
    console.log('🔌 Initializing database connections...');
    
    this.prodConnection = await this.connectToDatabase(PRODUCTION_DB, 'Production DB');
    this.devConnection = await this.connectToDatabase(DEVELOPMENT_DB, 'Development DB');
    
    this.prodUser = this.prodConnection.model('User', User.schema);
    this.prodCategory = this.prodConnection.model('Category', Category.schema);
    
    this.devUser = this.devConnection.model('User', User.schema);
    this.devCategory = this.devConnection.model('Category', Category.schema);
    this.devNews = this.devConnection.model('News', News.schema);
  }

  async fetchProductionData() {
    console.log('📊 Fetching data from production database...');
    
    this.categories = await this.prodCategory.find({ isActive: true }).sort({ displayOrder: 1 });
    console.log(`Found ${this.categories.length} categories in production`);
    
    this.users = await this.prodUser.find({}).select('+password');
    console.log(`Found ${this.users.length} users in production`);
    
    this.reporters = this.users.filter(user => user.role === 'REPORTER');
    this.editors = this.users.filter(user => user.role === 'EDITOR');
    
    console.log(`Reporters: ${this.reporters.length}, Editors: ${this.editors.length}`);
  }

  async clearDevelopmentData() {
    console.log('🧹 Clearing existing development data...');
    
    await this.devNews.deleteMany({});
    await this.devCategory.deleteMany({});
    await this.devUser.deleteMany({});
    
    console.log('Development database cleared successfully');
  }

  async seedUsers() {
    console.log('👥 Seeding users...');
    
    const usersToSeed = this.users.map(user => {
      const userData = user.toObject();
      delete userData._id;
      delete userData.__v;
      return userData;
    });
    
    await this.devUser.insertMany(usersToSeed);
    this.seedStats.usersSeeded = usersToSeed.length;
    
    console.log(`✅ Seeded ${usersToSeed.length} users`);
    
    this.devUsers = await this.devUser.find({});
    this.devReporters = this.devUsers.filter(user => user.role === 'REPORTER');
    this.devEditors = this.devUsers.filter(user => user.role === 'EDITOR');
  }

  async seedCategories() {
    console.log('📂 Seeding categories...');
    
    const categoriesToSeed = this.categories.map(category => {
      const categoryData = category.toObject();
      delete categoryData._id;
      delete categoryData.__v;
      const adminUser = this.devUsers.find(user => user.role === 'ADMIN');
      categoryData.createdBy = adminUser._id;
      return categoryData;
    });
    
    const seededCategories = await this.devCategory.insertMany(categoriesToSeed);
    this.seedStats.categoriesSeeded = seededCategories.length;
    
    console.log(`✅ Seeded ${seededCategories.length} categories`);
    
    this.devCategories = seededCategories;
  }

  getRandomLocation() {
    return INDIAN_LOCATIONS[Math.floor(Math.random() * INDIAN_LOCATIONS.length)];
  }

  getRandomReporter() {
    if (this.devReporters.length === 0) return null;
    return this.devReporters[Math.floor(Math.random() * this.devReporters.length)];
  }

  getRandomEditor() {
    if (this.devEditors.length === 0) return null;
    return this.devEditors[Math.floor(Math.random() * this.devEditors.length)];
  }

  generateEngagementMetrics() {
    const baseViews = Math.floor(Math.random() * 5000) + 100;
    return {
      views: baseViews,
      likes: Math.floor(baseViews * (Math.random() * 0.1 + 0.02)),
      shares: Math.floor(baseViews * (Math.random() * 0.05 + 0.01)),
      commentCount: Math.floor(baseViews * (Math.random() * 0.03 + 0.005))
    };
  }

  generatePublishingDate() {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getTime() - (6 * 30 * 24 * 60 * 60 * 1000));
    const randomTime = sixMonthsAgo.getTime() + Math.random() * (now.getTime() - sixMonthsAgo.getTime());
    return new Date(randomTime);
  }

  getRandomStatus() {
    const statuses = ['published', 'APPROVED', 'ENHANCED', 'SUBMITTED'];
    const weights = [60, 20, 10, 10];
    const random = Math.random() * 100;
    
    let cumulative = 0;
    for (let i = 0; i < statuses.length; i++) {
      cumulative += weights[i];
      if (random <= cumulative) {
        return statuses[i];
      }
    }
    return 'published';
  }

  getRandomAccessType() {
    return Math.random() < 0.7 ? 'free' : 'premium';
  }

  generateSpecialFlags() {
    return {
      featured: Math.random() < 0.15,
      trending: Math.random() < 0.20,
      breaking: Math.random() < 0.05
    };
  }

  async createNewsArticle(categoryName, template, index) {
    try {
      const category = this.devCategories.find(cat => cat.name === categoryName);
      if (!category) {
        throw new Error(`Category ${categoryName} not found`);
      }

      const location = this.getRandomLocation();
      const reporter = this.getRandomReporter();
      const editor = this.getRandomEditor();
      const engagement = this.generateEngagementMetrics();
      const publishingDate = this.generatePublishingDate();
      const status = this.getRandomStatus();
      const specialFlags = this.generateSpecialFlags();

      const newsData = {
        title: template.title,
        description: template.description,
        category: category._id,
        tags: template.tags,
        language: template.language,
        accessType: this.getRandomAccessType(),
        
        geotag: {
          district: location.district,
          city: location.city,
          state: location.state,
          coordinates: location.coordinates
        },
        
        submissionLocation: {
          ip: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
          country: 'India',
          region: location.state,
          city: location.city,
          coordinates: location.coordinates,
          timezone: 'Asia/Kolkata',
          isp: 'Sample ISP'
        },
        
        media: [CONFIG.TEST_IMAGE_PATH],
        
        reporter: reporter?._id,
        editor: status !== 'SUBMITTED' ? editor?._id : undefined,
        approvedBy: ['published', 'APPROVED'].includes(status) ? editor?._id : undefined,
        approvedAt: ['published', 'APPROVED'].includes(status) ? publishingDate : undefined,
        
        status: status,
        publishingDate: ['published', 'APPROVED'].includes(status) ? publishingDate : undefined,
        
        ...engagement,
        ...specialFlags,
        
        seo: {
          metaTitle: template.title.length > 70 ? template.title.substring(0, 67) + '...' : template.title,
          metaDescription: template.description.length > 160 ? template.description.substring(0, 157) + '...' : template.description,
          keywords: template.tags
        },
        
        priority: Math.random() < 0.1 ? 'high' : Math.random() < 0.2 ? 'urgent' : 'normal',
        isActive: true
      };

      const news = new this.devNews(newsData);
      await news.save();
      
      return news;
    } catch (error) {
      throw new Error(`Failed to create news article: ${error.message}`);
    }
  }

  async seedNews() {
    console.log('📰 Seeding news articles...');
    console.log(`🎯 Target: ${CONFIG.ARTICLES_PER_CATEGORY * Object.keys(NEWS_TEMPLATES).length} articles (${CONFIG.ARTICLES_PER_CATEGORY} per category)`);
    
    let totalSeeded = 0;
    const categoryNames = Object.keys(NEWS_TEMPLATES);
    
    for (const categoryName of categoryNames) {
      console.log(`\n📝 Seeding articles for category: ${categoryName}`);
      const templates = NEWS_TEMPLATES[categoryName];
      let categorySeeded = 0;
      
      for (let i = 0; i < CONFIG.ARTICLES_PER_CATEGORY; i++) {
        const template = templates[i % templates.length];
        
        try {
          await this.createNewsArticle(categoryName, template, i);
          categorySeeded++;
          totalSeeded++;
          
          if (totalSeeded % 10 === 0) {
            console.log(`   ✅ Created ${totalSeeded} articles so far...`);
          }
        } catch (error) {
          console.error(`   ❌ Failed to create article ${i + 1} for ${categoryName}: ${error.message}`);
          this.seedStats.errors.push(`${categoryName}-${i + 1}: ${error.message}`);
        }
      }
      
      console.log(`   ✅ Completed ${categoryName}: ${categorySeeded} articles`);
    }
    
    this.seedStats.newsSeeded = totalSeeded;
    console.log(`\n✅ Total news articles seeded: ${totalSeeded}`);
  }

  async validateSeedData() {
    console.log('🔍 Validating seeded data...');
    
    const stats = {
      users: await this.devUser.countDocuments(),
      categories: await this.devCategory.countDocuments(),
      news: await this.devNews.countDocuments(),
      publishedNews: await this.devNews.countDocuments({ status: 'published' }),
      premiumNews: await this.devNews.countDocuments({ accessType: 'premium' })
    };
    
    console.log('\n📊 Validation Results:');
    console.log(`   Users: ${stats.users}`);
    console.log(`   Categories: ${stats.categories}`);
    console.log(`   Total News: ${stats.news}`);
    console.log(`   Published News: ${stats.publishedNews}`);
    console.log(`   Premium News: ${stats.premiumNews}`);
    
    return stats;
  }

  async generateReport() {
    console.log('\n📋 SEEDING REPORT');
    console.log('=' * 50);
    console.log(`✅ Users seeded: ${this.seedStats.usersSeeded}`);
    console.log(`✅ Categories seeded: ${this.seedStats.categoriesSeeded}`);
    console.log(`✅ News articles seeded: ${this.seedStats.newsSeeded}`);
    
    if (this.seedStats.errors.length > 0) {
      console.log(`\n❌ Errors encountered: ${this.seedStats.errors.length}`);
      this.seedStats.errors.forEach((error, index) => {
        console.log(`   ${index + 1}. ${error}`);
      });
    } else {
      console.log('\n🎉 No errors encountered!');
    }
    
    console.log('\n🔗 Database: newsportalDevelopment');
    console.log('✨ Development database is ready for testing!');
  }

  async closeConnections() {
    if (this.prodConnection) {
      await this.prodConnection.close();
      console.log('Closed production database connection');
    }
    
    if (this.devConnection) {
      await this.devConnection.close();
      console.log('Closed development database connection');
    }
  }

  async run() {
    const startTime = Date.now();
    
    try {
      console.log('🌱 Fixed Development Database Seeding...\n');
      
      await this.initializeConnections();
      await this.fetchProductionData();
      await this.clearDevelopmentData();
      await this.seedUsers();
      await this.seedCategories();
      await this.seedNews();
      await this.validateSeedData();
      await this.generateReport();
      
      const duration = Math.round((Date.now() - startTime) / 1000);
      console.log(`\n⏱️  Total time: ${duration} seconds`);
      
    } catch (error) {
      console.error('\n❌ SEEDING FAILED:', error.message);
      throw error;
    } finally {
      await this.closeConnections();
    }
  }
}

if (require.main === module) {
  const seeder = new FixedDevelopmentDataSeeder();
  
  seeder.run()
    .then(() => {
      console.log('\n🎉 Seeding completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Seeding failed:', error.message);
      process.exit(1);
    });
}

module.exports = FixedDevelopmentDataSeeder;