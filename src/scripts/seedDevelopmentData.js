require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Import models
const User = require('../models/User');
const Category = require('../models/Category');
const News = require('../models/News');

// Database URIs
const PRODUCTION_DB = process.env.MONGODB_URI_PRODUCTION || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportal';
const DEVELOPMENT_DB = process.env.MONGODB_URI_DEVELOPMENT || 'mongodb+srv://manasgupta2014:k2EapQaARMN5K5Ty@cluster0.a2tpv.mongodb.net/newsportalDevelopment';

// Indian cities with their state and district information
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

// News content templates organized by category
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
    }
  ],
  'Local News': [
    {
      title: 'स्थानीय बाजार में नई दुकानों का उद्घाटन',
      description: 'मुख्य बाजार में दस नई दुकानों का उद्घाटन हुआ है। इससे स्थानीय व्यापार को बढ़ावा मिलेगा और रोजगार के नए अवसर सृजित होंगे। नगर निगम ने व्यापारियों को सभी सुविधाएं उपलब्ध कराने का आश्वासन दिया है।',
      tags: ['स्थानीय', 'व्यापार', 'रोजगार', 'विकास'],
      language: 'Hindi'
    },
    {
      title: 'Community Health Center Gets New Equipment',
      description: 'The local community health center has received advanced medical equipment worth ₹25 lakhs. This includes new X-ray machines, ECG equipment, and pathology lab instruments. The facility will now serve patients more efficiently.',
      tags: ['health', 'community', 'medical', 'equipment'],
      language: 'English'
    },
    {
      title: 'नया पार्क बच्चों के लिए खोला गया',
      description: 'शहर के मध्य में एक नया बच्चों का पार्क खोला गया है। इस पार्क में आधुनिक खेल के उपकरण, जॉगिंग ट्रैक और हरियाली का सुंदर वातावरण है। पार्क सुबह 5 बजे से रात 10 बजे तक खुला रहेगा।',
      tags: ['पार्क', 'बच्चे', 'मनोरंजन', 'सुविधा'],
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
    }
  ],
  'Entertainment': [
    {
      title: 'बॉलीवुड फिल्म की शूटिंग शहर में',
      description: 'एक प्रसिद्ध बॉलीवुड फिल्म की शूटिंग शहर के ऐतिहासिक स्थलों पर हो रही है। फिल्म में जाने-माने कलाकार काम कर रहे हैं। शूटिंग के दौरान स्थानीय कलाकारों को भी अवसर मिला है।',
      tags: ['बॉलीवुड', 'फिल्म', 'शूटिंग', 'मनोरंजन'],
      language: 'Hindi'
    },
    {
      title: 'Cultural Festival Showcases Local Talent',
      description: 'The annual cultural festival concluded with spectacular performances by local artists. Traditional dance, music, and theater performances captivated the audience over three days. The event promoted regional art forms.',
      tags: ['culture', 'festival', 'arts', 'performance'],
      language: 'English'
    },
    {
      title: 'संगीत समारोह में शास्त्रीय प्रस्तुति',
      description: 'वार्षिक संगीत समारोह में शास्त्रीय संगीत की मनमोहक प्रस्तुति हुई। प्रसिद्ध कलाकारों ने राग-रागिनी के माध्यम से दर्शकों को मंत्रमुग्ध किया। समारोह में सांस्कृतिक धरोहर को बढ़ावा देने पर जोर दिया गया।',
      tags: ['संगीत', 'शास्त्रीय', 'समारोह', 'कला'],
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
    }
  ],
  'Health': [
    {
      title: 'Free Health Checkup Camp Organized',
      description: 'A free health checkup camp was organized in the community center. Over 300 people benefited from free medical examinations, blood tests, and health consultations. Doctors provided valuable health advice and medications.',
      tags: ['health', 'checkup', 'medical', 'community'],
      language: 'English'
    },
    {
      title: 'टीकाकरण अभियान में बेहतर परिणाम',
      description: 'जिले में चलाए गए टीकाकरण अभियान में उत्कृष्ट परिणाम देखने को मिले हैं। 95% लक्ष्य की प्राप्ति हुई है। स्वास्थ्य विभाग ने ग्रामीण क्षेत्रों में विशेष प्राथमिकता दी। सभी आयु वर्ग के लोगों ने सक्रिय भागीदारी दिखाई।',
      tags: ['टीकाकरण', 'स्वास्थ्य', 'अभियान', 'सफलता'],
      language: 'Hindi'
    },
    {
      title: 'Mental Health Awareness Workshop Conducted',
      description: 'A mental health awareness workshop was conducted for teachers and parents. The session covered stress management, identifying mental health issues in children, and available support resources. Expert psychologists led the discussions.',
      tags: ['mental health', 'awareness', 'workshop', 'education'],
      language: 'English'
    }
  ],
  'Education': [
    {
      title: 'School Merit Awards Distribution Ceremony',
      description: 'The annual merit awards distribution ceremony was held to honor outstanding students. Awards were given in academics, sports, and cultural activities. The event celebrated excellence and motivated students to achieve their goals.',
      tags: ['education', 'awards', 'students', 'excellence'],
      language: 'English'
    },
    {
      title: 'नई पुस्तकालय सुविधा का उद्घाटन',
      description: 'शहर में एक आधुनिक पुस्तकालय का उद्घाटन हुआ है। पुस्तकालय में डिजिटल संसाधन, अध्ययन कक्ष और बच्चों के लिए विशेष सेक्शन है। यह सुविधा शिक्षा के क्षेत्र में महत्वपूर्ण योगदान देगी।',
      tags: ['पुस्तकालय', 'शिक्षा', 'डिजिटल', 'संसाधन'],
      language: 'Hindi'
    },
    {
      title: 'Teacher Training Program on Modern Pedagogy',
      description: 'A comprehensive teacher training program on modern teaching methods was conducted. The program focused on interactive learning, use of technology in classrooms, and student-centered approaches. 150 teachers participated enthusiastically.',
      tags: ['teacher training', 'pedagogy', 'education', 'technology'],
      language: 'English'
    }
  ],
  'Business': [
    {
      title: 'Local Industries Report Growth in Production',
      description: 'Local manufacturing industries have reported a 15% increase in production this quarter. The growth is attributed to improved demand and better supply chain management. This positive trend is expected to boost employment opportunities.',
      tags: ['industry', 'growth', 'production', 'economy'],
      language: 'English'
    },
    {
      title: 'नया व्यापारिक केंद्र खुलने से रोजगार के अवसर',
      description: 'शहर में नए व्यापारिक केंद्र के खुलने से सैकड़ों रोजगार के अवसर सृजित हुए हैं। विभिन्न ब्रांड की दुकानें और रेस्टोरेंट खुले हैं। यह केंद्र स्थानीय अर्थव्यवस्था को मजबूती प्रदान करेगा।',
      tags: ['व्यापार', 'रोजगार', 'अर्थव्यवस्था', 'विकास'],
      language: 'Hindi'
    },
    {
      title: 'Export Business Shows Promising Trends',
      description: 'Local export businesses have shown remarkable growth with a 22% increase in overseas orders. Textile and agricultural products are leading the export surge. Government support schemes have played a crucial role in this success.',
      tags: ['export', 'business', 'growth', 'economy'],
      language: 'English'
    }
  ],
  'Crime': [
    {
      title: 'Police Crack Down on Illegal Activities',
      description: 'Local police have successfully conducted operations against illegal activities in the district. Several arrests were made and contraband items seized. The operation was carried out based on intelligence inputs from citizens.',
      tags: ['police', 'crime', 'arrest', 'law enforcement'],
      language: 'English'
    },
    {
      title: 'साइबर क्राइम के खिलाफ जागरूकता अभियान',
      description: 'पुलिस विभाग द्वारा साइबर क्राइम के खिलाफ जागरूकता अभियान चलाया जा रहा है। लोगों को ऑनलाइन धोखाधड़ी से बचने के तरीके बताए जा रहे हैं। विशेष हेल्पलाइन भी शुरू की गई है।',
      tags: ['साइबर क्राइम', 'जागरूकता', 'पुलिस', 'सुरक्षा'],
      language: 'Hindi'
    },
    {
      title: 'Community Safety Initiative Launched',
      description: 'A community safety initiative has been launched involving local residents and police. Neighborhood watch groups have been formed to ensure better security. The program aims to reduce petty crimes and improve overall safety.',
      tags: ['safety', 'community', 'security', 'initiative'],
      language: 'English'
    }
  ],
  'Weather': [
    {
      title: 'Monsoon Arrives Early This Year',
      description: 'The monsoon has arrived two weeks earlier than expected, bringing relief from the scorching heat. Meteorological department predicts good rainfall this season. Farmers are optimistic about crop yields.',
      tags: ['monsoon', 'rainfall', 'weather', 'agriculture'],
      language: 'English'
    },
    {
      title: 'गर्मी से राहत, तापमान में गिरावट',
      description: 'अचानक मौसम में बदलाव से तापमान में 5 डिग्री की गिरावट दर्ज की गई है। हल्की बारिश से गर्मी से राहत मिली है। मौसम विभाग ने आने वाले दिनों में और बारिश की संभावना जताई है।',
      tags: ['मौसम', 'तापमान', 'बारिश', 'राहत'],
      language: 'Hindi'
    },
    {
      title: 'Weather Warning for Heavy Rainfall',
      description: 'The meteorological department has issued a weather warning for heavy rainfall in the next 48 hours. Citizens are advised to take necessary precautions. Emergency services are on standby to handle any situations.',
      tags: ['weather', 'warning', 'rainfall', 'precaution'],
      language: 'English'
    }
  ],
  'Other': [
    {
      title: 'Community Service Award Distribution',
      description: 'Annual community service awards were distributed to recognize outstanding contributions by volunteers. The ceremony honored individuals who have made significant impacts in social work, education, and environmental conservation.',
      tags: ['community', 'service', 'awards', 'volunteers'],
      language: 'English'
    },
    {
      title: 'पर्यावरण संरक्षण में नागरिकों की भागीदारी',
      description: 'पर्यावरण संरक्षण के लिए शुरू किए गए अभियान में नागरिकों ने बढ़-चढ़कर हिस्सा लिया है। वृक्षारोपण, स्वच्छता और प्लास्टिक मुक्त अभियान में हजारों लोगों ने योगदान दिया। यह सामुदायिक सहयोग की मिसाल है।',
      tags: ['पर्यावरण', 'संरक्षण', 'नागरिक', 'सहयोग'],
      language: 'Hindi'
    },
    {
      title: 'Heritage Walk Program Attracts Tourists',
      description: 'The newly launched heritage walk program has attracted tourists and history enthusiasts. The guided tours cover historical monuments, traditional architecture, and cultural sites. The program promotes local tourism and cultural awareness.',
      tags: ['heritage', 'tourism', 'culture', 'history'],
      language: 'English'
    },
    {
      title: 'Social Media Awareness Campaign',
      description: 'A social media awareness campaign has been launched to educate citizens about responsible internet usage. The campaign focuses on digital etiquette, privacy protection, and combating misinformation. Community leaders are actively participating in spreading awareness.',
      tags: ['social media', 'awareness', 'digital literacy', 'community'],
      language: 'English'
    },
    {
      title: 'वरिष्ठ नागरिकों के लिए विशेष योजना',
      description: 'वरिष्ठ नागरिकों के कल्याण के लिए नई योजना शुरू की गई है। इसमें मुफ्त स्वास्थ्य जांच, पेंशन की सुविधा और मनोरंजन कार्यक्रम शामिल हैं। यह योजना बुजुर्गों के जीवन स्तर में सुधार लाएगी।',
      tags: ['वरिष्ठ नागरिक', 'कल्याण', 'योजना', 'सेवा'],
      language: 'Hindi'
    },
    {
      title: 'Volunteer Recognition Ceremony',
      description: 'A special ceremony was organized to recognize the contributions of community volunteers during the recent crisis. Awards were presented to individuals who went above and beyond to help their neighbors. The event highlighted the importance of community service.',
      tags: ['volunteers', 'recognition', 'community service', 'awards'],
      language: 'English'
    }
  ]
};

// Configuration - Easily modify these values to control dataset size
const CONFIG = {
  // Set this to control total articles: 10 = 110 articles, 50 = 550 articles, 60 = 660 articles
  ARTICLES_PER_CATEGORY: parseInt(process.env.ARTICLES_PER_CATEGORY) || 5,
  
  // Performance settings
  BATCH_SIZE: parseInt(process.env.BATCH_SIZE) || 25, // Process articles in batches
  BULK_INSERT_SIZE: parseInt(process.env.BULK_INSERT_SIZE) || 10, // Insert multiple articles at once
  
  // Progress tracking
  SHOW_PROGRESS: process.env.SHOW_PROGRESS !== 'false',
  PROGRESS_INTERVAL: 10, // Show progress every N articles
  
  // Media settings
  TEST_IMAGE_PATH: '/uploads/news/images/test_seed_image.jpeg',
  
  // Memory management
  ENABLE_GARBAGE_COLLECTION: process.env.NODE_ENV === 'production',
  
  // Calculated values
  get TOTAL_ARTICLES() {
    return this.ARTICLES_PER_CATEGORY * Object.keys(NEWS_TEMPLATES).length;
  }
};

class DevelopmentDataSeeder {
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
      const connection = await mongoose.createConnection(uri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      });
      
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
    
    // Bind models to connections
    this.prodUser = this.prodConnection.model('User', User.schema);
    this.prodCategory = this.prodConnection.model('Category', Category.schema);
    this.prodNews = this.prodConnection.model('News', News.schema);
    
    this.devUser = this.devConnection.model('User', User.schema);
    this.devCategory = this.devConnection.model('Category', Category.schema);
    this.devNews = this.devConnection.model('News', News.schema);
  }

  async fetchProductionData() {
    console.log('📊 Fetching data from production database...');
    
    try {
      // Fetch categories
      this.categories = await this.prodCategory.find({ isActive: true }).sort({ displayOrder: 1 });
      console.log(`Found ${this.categories.length} categories in production`);
      
      // Fetch users
      this.users = await this.prodUser.find({}).select('+password');
      console.log(`Found ${this.users.length} users in production`);
      
      // Separate reporters and editors
      this.reporters = this.users.filter(user => user.role === 'REPORTER');
      this.editors = this.users.filter(user => user.role === 'EDITOR');
      
      console.log(`Reporters: ${this.reporters.length}, Editors: ${this.editors.length}`);
    } catch (error) {
      throw new Error(`Failed to fetch production data: ${error.message}`);
    }
  }

  async clearDevelopmentData() {
    console.log('🧹 Clearing existing development data...');
    
    try {
      await this.devNews.deleteMany({});
      await this.devCategory.deleteMany({});
      await this.devUser.deleteMany({});
      
      console.log('Development database cleared successfully');
    } catch (error) {
      throw new Error(`Failed to clear development data: ${error.message}`);
    }
  }

  async seedUsers() {
    console.log('👥 Seeding users...');
    
    try {
      const usersToSeed = this.users.map(user => {
        const userData = user.toObject();
        delete userData._id;
        delete userData.__v;
        return userData;
      });
      
      await this.devUser.insertMany(usersToSeed);
      this.seedStats.usersSeeded = usersToSeed.length;
      
      console.log(`✅ Seeded ${usersToSeed.length} users`);
      
      // Refresh user references for news creation
      this.devUsers = await this.devUser.find({});
      this.devReporters = this.devUsers.filter(user => user.role === 'REPORTER');
      this.devEditors = this.devUsers.filter(user => user.role === 'EDITOR');
      
    } catch (error) {
      throw new Error(`Failed to seed users: ${error.message}`);
    }
  }

  async seedCategories() {
    console.log('📂 Seeding categories...');
    
    try {
      const categoriesToSeed = this.categories.map(category => {
        const categoryData = category.toObject();
        delete categoryData._id;
        delete categoryData.__v;
        // Use first admin user as creator
        const adminUser = this.devUsers.find(user => user.role === 'ADMIN');
        categoryData.createdBy = adminUser._id;
        return categoryData;
      });
      
      const seededCategories = await this.devCategory.insertMany(categoriesToSeed);
      this.seedStats.categoriesSeeded = seededCategories.length;
      
      console.log(`✅ Seeded ${seededCategories.length} categories`);
      
      // Store seeded categories for news creation
      this.devCategories = seededCategories;
      
    } catch (error) {
      throw new Error(`Failed to seed categories: ${error.message}`);
    }
  }

  generateTestImageMedia() {
    // Based on the schema, media array contains strings as the first field (type)
    // followed by url, caption, altText
    return [CONFIG.TEST_IMAGE_PATH]; // Just the URL path for now to match schema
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
      likes: Math.floor(baseViews * (Math.random() * 0.1 + 0.02)), // 2-12% of views
      shares: Math.floor(baseViews * (Math.random() * 0.05 + 0.01)), // 1-6% of views
      commentCount: Math.floor(baseViews * (Math.random() * 0.03 + 0.005)) // 0.5-3.5% of views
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
    const weights = [60, 20, 10, 10]; // Percentage distribution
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


  async seedNews() {
    console.log('📰 Seeding news articles...');
    console.log(`🎯 Target: ${CONFIG.TOTAL_ARTICLES} articles (${CONFIG.ARTICLES_PER_CATEGORY} per category)`);
    
    try {
      let totalSeeded = 0;
      const categoryNames = Object.keys(NEWS_TEMPLATES);
      const startTime = Date.now();
      
      // Create progress tracking
      const totalArticles = CONFIG.TOTAL_ARTICLES;
      let articlesToInsert = [];
      
      for (const categoryName of categoryNames) {
        if (CONFIG.SHOW_PROGRESS) {
          console.log(`\n📝 Preparing articles for category: ${categoryName}`);
        }
        
        const templates = NEWS_TEMPLATES[categoryName];
        const articlesForCategory = [];
        
        // Prepare articles in batches for better performance
        for (let i = 0; i < CONFIG.ARTICLES_PER_CATEGORY; i++) {
          const template = templates[i % templates.length];
          
          try {
            const newsData = await this.prepareNewsArticleData(categoryName, template, i);
            articlesForCategory.push(newsData);
            
            // Progress tracking
            if (CONFIG.SHOW_PROGRESS && (totalSeeded + articlesForCategory.length) % CONFIG.PROGRESS_INTERVAL === 0) {
              const progress = Math.round(((totalSeeded + articlesForCategory.length) / totalArticles) * 100);
              console.log(`   📊 Progress: ${totalSeeded + articlesForCategory.length}/${totalArticles} (${progress}%)`);
            }
          } catch (error) {
            console.error(`   ❌ Failed to prepare article ${i + 1} for ${categoryName}: ${error.message}`);
            this.seedStats.errors.push(`${categoryName}-${i + 1}: ${error.message}`);
          }
        }
        
        // Bulk insert articles for this category
        if (articlesForCategory.length > 0) {
          try {
            await this.bulkInsertNews(articlesForCategory, categoryName);
            totalSeeded += articlesForCategory.length;
            
            if (CONFIG.SHOW_PROGRESS) {
              console.log(`   ✅ Inserted ${articlesForCategory.length} articles for ${categoryName}`);
            }
          } catch (error) {
            console.error(`   ❌ Failed to bulk insert for ${categoryName}: ${error.message}`);
            this.seedStats.errors.push(`${categoryName}-bulk: ${error.message}`);
          }
        }
        
        // Memory management for large datasets
        if (CONFIG.ENABLE_GARBAGE_COLLECTION && totalSeeded % 100 === 0 && global.gc) {
          global.gc();
        }
      }
      
      this.seedStats.newsSeeded = totalSeeded;
      const duration = Math.round((Date.now() - startTime) / 1000);
      console.log(`\n✅ Total news articles seeded: ${totalSeeded} in ${duration} seconds`);
      console.log(`⚡ Average speed: ${Math.round(totalSeeded / duration)} articles/second`);
      
    } catch (error) {
      throw new Error(`Failed to seed news: ${error.message}`);
    }
  }

  async prepareNewsArticleData(categoryName, template, index) {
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

    return {
      title: template.title,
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
        metaTitle: template.title.length > 70 ? template.title.substring(0, 67) + '...' : template.title,
        metaDescription: template.description.length > 160 ? template.description.substring(0, 157) + '...' : template.description,
        keywords: template.tags
      },
      
      // Other fields
      priority: Math.random() < 0.1 ? 'high' : Math.random() < 0.2 ? 'urgent' : 'normal',
      isActive: true
    };
  }

  async bulkInsertNews(articlesData, categoryName) {
    try {
      // Process in smaller chunks for better memory management
      const chunkSize = CONFIG.BULK_INSERT_SIZE;
      
      for (let i = 0; i < articlesData.length; i += chunkSize) {
        const chunk = articlesData.slice(i, i + chunkSize);
        
        // Create News documents but don't save yet
        const newsDocuments = chunk.map(data => new this.devNews(data));
        
        // Bulk insert the chunk
        await this.devNews.insertMany(newsDocuments, { 
          ordered: false,  // Continue on errors
          lean: true       // Better performance
        });
      }
    } catch (error) {
      // Handle partial failures gracefully
      if (error.code === 11000) {
        console.warn(`   ⚠️  Some duplicate entries skipped in ${categoryName}`);
      } else {
        throw error;
      }
    }
  }

  async validateSeedData() {
    console.log('🔍 Validating seeded data...');
    
    try {
      const stats = {
        users: await this.devUser.countDocuments(),
        categories: await this.devCategory.countDocuments(),
        news: await this.devNews.countDocuments(),
        publishedNews: await this.devNews.countDocuments({ status: 'published' }),
        premiumNews: await this.devNews.countDocuments({ accessType: 'premium' }),
        featuredNews: await this.devNews.countDocuments({ featured: true }),
        trendingNews: await this.devNews.countDocuments({ trending: true }),
        breakingNews: await this.devNews.countDocuments({ breaking: true })
      };
      
      console.log('\n📊 Validation Results:');
      console.log(`   Users: ${stats.users}`);
      console.log(`   Categories: ${stats.categories}`);
      console.log(`   Total News: ${stats.news}`);
      console.log(`   Published News: ${stats.publishedNews}`);
      console.log(`   Premium News: ${stats.premiumNews}`);
      console.log(`   Featured News: ${stats.featuredNews}`);
      console.log(`   Trending News: ${stats.trendingNews}`);
      console.log(`   Breaking News: ${stats.breakingNews}`);
      
      // Validate categories have news
      const categoriesWithNews = await this.devNews.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
        { $unwind: '$category' },
        { $project: { name: '$category.name', count: 1 } }
      ]);
      
      console.log('\n📂 News distribution by category:');
      categoriesWithNews.forEach(cat => {
        console.log(`   ${cat.name}: ${cat.count} articles`);
      });
      
      // Validate geographic distribution
      const locationStats = await this.devNews.aggregate([
        { $group: { _id: '$geotag.state', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);
      
      console.log('\n🗺️  Top 10 states by news count:');
      locationStats.forEach(stat => {
        console.log(`   ${stat._id}: ${stat.count} articles`);
      });
      
      return stats;
    } catch (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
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
    console.log('🖼️  All news articles include test image');
    console.log('🌍 Geographic distribution covers major Indian cities');
    console.log('🗣️  Multi-language content (Hindi, English, Punjabi, Urdu, Bengali)');
    console.log('\n✨ Development database is ready for testing!');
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
      console.log('🌱 Starting Development Database Seeding...\n');
      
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

// Script execution
if (require.main === module) {
  const seeder = new DevelopmentDataSeeder();
  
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

module.exports = DevelopmentDataSeeder;