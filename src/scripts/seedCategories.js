require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('./models/Category');
const User = require('./models/User');

const defaultCategories = [
  {
    name: 'Politics',
    description: 'Government affairs, elections, policy decisions, and political developments',
    icon: '🏛️',
    color: '#FF6B6B',
    displayOrder: 1
  },
  {
    name: 'Local News',
    description: 'Community events, local government, and district-specific news',
    icon: '🏘️',
    color: '#4ECDC4',
    displayOrder: 2
  },
  {
    name: 'Sports',
    description: 'Cricket, football, Olympics, and other sporting events',
    icon: '⚽',
    color: '#45B7D1',
    displayOrder: 3
  },
  {
    name: 'Entertainment',
    description: 'Bollywood, music, movies, celebrity news, and cultural events',
    icon: '🎬',
    color: '#F7DC6F',
    displayOrder: 4
  },
  {
    name: 'Technology',
    description: 'Tech innovations, startups, digital trends, and scientific breakthroughs',
    icon: '💻',
    color: '#BB8FCE',
    displayOrder: 5
  },
  {
    name: 'Health',
    description: 'Medical developments, healthcare policies, wellness, and public health',
    icon: '🏥',
    color: '#58D68D',
    displayOrder: 6
  },
  {
    name: 'Education',
    description: 'Schools, universities, educational policies, and academic achievements',
    icon: '📚',
    color: '#F8C471',
    displayOrder: 7
  },
  {
    name: 'Business',
    description: 'Economy, markets, corporate news, startups, and financial developments',
    icon: '💼',
    color: '#85C1E9',
    displayOrder: 8
  },
  {
    name: 'Crime',
    description: 'Law enforcement, criminal investigations, court proceedings, and justice',
    icon: '⚖️',
    color: '#EC7063',
    displayOrder: 9
  },
  {
    name: 'Weather',
    description: 'Weather forecasts, climate changes, natural disasters, and environmental news',
    icon: '🌤️',
    color: '#AED6F1',
    displayOrder: 10
  },
  {
    name: 'Other',
    description: 'Miscellaneous news that doesn\'t fit into other categories',
    icon: '📰',
    color: '#D7DBDD',
    displayOrder: 11
  }
];

async function seedCategories() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    
    console.log('Connected to MongoDB');

    // Find an admin user to assign as creator
    const adminUser = await User.findOne({ role: 'ADMIN' });
    
    if (!adminUser) {
      console.error('No admin user found. Please create an admin user first using npm run create-admin');
      process.exit(1);
    }

    console.log(`Using admin user: ${adminUser.name} (${adminUser.email}) as category creator`);

    // Check if categories already exist
    const existingCategories = await Category.countDocuments();
    
    if (existingCategories > 0) {
      console.log(`Found ${existingCategories} existing categories. Do you want to continue? (y/n)`);
      
      // Simple readline for user input
      const readline = require('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      
      const answer = await new Promise((resolve) => {
        rl.question('Continue seeding? (y/n): ', (answer) => {
          rl.close();
          resolve(answer.toLowerCase());
        });
      });
      
      if (answer !== 'y' && answer !== 'yes') {
        console.log('Seeding cancelled');
        process.exit(0);
      }
    }

    // Seed categories
    const createdCategories = [];
    
    for (const categoryData of defaultCategories) {
      try {
        // Check if category with this name already exists
        const existingCategory = await Category.findOne({ name: categoryData.name });
        
        if (existingCategory) {
          console.log(`Category "${categoryData.name}" already exists, skipping...`);
          createdCategories.push(existingCategory);
          continue;
        }

        const category = new Category({
          ...categoryData,
          createdBy: adminUser._id
        });

        await category.save();
        console.log(`✅ Created category: ${category.name} (${category.slug})`);
        createdCategories.push(category);
        
      } catch (error) {
        if (error.code === 11000) {
          console.log(`⚠️  Category "${categoryData.name}" already exists (duplicate key)`);
        } else {
          console.error(`❌ Error creating category "${categoryData.name}":`, error.message);
        }
      }
    }

    console.log(`\n🎉 Category seeding completed!`);
    console.log(`📊 Summary:`);
    console.log(`   - Total categories processed: ${defaultCategories.length}`);
    console.log(`   - Categories in database: ${await Category.countDocuments()}`);
    console.log(`   - Active categories: ${await Category.countDocuments({ isActive: true })}`);
    
    // Display created categories
    if (createdCategories.length > 0) {
      console.log(`\n📝 Categories in system:`);
      const allCategories = await Category.find().sort({ displayOrder: 1 });
      allCategories.forEach((cat, index) => {
        const status = cat.isActive ? '✅' : '❌';
        console.log(`   ${index + 1}. ${status} ${cat.icon} ${cat.name} (${cat.newsCount} news)`);
      });
    }

    console.log('\n🚀 You can now use these categories in your news submissions!');
    console.log('💡 Tip: Use the /api/categories/active endpoint to get all active categories');
    
  } catch (error) {
    console.error('Error seeding categories:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  }
}

// Handle script execution
if (require.main === module) {
  console.log('🌱 Starting category seeding...');
  seedCategories();
}

module.exports = { seedCategories, defaultCategories };