const slugify = require('slugify');

class SEOService {
  constructor() {
    this.stopWords = new Set([
      'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
      'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
      'to', 'was', 'were', 'will', 'with', 'the', 'this', 'but', 'they',
      'have', 'had', 'what', 'said', 'each', 'which', 'she', 'do',
      'how', 'their', 'if', 'up', 'out', 'many', 'then', 'them', 'these',
      'so', 'some', 'her', 'would', 'make', 'like', 'into', 'him', 'time',
      'two', 'more', 'go', 'no', 'way', 'could', 'my', 'than', 'first',
      'been', 'call', 'who', 'oil', 'its', 'now', 'find', 'long', 'down',
      'day', 'did', 'get', 'come', 'made', 'may', 'part'
    ]);
  }

  generateSlug(title, maxLength = 60) {
    try {
      if (!title || typeof title !== 'string') {
        throw new Error('Title is required for slug generation');
      }

      const cleanTitle = title
        .trim()
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, ' ');

      const slug = slugify(cleanTitle, {
        lower: true,
        strict: true,
        remove: /[*+~.()'"!:@]/g
      });

      return slug.length > maxLength ? slug.substring(0, maxLength) : slug;
    } catch (error) {
      throw new Error(`Failed to generate slug: ${error.message}`);
    }
  }

  generateMetaTitle(title, siteName = 'News Portal') {
    try {
      if (!title) return '';

      const maxLength = 60;
      const suffix = ` - ${siteName}`;
      const availableLength = maxLength - suffix.length;

      if (title.length <= availableLength) {
        return title + suffix;
      }

      return title.substring(0, availableLength - 3) + '...' + suffix;
    } catch (error) {
      throw new Error(`Failed to generate meta title: ${error.message}`);
    }
  }

  generateMetaDescription(description, maxLength = 160) {
    try {
      if (!description) return '';

      const cleanDescription = description
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (cleanDescription.length <= maxLength) {
        return cleanDescription;
      }

      const truncated = cleanDescription.substring(0, maxLength - 3);
      const lastSpace = truncated.lastIndexOf(' ');
      
      return lastSpace > 0 
        ? truncated.substring(0, lastSpace) + '...'
        : truncated + '...';
    } catch (error) {
      throw new Error(`Failed to generate meta description: ${error.message}`);
    }
  }

  extractKeywords(text, maxKeywords = 10) {
    try {
      if (!text) return [];

      const cleanText = text
        .toLowerCase()
        .replace(/<[^>]*>/g, '')
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const words = cleanText.split(' ');
      const wordFreq = {};

      for (const word of words) {
        if (word.length > 3 && !this.stopWords.has(word)) {
          wordFreq[word] = (wordFreq[word] || 0) + 1;
        }
      }

      return Object.entries(wordFreq)
        .sort(([,a], [,b]) => b - a)
        .slice(0, maxKeywords)
        .map(([word]) => word);
    } catch (error) {
      throw new Error(`Failed to extract keywords: ${error.message}`);
    }
  }

  generateCanonicalUrl(slug, baseUrl = process.env.BASE_URL || 'http://localhost:5000') {
    try {
      if (!slug) return '';
      
      return `${baseUrl}/news/${slug}`;
    } catch (error) {
      throw new Error(`Failed to generate canonical URL: ${error.message}`);
    }
  }

  optimizeNewsForSEO(newsData) {
    try {
      const optimized = { ...newsData };

      if (newsData.title && !optimized.slug) {
        optimized.slug = this.generateSlug(newsData.title);
      }

      if (!optimized.seo) {
        optimized.seo = {};
      }

      if (newsData.title && !optimized.seo.metaTitle) {
        optimized.seo.metaTitle = this.generateMetaTitle(newsData.title);
      }

      if (newsData.description && !optimized.seo.metaDescription) {
        optimized.seo.metaDescription = this.generateMetaDescription(newsData.description);
      }

      if (!optimized.seo.keywords || optimized.seo.keywords.length === 0) {
        const textForKeywords = `${newsData.title || ''} ${newsData.description || ''}`;
        optimized.seo.keywords = this.extractKeywords(textForKeywords);
      }

      if (optimized.slug && !optimized.seo.canonicalUrl) {
        optimized.seo.canonicalUrl = this.generateCanonicalUrl(optimized.slug);
      }

      return optimized;
    } catch (error) {
      throw new Error(`Failed to optimize news for SEO: ${error.message}`);
    }
  }

  validateSEOData(seoData) {
    try {
      const issues = [];

      if (!seoData.metaTitle) {
        issues.push('Meta title is missing');
      } else if (seoData.metaTitle.length > 70) {
        issues.push('Meta title is too long (max 70 characters)');
      } else if (seoData.metaTitle.length < 30) {
        issues.push('Meta title is too short (min 30 characters recommended)');
      }

      if (!seoData.metaDescription) {
        issues.push('Meta description is missing');
      } else if (seoData.metaDescription.length > 160) {
        issues.push('Meta description is too long (max 160 characters)');
      } else if (seoData.metaDescription.length < 120) {
        issues.push('Meta description is too short (min 120 characters recommended)');
      }

      if (!seoData.keywords || seoData.keywords.length === 0) {
        issues.push('Keywords are missing');
      } else if (seoData.keywords.length > 15) {
        issues.push('Too many keywords (max 15 recommended)');
      }

      return {
        isValid: issues.length === 0,
        issues,
        score: Math.max(0, 100 - (issues.length * 15))
      };
    } catch (error) {
      throw new Error(`Failed to validate SEO data: ${error.message}`);
    }
  }

  generateStructuredData(newsData) {
    try {
      const structuredData = {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        "headline": newsData.title,
        "description": newsData.seo?.metaDescription || newsData.description?.substring(0, 160),
        "author": {
          "@type": "Person",
          "name": newsData.reporter?.name || "Anonymous"
        },
        "publisher": {
          "@type": "Organization",
          "name": "News Portal",
          "logo": {
            "@type": "ImageObject",
            "url": `${process.env.BASE_URL || 'http://localhost:5000'}/logo.png`
          }
        },
        "datePublished": newsData.publishingDate || newsData.createdAt,
        "dateModified": newsData.updatedAt,
        "url": newsData.seo?.canonicalUrl,
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": newsData.seo?.canonicalUrl
        }
      };

      if (newsData.media && newsData.media.length > 0) {
        const image = newsData.media.find(m => m.type === 'image');
        if (image) {
          structuredData.image = {
            "@type": "ImageObject",
            "url": `${process.env.BASE_URL || 'http://localhost:5000'}${image.url}`,
            "caption": image.caption || newsData.title
          };
        }
      }

      if (newsData.category) {
        structuredData.articleSection = newsData.category;
      }

      if (newsData.tags && newsData.tags.length > 0) {
        structuredData.keywords = newsData.tags.join(', ');
      }

      return structuredData;
    } catch (error) {
      throw new Error(`Failed to generate structured data: ${error.message}`);
    }
  }

  generateOpenGraphData(newsData) {
    try {
      const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
      
      const ogData = {
        'og:type': 'article',
        'og:title': newsData.seo?.metaTitle || newsData.title,
        'og:description': newsData.seo?.metaDescription || newsData.description?.substring(0, 160),
        'og:url': newsData.seo?.canonicalUrl,
        'og:site_name': 'News Portal',
        'article:published_time': newsData.publishingDate || newsData.createdAt,
        'article:modified_time': newsData.updatedAt,
        'article:author': newsData.reporter?.name || 'Anonymous',
        'article:section': newsData.category
      };

      if (newsData.tags && newsData.tags.length > 0) {
        newsData.tags.forEach((tag, index) => {
          ogData[`article:tag:${index}`] = tag;
        });
      }

      if (newsData.media && newsData.media.length > 0) {
        const image = newsData.media.find(m => m.type === 'image');
        if (image) {
          ogData['og:image'] = `${baseUrl}${image.url}`;
          ogData['og:image:alt'] = image.altText || newsData.title;
        }
      }

      return ogData;
    } catch (error) {
      throw new Error(`Failed to generate Open Graph data: ${error.message}`);
    }
  }

  generateTwitterCardData(newsData) {
    try {
      const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
      
      const twitterData = {
        'twitter:card': 'summary_large_image',
        'twitter:title': newsData.seo?.metaTitle || newsData.title,
        'twitter:description': newsData.seo?.metaDescription || newsData.description?.substring(0, 160),
        'twitter:url': newsData.seo?.canonicalUrl
      };

      if (newsData.media && newsData.media.length > 0) {
        const image = newsData.media.find(m => m.type === 'image');
        if (image) {
          twitterData['twitter:image'] = `${baseUrl}${image.url}`;
          twitterData['twitter:image:alt'] = image.altText || newsData.title;
        }
      }

      return twitterData;
    } catch (error) {
      throw new Error(`Failed to generate Twitter card data: ${error.message}`);
    }
  }

  calculateReadingTime(content) {
    try {
      if (!content) return 0;

      const wordsPerMinute = 200;
      const cleanContent = content.replace(/<[^>]*>/g, '').trim();
      const wordCount = cleanContent.split(/\s+/).filter(word => word.length > 0).length;
      
      return Math.ceil(wordCount / wordsPerMinute);
    } catch (error) {
      return 0;
    }
  }

  generateSitemapEntry(newsData) {
    try {
      const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
      
      return {
        url: `${baseUrl}/news/${newsData.slug}`,
        lastmod: newsData.updatedAt || newsData.publishingDate || newsData.createdAt,
        changefreq: 'monthly',
        priority: newsData.featured ? 0.9 : 0.7,
        news: {
          title: newsData.title,
          publication_date: newsData.publishingDate || newsData.createdAt,
          keywords: newsData.seo?.keywords?.join(', ') || ''
        }
      };
    } catch (error) {
      throw new Error(`Failed to generate sitemap entry: ${error.message}`);
    }
  }

  optimizeImageAlt(imageName, newsTitle) {
    try {
      if (!imageName && !newsTitle) return '';

      const base = imageName || newsTitle;
      return base
        .replace(/[_-]/g, ' ')
        .replace(/\.[^/.]+$/, '')
        .trim()
        .toLowerCase()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    } catch (error) {
      return '';
    }
  }

  generateCompleteSEOPackage(newsData) {
    try {
      const optimizedNews = this.optimizeNewsForSEO(newsData);
      
      return {
        news: optimizedNews,
        structuredData: this.generateStructuredData(optimizedNews),
        openGraph: this.generateOpenGraphData(optimizedNews),
        twitterCard: this.generateTwitterCardData(optimizedNews),
        sitemapEntry: this.generateSitemapEntry(optimizedNews),
        readingTime: this.calculateReadingTime(optimizedNews.description),
        seoScore: this.validateSEOData(optimizedNews.seo || {})
      };
    } catch (error) {
      throw new Error(`Failed to generate complete SEO package: ${error.message}`);
    }
  }
}

module.exports = new SEOService();