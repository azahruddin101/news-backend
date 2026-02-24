/**
 * Database Migration Script: Convert existing news to content blocks structure
 *
 * Purpose: Migrate existing news articles from simple description field to
 * structured content blocks that support mixed paragraphs and images.
 *
 * This script:
 * 1. Finds news articles with description but no content blocks
 * 2. Converts description to paragraph content blocks
 * 3. Integrates existing media as image content blocks
 * 4. Preserves backward compatibility with description field
 *
 * Run this script once after deploying the content blocks feature.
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

// Helper function to extract text from HTML content
const extractTextFromHTML = (htmlContent) => {
  if (!htmlContent) return '';
  // Remove HTML tags but preserve basic structure
  return htmlContent.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                   .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
                   .trim();
};

// Helper function to split content into paragraphs
const splitContentIntoParagraphs = (content) => {
  if (!content) return [];

  // Split by double newlines or paragraph tags
  let paragraphs = [];

  if (content.includes('<p>') || content.includes('<div>')) {
    // HTML content - extract paragraphs
    const pRegex = /<p[^>]*>(.*?)<\/p>/gi;
    const divRegex = /<div[^>]*>(.*?)<\/div>/gi;

    let match;
    while ((match = pRegex.exec(content)) !== null) {
      if (match[1].trim()) {
        paragraphs.push(`<p>${match[1].trim()}</p>`);
      }
    }

    // If no paragraphs found, try divs
    if (paragraphs.length === 0) {
      while ((match = divRegex.exec(content)) !== null) {
        if (match[1].trim()) {
          paragraphs.push(`<p>${match[1].trim()}</p>`);
        }
      }
    }

    // If still no paragraphs, wrap the entire content
    if (paragraphs.length === 0 && content.trim()) {
      paragraphs.push(`<p>${content.trim()}</p>`);
    }
  } else {
    // Plain text content - split by double newlines
    const textParagraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    paragraphs = textParagraphs.map(p => `<p>${p.trim()}</p>`);
  }

  return paragraphs;
};

// Migration function
const migrateToContentBlocks = async () => {
  try {
    console.log('🔍 Starting content blocks migration...');

    // Find news articles that need migration
    const query = {
      $or: [
        { content: { $exists: false } },
        { content: { $size: 0 } }
      ],
      description: { $exists: true, $ne: '' }
    };

    const totalCount = await mongoose.connection.db.collection('news').countDocuments(query);
    console.log(`📊 Found ${totalCount} news articles to migrate`);

    if (totalCount === 0) {
      console.log('✅ No migration needed - all articles already have content blocks');
      return;
    }

    // Get all news articles that need migration
    const newsArticles = await mongoose.connection.db.collection('news').find(query).toArray();

    let successCount = 0;
    let errorCount = 0;

    for (const article of newsArticles) {
      try {
        console.log(`\n📝 Processing article: ${article.title || 'Untitled'} (ID: ${article._id})`);

        const contentBlocks = [];
        let orderCounter = 1;

        // Convert description to paragraph blocks
        if (article.description && article.description.trim()) {
          const paragraphs = splitContentIntoParagraphs(article.description);

          for (const paragraph of paragraphs) {
            if (paragraph.trim()) {
              contentBlocks.push({
                type: 'paragraph',
                data: paragraph.trim(),
                order: orderCounter++
              });
            }
          }
        }

        // Add existing media as image blocks
        if (article.media && Array.isArray(article.media) && article.media.length > 0) {
          for (const mediaUrl of article.media) {
            if (typeof mediaUrl === 'string' && mediaUrl.trim()) {
              contentBlocks.push({
                type: 'image',
                data: mediaUrl.trim(),
                order: orderCounter++
              });
            }
          }
        }

        if (contentBlocks.length > 0) {
          // Update the article with content blocks
          const updateResult = await mongoose.connection.db.collection('news').updateOne(
            { _id: article._id },
            { $set: { content: contentBlocks } }
          );

          if (updateResult.modifiedCount > 0) {
            console.log(`✅ Migrated: ${contentBlocks.length} content blocks created`);
            successCount++;
          } else {
            console.log(`⚠️  No changes made to article`);
          }
        } else {
          console.log(`⚠️  No content blocks created for article`);
        }

      } catch (articleError) {
        console.error(`❌ Error processing article ${article._id}:`, articleError.message);
        errorCount++;
      }
    }

    console.log(`\n📊 Migration Summary:`);
    console.log(`   - Total articles processed: ${newsArticles.length}`);
    console.log(`   - Successfully migrated: ${successCount}`);
    console.log(`   - Errors: ${errorCount}`);

    // Verify the migration
    const remainingCount = await mongoose.connection.db.collection('news').countDocuments({
      $or: [
        { content: { $exists: false } },
        { content: { $size: 0 } }
      ],
      description: { $exists: true, $ne: '' }
    });

    console.log(`📊 Verification: ${remainingCount} articles still need migration`);

    if (remainingCount === 0) {
      console.log('🎉 Migration successful! All news articles now have content blocks.');
    } else {
      console.log('⚠️  Migration incomplete. Some articles still need attention.');
    }

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    throw error;
  }
};

// Function to test the migration with a sample article
const testMigration = async () => {
  try {
    console.log('🧪 Testing migration with sample data...');

    // Find one article to test
    const sampleArticle = await mongoose.connection.db.collection('news').findOne({
      description: { $exists: true, $ne: '' }
    });

    if (!sampleArticle) {
      console.log('❌ No sample article found for testing');
      return;
    }

    console.log(`📝 Sample article: ${sampleArticle.title || 'Untitled'}`);
    console.log(`📄 Description length: ${sampleArticle.description?.length || 0} characters`);
    console.log(`🖼️  Media count: ${sampleArticle.media?.length || 0}`);

    // Simulate content block creation
    const paragraphs = splitContentIntoParagraphs(sampleArticle.description);
    console.log(`📝 Would create ${paragraphs.length} paragraph blocks`);
    console.log(`🖼️  Would create ${sampleArticle.media?.length || 0} image blocks`);

    console.log('✅ Test completed successfully');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
};

// Rollback function (if needed)
const rollbackMigration = async () => {
  try {
    console.log('⏪ Rolling back content blocks migration...');

    const result = await mongoose.connection.db.collection('news').updateMany(
      { content: { $exists: true } },
      { $unset: { content: '' } }
    );

    console.log(`✅ Rollback completed!`);
    console.log(`   - Documents modified: ${result.modifiedCount}`);

  } catch (error) {
    console.error('❌ Rollback failed:', error.message);
    throw error;
  }
};

// Main execution function
const runMigration = async () => {
  try {
    await connectDB();

    // Check command line arguments
    const args = process.argv.slice(2);

    if (args.includes('--test')) {
      await testMigration();
    } else if (args.includes('--rollback')) {
      await rollbackMigration();
    } else {
      await migrateToContentBlocks();
    }

    console.log('\n🏁 Migration process completed.');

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
  console.log('🚀 News Content Blocks Migration Script');
  console.log('=======================================');
  console.log('Options:');
  console.log('  --test     : Test migration without making changes');
  console.log('  --rollback : Remove content blocks (rollback)');
  console.log('  (no args) : Run full migration');
  console.log('=======================================\n');

  runMigration();
}

module.exports = {
  migrateToContentBlocks,
  testMigration,
  rollbackMigration
};