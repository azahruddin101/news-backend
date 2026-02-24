#!/usr/bin/env node

/**
 * Fix FactCheck text index to support Hindi language
 * This script drops the existing text index and recreates it with no language processing
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/newsportal';

async function fixFactCheckTextIndex() {
  try {
    console.log('🔧 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully');

    const db = mongoose.connection.db;
    const collection = db.collection('factchecks');

    // Check existing indexes
    console.log('📋 Checking existing indexes...');
    const existingIndexes = await collection.indexes();
    console.log('Current indexes:', existingIndexes.map(idx => idx.name));

    // Drop existing text index if it exists
    try {
      console.log('🗑️ Dropping existing text index...');
      await collection.dropIndex('text_text');
      console.log('✅ Existing text index dropped successfully');
    } catch (error) {
      if (error.code === 27) { // IndexNotFound
        console.log('ℹ️ No existing text index found, proceeding...');
      } else {
        console.log('⚠️ Error dropping index:', error.message);
      }
    }

    // Create new text index with no language processing
    console.log('🔨 Creating new text index with no language processing...');
    await collection.createIndex(
      { text: 'text' },
      { 
        default_language: 'none',
        name: 'text_text_no_lang'
      }
    );
    console.log('✅ New text index created successfully');

    // Verify the new index
    console.log('🔍 Verifying new indexes...');
    const newIndexes = await collection.indexes();
    console.log('Updated indexes:', newIndexes.map(idx => idx.name));

    // Test with Hindi text
    console.log('🧪 Testing with Hindi text...');
    const testDoc = {
      text: 'यह एक परीक्षण है',
      language: 'hi',
      status: 'verified',
      isPublic: true,
      moderationStatus: 'approved',
      credibilityScore: 50,
      submittedAt: new Date(),
      verifiedAt: new Date()
    };

    try {
      const result = await collection.insertOne(testDoc);
      console.log('✅ Hindi test document inserted successfully:', result.insertedId);
      
      // Clean up test document
      await collection.deleteOne({ _id: result.insertedId });
      console.log('🧹 Test document cleaned up');
    } catch (testError) {
      console.error('❌ Test failed:', testError.message);
      process.exit(1);
    }

    console.log('🎉 FactCheck text index fix completed successfully!');
    console.log('📝 The text index now supports documents with any language, including Hindi.');

  } catch (error) {
    console.error('❌ Error fixing FactCheck text index:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the fix
fixFactCheckTextIndex();