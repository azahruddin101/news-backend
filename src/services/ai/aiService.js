const openaiClient = require('./openaiClient');
const PromptBuilder = require('./promptBuilder');
const News = require('../../models/News');
const {logger} = require('../../utils/logger');

class AIService {
  
  /**
   * Generate title suggestions for a news article
   * @param {string} newsId - News article ID
   * @param {string} editorId - Editor requesting suggestions
   * @returns {Promise<Array>} Array of title suggestions
   */
  async generateTitleSuggestions(newsId, editorId) {
    try {
      // Fetch news article
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }
      
      // Check if editor has permission (EDITOR, MODERATOR, ADMIN)
      // This check will be done in the controller layer
      
      // Update status to AI_ENHANCING
      news.status = 'AI_ENHANCING';
      await news.save();
      
      // Prepare content for AI
      const currentTitle = news.titleOriginal || news.title;
      const articleSnippet = this.prepareArticleSnippet(news);
      
      // Detect and validate language consistency
      const detectedLanguage = this.detectContentLanguage(currentTitle, articleSnippet);
      const targetLanguage = news.language || detectedLanguage;
      
      // Generate prompt
      const prompt = PromptBuilder.titlePrompt({
        currentTitle,
        articleSnippet,
        language: targetLanguage,
        category: news.category?.name || ''
      });
      
      // logger.info(`Generating title suggestions for news ${newsId} by editor ${editorId}`);
      
      // Call OpenAI
      const response = await openaiClient.chat(prompt, {
        max_tokens: 120,
        temperature: 0.7
      }, editorId);
      
      // Parse suggestions
      const suggestions = PromptBuilder.parseTitleSuggestions(response.content);
      
      // Validate that suggestions maintain the correct language
      const validatedSuggestions = this.validateLanguageConsistency(suggestions, targetLanguage);
      
      // Save suggestions to database
      news.titleAiSuggestions = validatedSuggestions;
      news.status = 'ENHANCED';
      await news.save();
      
      logger.info(`Generated ${validatedSuggestions.length} title suggestions for news ${newsId} in ${targetLanguage}`);
      
      return {
        suggestions: validatedSuggestions,
        usage: response.usage,
        originalTitle: currentTitle,
        language: targetLanguage
      };
      
    } catch (error) {
      logger.error('Error generating title suggestions:', {
        newsId,
        editorId,
        error: error.message
      });
      
      // Reset status on error
      try {
        const news = await News.findById(newsId);
        if (news && news.status === 'AI_ENHANCING') {
          news.status = 'SUBMITTED';
          await news.save();
        }
      } catch (resetError) {
        logger.error('Error resetting news status:', resetError.message);
      }
      
      throw error;
    }
  }
  
  /**
   * Generate description suggestions for a news article
   * @param {string} newsId - News article ID
   * @param {string} editorId - Editor requesting suggestions
   * @returns {Promise<Object>} Description suggestion and metadata
   */
  async generateDescriptionSuggestions(newsId, editorId) {
    try {
      // Fetch news article
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }
      
      // Update status if not already enhanced
      if (news.status === 'SUBMITTED') {
        news.status = 'AI_ENHANCING';
        await news.save();
      }
      
      // Prepare content for AI
      const currentDescription = news.descriptionOriginal || news.description;
      const articleSnippet = this.prepareArticleSnippet(news);
      
      // Detect and validate language consistency
      const detectedLanguage = this.detectContentLanguage(currentDescription, articleSnippet);
      const targetLanguage = news.language || detectedLanguage;
      
      // Generate prompt
      const prompt = PromptBuilder.descriptionPrompt({
        currentDescription,
        articleSnippet,
        language: targetLanguage,
        category: news.category?.name || ''
      });
      
      logger.info(`Generating description suggestions for news ${newsId} by editor ${editorId}`);
      
      // Call OpenAI
      const response = await openaiClient.chat(prompt, {
        max_tokens: 800, // Increased for longer descriptions
        temperature: 0.6
      }, editorId);
      
      // Parse suggestion
      const suggestion = PromptBuilder.parseDescriptionSuggestion(response.content);
      
      // Validate language consistency
      const validatedSuggestion = this.validateLanguageConsistency([suggestion], targetLanguage)[0] || suggestion;
      
      // Save suggestion to database
      news.descriptionAiSuggestions = [validatedSuggestion];
      news.status = 'ENHANCED';
      await news.save();
      
      logger.info(`Generated description suggestion for news ${newsId} in ${targetLanguage}`);
      
      return {
        suggestion: validatedSuggestion,
        usage: response.usage,
        originalDescription: currentDescription,
        characterCount: validatedSuggestion.length,
        wordCount: this.countWords(validatedSuggestion),
        isHTML: true,
        format: 'html',
        language: targetLanguage
      };
      
    } catch (error) {
      logger.error('Error generating description suggestions:', {
        newsId,
        editorId,
        error: error.message
      });
      
      // Reset status on error
      try {
        const news = await News.findById(newsId);
        if (news && news.status === 'AI_ENHANCING') {
          news.status = 'SUBMITTED';
          await news.save();
        }
      } catch (resetError) {
        logger.error('Error resetting news status:', resetError.message);
      }
      
      throw error;
    }
  }
  
  /**
   * Generate title suggestions from direct content input (without news ID)
   * @param {string} titleContent - Title text to enhance
   * @param {Object} options - Optional parameters
   * @param {string} options.language - Language for AI generation
   * @param {string} options.category - Category context
   * @param {string} options.description - Optional description for context
   * @param {string} editorId - Editor requesting suggestions
   * @returns {Promise<Object>} Title suggestions and metadata
   */
  async generateTitleSuggestionsFromContent(titleContent, options = {}, editorId) {
    try {
      if (!titleContent || titleContent.trim().length === 0) {
        throw new Error('Title content is required');
      }

      const { language, category, description } = options;
      
      // Detect language if not provided
      const detectedLanguage = this.detectContentLanguage(titleContent, description || '');
      const targetLanguage = language || detectedLanguage;
      
      // Prepare article snippet from provided content
      const articleSnippet = description 
        ? `${description.substring(0, 2000)}${category ? `\n\nContext: Category: ${category}` : ''}`
        : `Title: ${titleContent}${category ? `\n\nContext: Category: ${category}` : ''}`;
      
      // Generate prompt
      const prompt = PromptBuilder.titlePrompt({
        currentTitle: titleContent,
        articleSnippet,
        language: targetLanguage,
        category: category || ''
      });
      
      logger.info(`Generating title suggestions from direct content by editor ${editorId}`);
      
      // Call OpenAI
      const response = await openaiClient.chat(prompt, {
        max_tokens: 120,
        temperature: 0.7
      }, editorId);
      
      // Parse suggestions
      const suggestions = PromptBuilder.parseTitleSuggestions(response.content);
      
      // Validate language consistency
      const validatedSuggestions = this.validateLanguageConsistency(suggestions, targetLanguage);
      
      logger.info(`Generated ${validatedSuggestions.length} title suggestions from direct content in ${targetLanguage}`);
      
      return {
        suggestions: validatedSuggestions,
        usage: response.usage,
        originalTitle: titleContent,
        language: targetLanguage
      };
      
    } catch (error) {
      logger.error('Error generating title suggestions from content:', {
        editorId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Generate description suggestions from direct content input (without news ID)
   * @param {string} descriptionContent - Description text to enhance
   * @param {Object} options - Optional parameters
   * @param {string} options.language - Language for AI generation
   * @param {string} options.category - Category context
   * @param {string} options.title - Optional title for context
   * @param {string} editorId - Editor requesting suggestions
   * @returns {Promise<Object>} Description suggestion and metadata
   */
  async generateDescriptionSuggestionsFromContent(descriptionContent, options = {}, editorId) {
    try {
      if (!descriptionContent || descriptionContent.trim().length === 0) {
        throw new Error('Description content is required');
      }

      const { language, category, title } = options;
      
      // Detect language if not provided
      const detectedLanguage = this.detectContentLanguage(descriptionContent, title || '');
      const targetLanguage = language || detectedLanguage;
      
      // Prepare article snippet from provided content
      const articleSnippet = title 
        ? `Title: ${title}\n\nDescription: ${descriptionContent.substring(0, 2000)}${category ? `\n\nContext: Category: ${category}` : ''}`
        : `${descriptionContent.substring(0, 2000)}${category ? `\n\nContext: Category: ${category}` : ''}`;
      
      // Generate prompt
      const prompt = PromptBuilder.descriptionPrompt({
        currentDescription: descriptionContent,
        articleSnippet,
        language: targetLanguage,
        category: category || ''
      });
      
      logger.info(`Generating description suggestions from direct content by editor ${editorId}`);
      
      // Call OpenAI
      const response = await openaiClient.chat(prompt, {
        max_tokens: 800,
        temperature: 0.6
      }, editorId);
      
      // Parse suggestion
      const suggestion = PromptBuilder.parseDescriptionSuggestion(response.content);
      
      // Validate language consistency
      const validatedSuggestion = this.validateLanguageConsistency([suggestion], targetLanguage)[0] || suggestion;
      
      logger.info(`Generated description suggestion from direct content in ${targetLanguage}`);
      
      return {
        suggestion: validatedSuggestion,
        usage: response.usage,
        originalDescription: descriptionContent,
        characterCount: validatedSuggestion.length,
        wordCount: this.countWords(validatedSuggestion),
        isHTML: true,
        format: 'html',
        language: targetLanguage
      };
      
    } catch (error) {
      logger.error('Error generating description suggestions from content:', {
        editorId,
        error: error.message
      });
      throw error;
    }
  }
  
  /**
   * Apply selected edit to news article with audit logging
   * @param {string} newsId - News article ID
   * @param {string} field - Field to update ('title' or 'description')
   * @param {string} value - New value for the field
   * @param {string} editorId - Editor making the change
   * @returns {Promise<Object>} Updated news article
   */
  async applyEdit(newsId, field, value, editorId, editorName) {
    try {
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }
      
      // Validate field
      if (!['title', 'description'].includes(field)) {
        throw new Error('Invalid field. Must be "title" or "description"');
      }
      
      // Store previous value for audit log
      const previousValue = news[field];
      
      // Update field
      news[field] = value;
      
      // Add to edit log
      news.editLogs.push({
        field,
        before: previousValue,
        after: value,
        editedBy: editorId,
        name: editorName,
        at: new Date()
      });
      
      // Clear AI suggestions for this field after edit
      if (field === 'title') {
        news.titleAiSuggestions = [];
      } else if (field === 'description') {
        news.descriptionAiSuggestions = [];
      }
      
      await news.save();
      
      logger.info(`Field ${field} updated for news ${newsId} by editor ${editorId}`);
      
      return {
        news,
        editLog: news.editLogs[news.editLogs.length - 1]
      };
      
    } catch (error) {
      logger.error('Error applying edit:', {
        newsId,
        field,
        editorId,
        error: error.message
      });
      throw error;
    }
  }
  
  /**
   * Get AI suggestions for a news article
   * @param {string} newsId - News article ID
   * @returns {Promise<Object>} Current AI suggestions
   */
  async getAISuggestions(newsId) {
    try {
      const news = await News.findById(newsId)
        .select('titleAiSuggestions descriptionAiSuggestions titleOriginal descriptionOriginal title description status');
      
      if (!news) {
        throw new Error('News article not found');
      }
      
      return {
        titleSuggestions: news.titleAiSuggestions || [],
        descriptionSuggestions: news.descriptionAiSuggestions || [],
        originalTitle: news.titleOriginal,
        originalDescription: news.descriptionOriginal,
        currentTitle: news.title,
        currentDescription: news.description,
        status: news.status
      };
      
    } catch (error) {
      logger.error('Error fetching AI suggestions:', {
        newsId,
        error: error.message
      });
      throw error;
    }
  }
  
  /**
   * Get edit history for a news article
   * @param {string} newsId - News article ID
   * @returns {Promise<Array>} Edit log entries
   */
  async getEditHistory(newsId) {
    try {
      const news = await News.findById(newsId)
        .select('editLogs')
        .populate('editLogs.editedBy', 'name email role');
      
      if (!news) {
        throw new Error('News article not found');
      }
      
      return news.editLogs.sort((a, b) => new Date(b.at) - new Date(a.at));
      
    } catch (error) {
      logger.error('Error fetching edit history:', {
        newsId,
        error: error.message
      });
      throw error;
    }
  }
  
  /**
   * Clear AI suggestions for a news article
   * @param {string} newsId - News article ID
   * @param {string} type - Type of suggestions to clear ('title', 'description', or 'all')
   * @returns {Promise<Object>} Updated news article
   */
  async clearAISuggestions(newsId, type = 'all') {
    try {
      const news = await News.findById(newsId);
      if (!news) {
        throw new Error('News article not found');
      }
      
      if (type === 'title' || type === 'all') {
        news.titleAiSuggestions = [];
      }
      
      if (type === 'description' || type === 'all') {
        news.descriptionAiSuggestions = [];
      }
      
      await news.save();
      
      logger.info(`Cleared ${type} AI suggestions for news ${newsId}`);
      
      return news;
      
    } catch (error) {
      logger.error('Error clearing AI suggestions:', {
        newsId,
        type,
        error: error.message
      });
      throw error;
    }
  }
  
  /**
   * Prepare article snippet for AI processing
   * @param {Object} news - News article object
   * @returns {string} Prepared snippet
   */
  prepareArticleSnippet(news) {
    // Use rawContent if available, otherwise use description
    const content = news.rawContent || news.description;
    
    // Limit to 2000 characters for AI processing
    const snippet = content.substring(0, 2000);
    
    // Add category and location context if available
    let context = [];
    if (news.category?.name) {
      context.push(`Category: ${news.category.name}`);
    }
    if (news.geotag?.district) {
      context.push(`Location: ${news.geotag.district}`);
    }
    
    const contextString = context.length > 0 ? `\n\nContext: ${context.join(', ')}` : '';
    
    return snippet + contextString;
  }
  
  /**
   * Count words in text (excluding HTML tags)
   * @param {string} text - Text to count words in
   * @returns {number} Word count
   */
  countWords(text) {
    // Remove HTML tags and count words
    const plainText = text.replace(/<[^>]*>/g, ' ');
    const words = plainText.trim().split(/\s+/).filter(word => word.length > 0);
    return words.length;
  }

  /**
   * Detect the primary language of content based on script and common patterns
   * @param {string} title - Title text
   * @param {string} content - Content text
   * @returns {string} Detected language
   */
  detectContentLanguage(title, content) {
    const combinedText = `${title} ${content}`.toLowerCase();
    
    // Language detection based on script patterns
    const languagePatterns = {
      'Hindi': /[\u0900-\u097F]/, // Devanagari script
      'Bengali': /[\u0980-\u09FF]/, // Bengali script
      'Punjabi': /[\u0A00-\u0A7F]/, // Gurmukhi script
      'Urdu': /[\u0600-\u06FF]/, // Arabic script (used for Urdu)
      'English': /^[a-zA-Z0-9\s\.,!?;:\-'"()]+$/ // Only English characters
    };

    // Check for script-based languages first (more reliable)
    for (const [language, pattern] of Object.entries(languagePatterns)) {
      if (language !== 'English' && pattern.test(combinedText)) {
        return language;
      }
    }

    // Default to English if no other script detected
    return 'English';
  }

  /**
   * Validate that generated content maintains language consistency
   * @param {Array|string} content - Content to validate (can be array of strings or single string)
   * @param {string} expectedLanguage - Expected language
   * @returns {Array|string} Validated content
   */
  validateLanguageConsistency(content, expectedLanguage) {
    if (!content) return content;

    const isArray = Array.isArray(content);
    const contentArray = isArray ? content : [content];
    
    const validatedContent = contentArray.map(item => {
      if (!item || typeof item !== 'string') return item;
      
      // Check if content matches expected language script
      const detectedLanguage = this.detectContentLanguage(item, '');
      
      // If language doesn't match, log warning but don't reject
      if (detectedLanguage !== expectedLanguage) {
        logger.warn(`Language mismatch detected. Expected: ${expectedLanguage}, Detected: ${detectedLanguage}`, {
          content: item.substring(0, 100) + '...'
        });
      }
      
      return item;
    });

    return isArray ? validatedContent : validatedContent[0];
  }

  /**
   * Get editor's daily AI usage statistics
   * @param {string} editorId - Editor ID
   * @returns {Object} Usage statistics
   */
  getEditorUsageStats(editorId) {
    return openaiClient.getDailyUsageStats(editorId);
  }
}

module.exports = new AIService();