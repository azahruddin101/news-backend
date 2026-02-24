require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');

// Import models
const User = require('../models/User');
const Category = require('../models/Category');
const News = require('../models/News');

// Database URI
const DEVELOPMENT_DB = process.env.MONGODB_URI_DEVELOPMENT || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportalDevelopment';

// Indian cities with their state and district information (same as main script)
const INDIAN_LOCATIONS = [
  // North India
  { city: 'New Delhi', district: 'New Delhi', state: 'Delhi', coordinates: { latitude: 28.6139, longitude: 77.2090 } },
  { city: 'Jaipur', district: 'Jaipur', state: 'Rajasthan', coordinates: { latitude: 26.9124, longitude: 75.7873 } },
  { city: 'Lucknow', district: 'Lucknow', state: 'Uttar Pradesh', coordinates: { latitude: 26.8467, longitude: 80.9462 } },
  { city: 'Chandigarh', district: 'Chandigarh', state: 'Punjab', coordinates: { latitude: 30.7333, longitude: 76.7794 } },
  { city: 'Dehradun', district: 'Dehradun', state: 'Uttarakhand', coordinates: { latitude: 30.3165, longitude: 78.0322 } },
  
  // West India
  { city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', coordinates: { latitude: 19.0760, longitude: 72.8777 } },
  { city: 'Pune', district: 'Pune', state: 'Maharashtra', coordinates: { latitude: 18.5204, longitude: 73.8567 } },
  { city: 'Ahmedabad', district: 'Ahmedabad', state: 'Gujarat', coordinates: { latitude: 23.0225, longitude: 72.5714 } },
  { city: 'Surat', district: 'Surat', state: 'Gujarat', coordinates: { latitude: 21.1702, longitude: 72.8311 } },
  { city: 'Nashik', district: 'Nashik', state: 'Maharashtra', coordinates: { latitude: 19.9975, longitude: 73.7898 } },
  
  // South India
  { city: 'Bangalore', district: 'Bangalore Urban', state: 'Karnataka', coordinates: { latitude: 12.9716, longitude: 77.5946 } },
  { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', coordinates: { latitude: 13.0827, longitude: 80.2707 } },
  { city: 'Hyderabad', district: 'Hyderabad', state: 'Telangana', coordinates: { latitude: 17.3850, longitude: 78.4867 } },
  { city: 'Kochi', district: 'Ernakulam', state: 'Kerala', coordinates: { latitude: 9.9312, longitude: 76.2673 } },
  { city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', coordinates: { latitude: 11.0168, longitude: 76.9558 } },
  
  // East India
  { city: 'Kolkata', district: 'Kolkata', state: 'West Bengal', coordinates: { latitude: 22.5726, longitude: 88.3639 } },
  { city: 'Bhubaneswar', district: 'Khordha', state: 'Odisha', coordinates: { latitude: 20.2961, longitude: 85.8245 } },
  { city: 'Guwahati', district: 'Kamrup Metropolitan', state: 'Assam', coordinates: { latitude: 26.1445, longitude: 91.7362 } },
  { city: 'Ranchi', district: 'Ranchi', state: 'Jharkhand', coordinates: { latitude: 23.3441, longitude: 85.3096 } },
  { city: 'Siliguri', district: 'Darjeeling', state: 'West Bengal', coordinates: { latitude: 26.7271, longitude: 88.3953 } },
  
  // Central India
  { city: 'Bhopal', district: 'Bhopal', state: 'Madhya Pradesh', coordinates: { latitude: 23.2599, longitude: 77.4126 } },
  { city: 'Indore', district: 'Indore', state: 'Madhya Pradesh', coordinates: { latitude: 22.7196, longitude: 75.8577 } },
  { city: 'Nagpur', district: 'Nagpur', state: 'Maharashtra', coordinates: { latitude: 21.1458, longitude: 79.0882 } },
  { city: 'Raipur', district: 'Raipur', state: 'Chhattisgarh', coordinates: { latitude: 21.2514, longitude: 81.6296 } },
  { city: 'Jabalpur', district: 'Jabalpur', state: 'Madhya Pradesh', coordinates: { latitude: 23.1815, longitude: 79.9864 } }
];

// Extended news content templates for variety
const NEWS_TEMPLATES = {
  'Politics': [
    {
      title: 'नई शिक्षा नीति पर राज्य सरकार का निर्णय',
      description: 'राज्य सरकार ने नई शिक्षा नीति के कार्यान्वयन के लिए व्यापक योजना तैयार की है। इस योजना के तहत स्कूलों में नई तकनीक का उपयोग किया जाएगा और शिक्षकों के लिए विशेष प्रशिक्षण कार्यक्रम आयोजित किए जाएंगे।',
      tags: ['राजनीति', 'शिक्षा', 'सरकार', 'नीति'],
      language: 'Hindi'
    },
    {
      title: 'Local Municipal Election Results Announced',
      description: 'The municipal election results have been declared with the ruling party securing majority in key urban areas. Voter turnout was recorded at 68%, showing strong democratic participation. The newly elected representatives will take charge next month.',
      tags: ['politics', 'election', 'municipal', 'democracy'],
      language: 'English'
    },
    {
      title: 'ਨਵੀਂ ਫਸਲ ਬੀਮਾ ਸਕੀਮ ਦਾ ਐਲਾਨ',
      description: 'ਸਰਕਾਰ ਨੇ ਕਿਸਾਨਾਂ ਲਈ ਨਵੀਂ ਫਸਲ ਬੀਮਾ ਸਕੀਮ ਦਾ ਐਲਾਨ ਕੀਤਾ ਹੈ। ਇਸ ਸਕੀਮ ਦੇ ਤਹਿਤ ਕਿਸਾਨਾਂ ਨੂੰ ਕੁਦਰਤੀ ਆਫਤਾਂ ਸਮੇਂ ਵਧੀਆ ਮੁਆਵਜ਼ਾ ਮਿਲੇਗਾ।',
      tags: ['ਰਾਜਨੀਤੀ', 'ਕਿਸਾਨ', 'ਬੀਮਾ', 'ਸਰਕਾਰ'],
      language: 'Punjabi'
    },
    {
      title: 'Budget Allocation for Rural Development Increased',
      description: 'The government has announced a 25% increase in budget allocation for rural development programs. This includes infrastructure development, healthcare facilities, and educational institutions in remote areas. The initiative aims to bridge the urban-rural gap.',
      tags: ['budget', 'rural development', 'infrastructure', 'government'],
      language: 'English'
    },
    {
      title: 'स्थानीय विकास कार्यों में तेजी',
      description: 'जिला प्रशासन ने स्थानीय विकास कार्यों को तेज गति देने के लिए नई योजना बनाई है। सड़क निर्माण, जल आपूर्ति और बिजली कनेक्शन के कार्य प्राथमिकता के आधार पर किए जाएंगे।',
      tags: ['विकास', 'सरकार', 'योजना', 'प्रशासन'],
      language: 'Hindi'
    }
  ],
  'Sports': [
    {
      title: 'District Cricket Tournament Finals Today',
      description: 'The district-level cricket tournament finals will be held today at the municipal stadium. Two strong teams will compete for the championship trophy. The match is expected to draw large crowds with exciting gameplay anticipated.',
      tags: ['cricket', 'tournament', 'finals', 'sports'],
      language: 'English'
    },
    {
      title: 'स्थानीय फुटबॉल क्लब का शानदार प्रदर्शन',
      description: 'जिला स्तरीय फुटबॉल प्रतियोगिता में स्थानीय क्लब ने शानदार प्रदर्शन किया है। टीम ने लगातार चार मैच जीतकर सेमीफाइनल में प्रवेश किया है। खिलाड़ियों की कड़ी मेहनत और कोच की रणनीति सफल साबित हो रही है।',
      tags: ['फुटबॉल', 'खेल', 'प्रतियोगिता', 'टीम'],
      language: 'Hindi'
    },
    {
      title: 'Young Badminton Player Wins State Championship',
      description: 'A 16-year-old local badminton player has won the state-level championship in the junior category. This victory qualifies her for the national tournament next month. The player has been training at the district sports academy.',
      tags: ['badminton', 'championship', 'youth', 'achievement'],
      language: 'English'
    },
    {
      title: 'Olympic Preparation Camp Begins',
      description: 'A specialized training camp for aspiring Olympic athletes has commenced in the city. The month-long camp will focus on enhancing physical fitness, technical skills, and mental preparation. Experienced coaches from national teams are conducting the sessions.',
      tags: ['olympics', 'training', 'athletes', 'preparation'],
      language: 'English'
    },
    {
      title: 'राज्य स्तरीय कबड्डी प्रतियोगिता',
      description: 'राज्य स्तरीय कबड्डी प्रतियोगिता का आयोजन इस महीने किया जाएगा। प्रतियोगिता में 32 टीमें भाग लेंगी। विजेता टीम को राष्ट्रीय प्रतियोगिता में भाग लेने का मौका मिलेगा।',
      tags: ['कबड्डी', 'प्रतियोगिता', 'राज्य', 'खेल'],
      language: 'Hindi'
    }
  ],
  'Technology': [
    {
      title: 'Digital Literacy Program Launched for Students',
      description: 'A comprehensive digital literacy program has been launched for school students. The program covers computer basics, internet safety, and coding fundamentals. Over 500 students from 20 schools will benefit from this initiative.',
      tags: ['digital', 'education', 'technology', 'students'],
      language: 'English'
    },
    {
      title: 'स्मार्ट सिटी प्रोजेक्ट में नई तकनीक',
      description: 'स्मार्ट सिटी परियोजना के तहत शहर में आधुनिक तकनीक का उपयोग शुरू हुआ है। ट्रैफिक मैनेजमेंट, स्ट्रीट लाइटिंग और वेस्ट मैनेजमेंट में AI का प्रयोग किया जा रहा है। इससे नागरिकों को बेहतर सेवाएं मिलेंगी।',
      tags: ['स्मार्ट सिटी', 'तकनीक', 'AI', 'सेवाएं'],
      language: 'Hindi'
    },
    {
      title: 'Local Startup Develops Healthcare App',
      description: 'A local tech startup has developed an innovative healthcare app that connects patients with doctors. The app provides telemedicine services and health monitoring features. It has already gained 10,000 users in the region.',
      tags: ['startup', 'healthcare', 'app', 'innovation'],
      language: 'English'
    },
    {
      title: 'AI-Powered Traffic Management System',
      description: 'The city has implemented an AI-powered traffic management system to reduce congestion and improve road safety. Smart traffic lights automatically adjust timing based on real-time traffic flow. Early results show a 30% reduction in traffic delays.',
      tags: ['AI', 'traffic', 'management', 'smart city'],
      language: 'English'
    },
    {
      title: 'साइबर सुरक्षा जागरूकता कार्यक्रम',
      description: 'साइबर सुरक्षा को लेकर जागरूकता बढ़ाने के लिए विशेष कार्यक्रम आयोजित किया गया। इंटरनेट की सुरक्षा, डेटा प्रोटेक्शन और ऑनलाइन धोखाधड़ी से बचने के तरीकों पर जानकारी दी गई।',
      tags: ['साइबर सुरक्षा', 'जागरूकता', 'इंटरनेट', 'सुरक्षा'],
      language: 'Hindi'
    }
  ]
  // Note: Other categories would follow the same expanded pattern
};

// Configuration for append mode
const CONFIG = {
  ARTICLES_TO_ADD: parseInt(process.env.ARTICLES_TO_ADD) || 50,
  BATCH_SIZE: parseInt(process.env.BATCH_SIZE) || 25,
  BULK_INSERT_SIZE: parseInt(process.env.BULK_INSERT_SIZE) || 10,
  SHOW_PROGRESS: process.env.SHOW_PROGRESS !== 'false',
  PROGRESS_INTERVAL: 10,
  TEST_IMAGE_PATH: '/uploads/news/images/test_seed_image.jpeg'
};

class DevelopmentDataAppender {
  constructor() {
    this.connection = null;
    this.categories = [];
    this.users = [];
    this.reporters = [];
    this.editors = [];
    this.appendStats = {
      articlesAdded: 0,
      errors: []
    };
  }

  async connectToDatabase() {
    try {
      this.connection = await mongoose.connect(DEVELOPMENT_DB, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      });
      
      console.log(`✅ Connected to Development Database: ${this.connection.connection.host}`);
    } catch (error) {
      throw new Error(`Failed to connect to database: ${error.message}`);
    }
  }

  async fetchExistingData() {
    console.log('📊 Fetching existing data from development database...');
    
    try {
      // Fetch existing categories
      this.categories = await Category.find({ isActive: true }).sort({ displayOrder: 1 });
      console.log(`Found ${this.categories.length} categories`);
      
      // Fetch existing users
      this.users = await User.find({});
      console.log(`Found ${this.users.length} users`);
      
      // Separate reporters and editors
      this.reporters = this.users.filter(user => user.role === 'REPORTER');
      this.editors = this.users.filter(user => user.role === 'EDITOR');
      
      console.log(`Reporters: ${this.reporters.length}, Editors: ${this.editors.length}`);
      
      // Check current news count
      const currentNewsCount = await News.countDocuments();
      console.log(`Current news articles: ${currentNewsCount}`);
      
    } catch (error) {
      throw new Error(`Failed to fetch existing data: ${error.message}`);
    }
  }

  generateTestImageMedia() {
    return [CONFIG.TEST_IMAGE_PATH];
  }

  getRandomLocation() {
    return INDIAN_LOCATIONS[Math.floor(Math.random() * INDIAN_LOCATIONS.length)];
  }

  getRandomReporter() {
    if (this.reporters.length === 0) return null;
    return this.reporters[Math.floor(Math.random() * this.reporters.length)];
  }

  getRandomEditor() {
    if (this.editors.length === 0) return null;
    return this.editors[Math.floor(Math.random() * this.editors.length)];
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

  async generateNewsArticles() {
    console.log('📰 Generating additional news articles...');
    console.log(`🎯 Target: ${CONFIG.ARTICLES_TO_ADD} new articles`);
    
    const articles = [];
    const categoryNames = Object.keys(NEWS_TEMPLATES);
    const articlesPerCategory = Math.ceil(CONFIG.ARTICLES_TO_ADD / categoryNames.length);
    
    let totalGenerated = 0;
    const startTime = Date.now();
    
    for (const categoryName of categoryNames) {
      const category = this.categories.find(cat => cat.name === categoryName);
      if (!category) {
        console.warn(`⚠️  Category ${categoryName} not found, skipping...`);
        continue;
      }
      
      const templates = NEWS_TEMPLATES[categoryName];
      let articlesForThisCategory = 0;
      
      // Generate articles for this category
      for (let i = 0; i < articlesPerCategory && totalGenerated < CONFIG.ARTICLES_TO_ADD; i++) {
        const template = templates[i % templates.length];
        
        try {
          const articleData = await this.prepareNewsArticleData(categoryName, template, category);
          articles.push(articleData);
          articlesForThisCategory++;
          totalGenerated++;
          
          // Progress tracking
          if (CONFIG.SHOW_PROGRESS && totalGenerated % CONFIG.PROGRESS_INTERVAL === 0) {
            const progress = Math.round((totalGenerated / CONFIG.ARTICLES_TO_ADD) * 100);
            console.log(`   📊 Progress: ${totalGenerated}/${CONFIG.ARTICLES_TO_ADD} (${progress}%)`);
          }
        } catch (error) {
          console.error(`   ❌ Failed to prepare article for ${categoryName}: ${error.message}`);
          this.appendStats.errors.push(`${categoryName}-${i + 1}: ${error.message}`);
        }
      }
      
      if (CONFIG.SHOW_PROGRESS) {
        console.log(`   ✅ Prepared ${articlesForThisCategory} articles for ${categoryName}`);
      }
    }
    
    const duration = Math.round((Date.now() - startTime) / 1000);
    console.log(`\n✅ Generated ${articles.length} articles in ${duration} seconds`);
    
    return articles;
  }

  async prepareNewsArticleData(categoryName, template, category) {
    const location = this.getRandomLocation();
    const reporter = this.getRandomReporter();
    const editor = this.getRandomEditor();
    const engagement = this.generateEngagementMetrics();
    const publishingDate = this.generatePublishingDate();
    const status = this.getRandomStatus();
    const specialFlags = this.generateSpecialFlags();

    // Add some uniqueness to titles to avoid exact duplicates
    const uniqueId = Math.random().toString(36).substring(7);
    const modifiedTitle = template.title + ` - ${uniqueId}`;

    return {
      title: modifiedTitle,
      description: template.description,
      category: category._id,
      tags: template.tags,
      language: template.language,
      accessType: this.getRandomAccessType(),
      
      // Geographic data
      geotag: {
        district: location.district,
        city: location.city,
        state: location.state,
        coordinates: location.coordinates
      },
      
      // Submission location (simulated)
      submissionLocation: {
        ip: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        country: 'India',
        region: location.state,
        city: location.city,
        coordinates: location.coordinates,
        timezone: 'Asia/Kolkata',
        isp: 'Sample ISP'
      },
      
      // Media
      media: this.generateTestImageMedia(),
      
      // User assignments
      reporter: reporter?._id,
      editor: status !== 'SUBMITTED' ? editor?._id : undefined,
      approvedBy: ['published', 'APPROVED'].includes(status) ? editor?._id : undefined,
      approvedAt: ['published', 'APPROVED'].includes(status) ? publishingDate : undefined,
      
      // Status and timing
      status: status,
      publishingDate: ['published', 'APPROVED'].includes(status) ? publishingDate : undefined,
      
      // Engagement metrics
      ...engagement,
      
      // Special flags
      ...specialFlags,
      
      // SEO
      seo: {
        metaTitle: modifiedTitle.length > 70 ? modifiedTitle.substring(0, 67) + '...' : modifiedTitle,
        metaDescription: template.description.length > 160 ? template.description.substring(0, 157) + '...' : template.description,
        keywords: template.tags
      },
      
      // Other fields
      priority: Math.random() < 0.1 ? 'high' : Math.random() < 0.2 ? 'urgent' : 'normal',
      isActive: true
    };
  }

  async bulkInsertNews(articlesData) {
    console.log('💾 Inserting articles into database...');
    
    try {
      const chunkSize = CONFIG.BULK_INSERT_SIZE;
      let insertedCount = 0;
      
      for (let i = 0; i < articlesData.length; i += chunkSize) {
        const chunk = articlesData.slice(i, i + chunkSize);
        
        try {
          await News.insertMany(chunk, { 
            ordered: false,
            lean: true
          });
          
          insertedCount += chunk.length;
          
          if (CONFIG.SHOW_PROGRESS) {
            console.log(`   ✅ Inserted batch: ${insertedCount}/${articlesData.length} articles`);
          }
        } catch (error) {
          // Handle partial failures gracefully
          if (error.code === 11000) {
            console.warn(`   ⚠️  Some duplicate entries skipped in batch ${Math.floor(i / chunkSize) + 1}`);
            // Count successful inserts even with some duplicates
            insertedCount += chunk.length - (error.writeErrors?.length || 0);
          } else {
            throw error;
          }
        }
      }
      
      this.appendStats.articlesAdded = insertedCount;
      console.log(`✅ Successfully inserted ${insertedCount} articles`);
      
    } catch (error) {
      throw new Error(`Failed to bulk insert articles: ${error.message}`);
    }
  }

  async validateAppendedData() {
    console.log('🔍 Validating appended data...');
    
    try {
      const totalNews = await News.countDocuments();
      const recentNews = await News.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 60000) } // Last minute
      });
      
      console.log(`📊 Validation Results:`);
      console.log(`   Total News: ${totalNews}`);
      console.log(`   Recently Added: ${recentNews}`);
      
      return { totalNews, recentNews };
    } catch (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
  }

  async generateReport() {
    console.log('\n📋 APPEND OPERATION REPORT');
    console.log('=' * 50);
    console.log(`✅ Articles added: ${this.appendStats.articlesAdded}`);
    
    if (this.appendStats.errors.length > 0) {
      console.log(`\n❌ Errors encountered: ${this.appendStats.errors.length}`);
      this.appendStats.errors.slice(0, 10).forEach((error, index) => {
        console.log(`   ${index + 1}. ${error}`);
      });
      
      if (this.appendStats.errors.length > 10) {
        console.log(`   ... and ${this.appendStats.errors.length - 10} more errors`);
      }
    } else {
      console.log('\n🎉 No errors encountered!');
    }
    
    console.log('\n🔗 Database: newsportalDevelopment');
    console.log('📈 Data successfully appended to existing dataset');
    console.log('\n✨ Development database updated with additional test data!');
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
      console.log('➕ Development Database Data Appender\n');
      
      await this.connectToDatabase();
      await this.fetchExistingData();
      const articles = await this.generateNewsArticles();
      await this.bulkInsertNews(articles);
      await this.validateAppendedData();
      await this.generateReport();
      
      const duration = Math.round((Date.now() - startTime) / 1000);
      console.log(`\n⏱️  Total time: ${duration} seconds`);
      
    } catch (error) {
      console.error('\n❌ APPEND OPERATION FAILED:', error.message);
      throw error;
    } finally {
      await this.closeConnection();
    }
  }
}

// Script execution
if (require.main === module) {
  const appender = new DevelopmentDataAppender();
  
  // Parse command line arguments
  const args = process.argv.slice(2);
  if (args.length > 0) {
    const articlesToAdd = parseInt(args[0]);
    if (!isNaN(articlesToAdd) && articlesToAdd > 0) {
      CONFIG.ARTICLES_TO_ADD = articlesToAdd;
      console.log(`📝 Setting articles to add: ${articlesToAdd}`);
    }
  }
  
  appender.run()
    .then(() => {
      console.log('\n🎉 Append operation completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Append operation failed:', error.message);
      process.exit(1);
    });
}

module.exports = DevelopmentDataAppender;