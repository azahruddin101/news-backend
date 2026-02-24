const OpenAI = require('openai');
const { logger } = require('../../utils/logger');
const { model } = require('mongoose');

class OpenAIClient {
  constructor() {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY environment variable is required');
    }
    
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      model: 'gpt-4.1-nano',
      timeout: 5000 // 5 second timeout
    });
    
    // Daily token tracking per editor
    this.dailyTokenUsage = new Map();
    this.dailyTokenLimit = 500000;
    
    // Reset daily counters at midnight
    this.resetDailyCounters();
  }
  
  resetDailyCounters() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const msUntilMidnight = tomorrow.getTime() - now.getTime();
    
    setTimeout(() => {
      this.dailyTokenUsage.clear();
      logger.info('OpenAI daily token counters reset');
      
      // Set up next reset
      setInterval(() => {
        this.dailyTokenUsage.clear();
        logger.info('OpenAI daily token counters reset');
      }, 24 * 60 * 60 * 1000); // Every 24 hours
    }, msUntilMidnight);
  }
  
  checkDailyLimit(editorId) {
    const usage = this.dailyTokenUsage.get(editorId) || 0;
    if (usage >= this.dailyTokenLimit) {
      throw new Error(`Daily AI token limit of ${this.dailyTokenLimit} exceeded for editor ${editorId}`);
    }
    return this.dailyTokenLimit - usage;
  }
  
  trackTokenUsage(editorId, tokens) {
    const currentUsage = this.dailyTokenUsage.get(editorId) || 0;
    this.dailyTokenUsage.set(editorId, currentUsage + tokens);
    
    logger.info(`OpenAI token usage for editor ${editorId}: ${currentUsage + tokens}/${this.dailyTokenLimit}`);
  }
  
  async chat(messages, options = {}, editorId = null) {
    // Check daily limit if editorId provided
    if (editorId) {
      this.checkDailyLimit(editorId);
    }
    
    const defaultOptions = {
      model: 'gpt-3.5-turbo',
      max_tokens: 120,
      temperature: 0.7,
      timeout: 500000
    };
    
    const requestOptions = { ...defaultOptions, ...options };
    
    // Sanitize messages to remove PII
    const sanitizedMessages = this.sanitizeMessages(messages);
    
    let attempt = 0;
    const maxRetries = 3;
    
    while (attempt < maxRetries) {
      try {
        const response = await this.client.chat.completions.create({
          model: requestOptions.model,
          messages: sanitizedMessages,
          max_tokens: requestOptions.max_tokens,
          temperature: requestOptions.temperature
        });
        
        // Track token usage
        const tokensUsed = response.usage?.total_tokens || 0;
        if (editorId && tokensUsed > 0) {
          this.trackTokenUsage(editorId, tokensUsed);
        }
        
        logger.info(`OpenAI API call successful. Tokens used: ${tokensUsed}`);
        
        return {
          content: response.choices[0]?.message?.content || '',
          usage: response.usage,
          model: response.model
        };
        
      } catch (error) {
        attempt++;
        
        // Handle rate limiting with exponential backoff
        if (error.status === 429 && attempt < maxRetries) {
          const backoffTime = Math.pow(2, attempt) * 1000; // Exponential backoff
          logger.warn(`OpenAI rate limit hit, retrying in ${backoffTime}ms (attempt ${attempt}/${maxRetries})`);
          await this.sleep(backoffTime);
          continue;
        }
        
        // Handle server errors with retry
        if (error.status >= 500 && attempt < maxRetries) {
          const backoffTime = Math.pow(2, attempt) * 1000;
          logger.warn(`OpenAI server error, retrying in ${backoffTime}ms (attempt ${attempt}/${maxRetries})`);
          await this.sleep(backoffTime);
          continue;
        }
        
        // Log and rethrow error
        logger.error('OpenAI API error:', {
          status: error.status,
          message: error.message,
          attempt: attempt,
          editorId: editorId
        });
        
        throw new Error(`OpenAI API error: ${error.message}`);
      }
    }
  }
  
  sanitizeMessages(messages) {
    const piiPatterns = [
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email
      /\b\d{10,15}\b/g, // Phone numbers
      /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, // Credit card numbers
      /\b\d{3}-\d{2}-\d{4}\b/g // SSN pattern
    ];
    
    return messages.map(message => ({
      ...message,
      content: piiPatterns.reduce(
        (content, pattern) => content.replace(pattern, '[REDACTED]'),
        message.content
      )
    }));
  }
  
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  getDailyUsageStats(editorId) {
    const usage = this.dailyTokenUsage.get(editorId) || 0;
    return {
      used: usage,
      limit: this.dailyTokenLimit,
      remaining: this.dailyTokenLimit - usage,
      percentage: (usage / this.dailyTokenLimit) * 100
    };
  }
}

module.exports = new OpenAIClient();