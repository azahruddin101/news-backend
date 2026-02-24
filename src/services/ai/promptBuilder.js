class PromptBuilder {
  
  /**
   * Get language-specific instruction for AI prompts
   * @param {string} language - Target language
   * @param {string} type - Type of content (title/description)
   * @returns {string} Language-specific instruction
   */
  static getLanguageInstruction(language, type = 'title') {
    const instructions = {
      'Hindi': {
        title: 'शीर्षक हिंदी में लिखें जो आकर्षक और प्रभावशाली हो। देवनागरी लिपि का उपयोग करें और हिंदी व्याकरण का पालन करें।',
        description: 'पूरा विवरण केवल हिंदी में लिखें। देवनागरी लिपि का उपयोग करें और हिंदी की प्राकृतिक भाषा शैली बनाए रखें।'
      },
      'English': {
        title: 'Generate titles in clear, compelling English that grab attention and engage readers.',
        description: 'Write in compelling, engaging English that hooks readers immediately with professional journalistic style.'
      },
      'Punjabi': {
        title: 'ਸਿਰਲੇਖ ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖੋ ਜੋ ਆਕਰਸ਼ਕ ਅਤੇ ਪ੍ਰਭਾਵਸ਼ਾਲੀ ਹੋਵੇ। ਗੁਰਮੁਖੀ ਲਿਪੀ ਦਾ ਉਪਯੋਗ ਕਰੋ।',
        description: 'ਪੂਰਾ ਵੇਰਵਾ ਸਿਰਫ਼ ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖੋ। ਗੁਰਮੁਖੀ ਲਿਪੀ ਅਤੇ ਪੰਜਾਬੀ ਵਿਆਕਰਣ ਦਾ ਪਾਲਣ ਕਰੋ।'
      },
      'Urdu': {
        title: 'عنوان اردو میں لکھیں جو دلکش اور مؤثر ہو۔ اردو رسم الخط اور گرامر کا استعمال کریں۔',
        description: 'مکمل تفصیل صرف اردو میں لکھیں۔ اردو رسم الخط اور قدرتی زبان کا انداز برقرار رکھیں۔'
      },
      'Bengali': {
        title: 'শিরোনাম বাংলায় লিখুন যা আকর্ষণীয় এবং প্রভাবশালী হয়। বাংলা লিপি ও ব্যাকরণ ব্যবহার করুন।',
        description: 'সম্পূর্ণ বিবরণ শুধুমাত্র বাংলায় লিখুন। বাংলা লিপি এবং স্বাভাবিক ভাষা শৈলী বজায় রাখুন।'
      }
    };

    return instructions[language]?.[type] || `Write in ${language} maintaining the natural language style and proper script.`;
  }

  /**
   * Generate prompt for title suggestions
   * @param {Object} params - Parameters for title prompt
   * @param {string} params.currentTitle - Current title from reporter
   * @param {string} params.articleSnippet - Excerpt from article content
   * @param {string} params.language - Article language (Hindi, English, etc.)
   * @param {string} params.category - News category
   * @returns {Array} Array of messages for OpenAI chat completion
   */
  static titlePrompt({ currentTitle, articleSnippet, language = 'Hindi', category = '' }) {
    const languageInstruction = this.getLanguageInstruction(language, 'title');
    
    const categoryContext = category 
      ? `This is a ${category} news story. ` 
      : '';
    
    return [
      {
        role: 'system',
        content: `You are an expert headline writer and viral content specialist for ${language} news media. ${categoryContext}Your mission is to create irresistibly clickable headlines that make readers stop scrolling and click, while maintaining complete factual accuracy and journalistic ethics. You understand the psychology of what makes people curious and engaged.

CRITICAL LANGUAGE REQUIREMENT: You MUST respond ONLY in ${language}. The input content is in ${language}, and your response must maintain the exact same language. Do not mix languages or switch to English unless specifically requested.`
      },
      {
        role: 'user',
        content: `Transform this headline into 3 magnetic, attention-grabbing alternatives that readers can't resist clicking. Each should create curiosity, urgency, or emotional connection. 

${languageInstruction}

IMPORTANT: Your entire response must be in ${language} only. Analyze the original title's language and match it exactly in your suggestions.

Current headline: "${currentTitle}"

Article excerpt:
${articleSnippet}

Requirements:
- Each title must be under 12 words but pack maximum impact
- Create instant curiosity or emotional hook
- Use power words that trigger engagement (revealed, shocking, breakthrough, exclusive, urgent, amazing, etc.)
- Include numbers, questions, or surprising elements when relevant  
- Make readers feel they'll miss out if they don't read
- Maintain 100% factual accuracy - no false claims
- Use active voice and strong verbs
- Consider human psychology: What would make YOU click?
- Number each option (1., 2., 3.)

Powerful headline techniques to use:
- Questions that create curiosity
- Numbers and statistics that grab attention  
- Words that create urgency or exclusivity
- Emotional triggers (surprising, shocking, heartwarming, etc.)
- Benefit-driven language (what reader will gain/learn)

Format your response as:
1. [First magnetic title option]
2. [Second irresistible title option]  
3. [Third compelling title option]`
      }
    ];
  }

  /**
   * Generate prompt for description suggestions
   * @param {Object} params - Parameters for description prompt
   * @param {string} params.currentDescription - Current description from reporter
   * @param {string} params.articleSnippet - Excerpt from article content
   * @param {string} params.language - Article language
   * @param {string} params.category - News category
   * @returns {Array} Array of messages for OpenAI chat completion
   */
  static descriptionPrompt({ currentDescription, articleSnippet, language = 'Hindi', category = '' }) {
    const languageInstruction = this.getLanguageInstruction(language, 'description');
    
    const categoryContext = category 
      ? `This is a ${category} news story. ` 
      : '';
    
    return [
      {
        role: 'system',
        content: `You are a master digital content creator and HTML copywriter for ${language} news media. ${categoryContext}Your expertise lies in crafting long-form, engaging article descriptions that are formatted in HTML for direct web display. You create compelling, detailed content that hooks readers and provides comprehensive information while maintaining perfect HTML structure.

CRITICAL LANGUAGE REQUIREMENT: You MUST write the entire description ONLY in ${language}. The input content is in ${language}, and your response must maintain the exact same language throughout. Do not mix languages or switch to English unless specifically requested.`
      },
      {
        role: 'user',
        content: `Transform this description into a comprehensive, engaging HTML-formatted article description that will be displayed directly to users on the website. Think of it as an extended preview that gives readers substantial value while making them want to read the full article. 

${languageInstruction}

CRITICAL: Your entire response must be written in ${language} only. Analyze the original description's language and match it exactly in your enhanced version. Do not translate or change the language.

Current description: "${currentDescription}"

Article context:
${articleSnippet}

Requirements:
- Create a detailed description of 500-800 words
- Format the entire response in proper HTML with semantic tags
- Use HTML elements like <p>, <h3>, <ul>, <li>, <strong>, <em>, <blockquote>
- Structure content with multiple paragraphs for better readability
- Include key highlights, important points, and compelling details
- Create immediate intrigue and emotional connection
- Use engaging subheadings where appropriate
- Include bullet points or numbered lists when relevant
- Make it comprehensive enough to be valuable on its own
- Maintain factual accuracy with no misleading claims
- Use power words and compelling language throughout
- Ensure proper HTML structure and valid tags

Content Structure Guidelines:
- Start with an engaging opening paragraph that hooks the reader
- Use <h3> tags for any subheadings to break up content
- Use <strong> and <em> tags to emphasize important points
- Include <ul> or <ol> lists when presenting multiple points
- Use <blockquote> for any relevant quotes from the article
- End with a compelling conclusion that ties everything together

Psychological Elements to Include:
- Curiosity gaps and intriguing questions
- Emotional triggers (surprising, shocking, inspiring details)
- Specific numbers, statistics, or facts when available
- Personal relevance ("How this affects you/your community")
- Exclusive or breaking information highlights
- Future implications or consequences

HTML Formatting Example Structure:
<p>Opening hook paragraph...</p>
<h3>Key Development</h3>
<p>Detailed explanation...</p>
<ul>
<li>Important point 1</li>
<li>Important point 2</li>
</ul>
<p>Additional context and details...</p>

Provide only the HTML-formatted enhanced description, nothing else. Ensure all HTML tags are properly closed and the content is ready for direct web display.`
      }
    ];
  }

  /**
   * Generate prompt for content enhancement (future use)
   * @param {Object} params - Parameters for content enhancement
   * @param {string} params.rawContent - Raw content from reporter
   * @param {string} params.language - Content language
   * @returns {Array} Array of messages for OpenAI chat completion
   */
  static contentEnhancementPrompt({ rawContent, language = 'Hindi' }) {
    const languageInstruction = this.getLanguageInstruction(language, 'description');
    
    return [
      {
        role: 'system',
        content: `You are an expert copy editor for ${language} news content. Your role is to enhance raw reporter content while maintaining all factual information and quotes.

CRITICAL LANGUAGE REQUIREMENT: You MUST respond ONLY in ${language}. The input content is in ${language}, and your enhanced version must maintain the exact same language throughout. Do not translate or change the language.`
      },
      {
        role: 'user',
        content: `Enhance the following raw news content to improve readability, grammar, and flow while preserving all facts and quotes.

${languageInstruction}

IMPORTANT: Your enhanced content must be in ${language} only. Maintain the original language throughout your response.

Raw content:
${rawContent}

Requirements:
- Preserve all factual information
- Maintain all direct quotes exactly
- Improve grammar and sentence structure
- Enhance readability and flow
- Use neutral, professional tone
- Ensure proper paragraph structure
- Fix any obvious errors
- Do not add new information not present in original

Provide the enhanced content:`
      }
    ];
  }

  /**
   * Generate prompt for fact-checking assistance (future use)
   * @param {Object} params - Parameters for fact checking
   * @param {string} params.content - Content to fact-check
   * @param {string} params.claims - Specific claims to verify
   * @returns {Array} Array of messages for OpenAI chat completion
   */
  static factCheckPrompt({ content, claims = '' }) {
    const claimsSection = claims 
      ? `\n\nSpecific claims to focus on:\n${claims}` 
      : '';
    
    return [
      {
        role: 'system',
        content: 'You are a fact-checking assistant. Identify potentially verifiable claims and flag areas that may require fact-checking. Do not make definitive truth claims about current events.'
      },
      {
        role: 'user',
        content: `Analyze the following news content and identify claims that should be fact-checked. Flag any statements that seem unusual or require verification.${claimsSection}

Content to analyze:
${content}

Please identify:
1. Factual claims that can be verified
2. Statistics or numbers mentioned
3. Quotes attributed to specific people
4. Dates, locations, and events
5. Any claims that seem potentially problematic

Format your response as a structured list of items to verify.`
      }
    ];
  }

  /**
   * Parse title suggestions from OpenAI response
   * @param {string} response - Raw response from OpenAI
   * @returns {Array} Array of title suggestions
   */
  static parseTitleSuggestions(response) {
    const lines = response.split('\n').filter(line => line.trim());
    const suggestions = [];
    
    for (const line of lines) {
      const match = line.match(/^\d+\.\s*(.+)$/);
      if (match) {
        suggestions.push(match[1].trim());
      }
    }
    
    // Fallback: if no numbered format found, try to extract first 3 non-empty lines
    if (suggestions.length === 0) {
      const nonEmptyLines = lines.filter(line => line.trim().length > 0);
      return nonEmptyLines.slice(0, 3);
    }
    
    return suggestions.slice(0, 3); // Ensure maximum 3 suggestions
  }

  /**
   * Parse description suggestion from OpenAI response
   * @param {string} response - Raw response from OpenAI
   * @returns {string} Cleaned HTML description suggestion
   */
  static parseDescriptionSuggestion(response) {
    // Remove any leading/trailing whitespace
    let cleaned = response.trim();
    
    // Remove surrounding quotes if present
    if ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
        (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
      cleaned = cleaned.slice(1, -1);
    }
    
    // Basic HTML validation and cleanup
    cleaned = this.validateAndCleanHTML(cleaned);
    
    return cleaned;
  }
  
  /**
   * Validate and clean HTML content
   * @param {string} htmlContent - Raw HTML content
   * @returns {string} Cleaned and validated HTML
   */
  static validateAndCleanHTML(htmlContent) {
    // Remove any potentially dangerous tags (script, iframe, etc.)
    const dangerousTags = /<(script|iframe|object|embed|form|input|button|link|meta|style)[^>]*>.*?<\/\1>|<(script|iframe|object|embed|form|input|button|link|meta|style)[^>]*\/?>/gi;
    let cleaned = htmlContent.replace(dangerousTags, '');
    
    // Ensure proper HTML structure - wrap in div if not already wrapped
    if (!cleaned.match(/^<(div|article|section)/i)) {
      cleaned = `<div class="ai-generated-description">${cleaned}</div>`;
    }
    
    // Basic HTML tag validation - ensure common tags are properly closed
    const commonTags = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'strong', 'em', 'blockquote'];
    
    commonTags.forEach(tag => {
      // Count opening and closing tags
      const openTags = (cleaned.match(new RegExp(`<${tag}[^>]*>`, 'gi')) || []).length;
      const closeTags = (cleaned.match(new RegExp(`</${tag}>`, 'gi')) || []).length;
      
      // Add missing closing tags if needed
      const missingCloseTags = openTags - closeTags;
      if (missingCloseTags > 0) {
        for (let i = 0; i < missingCloseTags; i++) {
          cleaned += `</${tag}>`;
        }
      }
    });
    
    // Remove any incomplete or malformed tags at the end
    cleaned = cleaned.replace(/<[^>]*$/, '');
    
    return cleaned;
  }
}

module.exports = PromptBuilder;