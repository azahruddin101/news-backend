const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { 
  getFormatById, 
  validateDimensions, 
  validateFileSize, 
  calculateAspectRatio,
  getFormatsByAspectRatio,
  getAllFormats
} = require('../config/adFormats');

class MediaValidationService {
  constructor() {
    this.validationResults = new Map();
    this.processingCache = new Map();
    this.cacheExpiry = 30 * 60 * 1000; // 30 minutes
  }

  /**
   * Get image dimensions using Sharp
   * @param {Buffer|string} input - Image buffer or file path
   * @returns {Promise<{width: number, height: number, format: string, size: number}>}
   */
  async getImageDimensions(input) {
    try {
      let imageBuffer;
      
      if (Buffer.isBuffer(input)) {
        imageBuffer = input;
      } else if (typeof input === 'string') {
        // File path provided
        if (!fs.existsSync(input)) {
          throw new Error(`File not found: ${input}`);
        }
        imageBuffer = fs.readFileSync(input);
      } else {
        throw new Error('Input must be a Buffer or file path string');
      }

      const metadata = await sharp(imageBuffer).metadata();
      
      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size || imageBuffer.length,
        channels: metadata.channels,
        density: metadata.density,
        hasProfile: metadata.hasProfile,
        hasAlpha: metadata.hasAlpha
      };
    } catch (error) {
      throw new Error(`Failed to get image dimensions: ${error.message}`);
    }
  }

  /**
   * Validate media file against ad format requirements
   * @param {Object} file - Multer file object or file info
   * @param {string} formatId - Ad format ID
   * @returns {Promise<Object>} Validation result
   */
  async validateMediaFile(file, formatId) {
    try {
      console.log(`🔍 Starting media validation for format: ${formatId}`);
      
      const format = getFormatById(formatId);
      if (!format) {
        return {
          isValid: false,
          error: `Invalid format ID: ${formatId}`,
          code: 'INVALID_FORMAT'
        };
      }

      const mediaType = this.getMediaType(file.mimetype);
      if (!mediaType) {
        return {
          isValid: false,
          error: 'Unsupported file type',
          code: 'UNSUPPORTED_TYPE'
        };
      }

      // Validate file size first
      const sizeValidation = validateFileSize(file.size, formatId, mediaType);
      if (!sizeValidation.isValid) {
        return {
          isValid: false,
          error: sizeValidation.error,
          code: 'FILE_TOO_LARGE',
          details: {
            maxAllowed: sizeValidation.maxAllowed,
            actualSize: sizeValidation.actualSize
          }
        };
      }

      // For images, validate dimensions
      if (mediaType === 'image') {
        let dimensions;
        
        if (file.buffer) {
          dimensions = await this.getImageDimensions(file.buffer);
        } else if (file.path) {
          dimensions = await this.getImageDimensions(file.path);
        } else {
          return {
            isValid: false,
            error: 'No image data available for validation',
            code: 'NO_IMAGE_DATA'
          };
        }

        console.log(`📐 Image dimensions: ${dimensions.width}×${dimensions.height}px`);
        console.log(`📐 Expected dimensions: ${format.dimensions.width}×${format.dimensions.height}px`);

        const dimensionValidation = validateDimensions(
          dimensions.width, 
          dimensions.height, 
          formatId
        );

        if (!dimensionValidation.isValid) {
          // Check if we can suggest alternative formats
          const actualRatio = calculateAspectRatio(dimensions.width, dimensions.height);
          const suggestedFormats = getFormatsByAspectRatio(actualRatio, 0.2);
          
          return {
            isValid: false,
            error: dimensionValidation.error,
            code: 'DIMENSION_MISMATCH',
            details: {
              expected: dimensionValidation.expected,
              actual: dimensionValidation.actual,
              suggestions: suggestedFormats.slice(0, 3).map(f => ({
                id: f.id,
                name: f.name,
                dimensions: f.dimensions,
                category: f.category
              }))
            }
          };
        }

        return {
          isValid: true,
          mediaType,
          dimensions: {
            width: dimensions.width,
            height: dimensions.height
          },
          aspectRatio: calculateAspectRatio(dimensions.width, dimensions.height),
          formatId,
          formatName: format.name,
          fileSize: file.size,
          imageInfo: {
            format: dimensions.format,
            channels: dimensions.channels,
            density: dimensions.density,
            hasProfile: dimensions.hasProfile,
            hasAlpha: dimensions.hasAlpha
          }
        };
      }

      // For videos, we'll add basic validation (size is already checked)
      if (mediaType === 'video') {
        return {
          isValid: true,
          mediaType,
          formatId,
          formatName: format.name,
          fileSize: file.size,
          note: 'Video dimension validation will be added in future updates'
        };
      }

      return {
        isValid: false,
        error: 'Unknown media type',
        code: 'UNKNOWN_MEDIA_TYPE'
      };

    } catch (error) {
      console.error('🚨 Media validation error:', error);
      return {
        isValid: false,
        error: `Validation failed: ${error.message}`,
        code: 'VALIDATION_ERROR'
      };
    }
  }

  /**
   * Batch validate multiple media files
   * @param {Array} files - Array of file objects
   * @param {string} formatId - Ad format ID
   * @returns {Promise<Array>} Array of validation results
   */
  async validateMultipleFiles(files, formatId) {
    try {
      const results = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        console.log(`🔄 Validating file ${i + 1}/${files.length}: ${file.originalname}`);
        
        const validation = await this.validateMediaFile(file, formatId);
        results.push({
          fileIndex: i,
          filename: file.originalname,
          validation
        });
      }

      const validFiles = results.filter(r => r.validation.isValid);
      const invalidFiles = results.filter(r => !r.validation.isValid);

      return {
        totalFiles: files.length,
        validCount: validFiles.length,
        invalidCount: invalidFiles.length,
        allValid: invalidFiles.length === 0,
        results,
        summary: {
          valid: validFiles.map(f => f.filename),
          invalid: invalidFiles.map(f => ({
            filename: f.filename,
            error: f.validation.error,
            code: f.validation.code
          }))
        }
      };
    } catch (error) {
      throw new Error(`Batch validation failed: ${error.message}`);
    }
  }

  /**
   * Generate image thumbnail for preview
   * @param {Buffer|string} input - Image buffer or file path
   * @param {Object} options - Thumbnail options
   * @returns {Promise<Buffer>} Thumbnail buffer
   */
  async generateThumbnail(input, options = {}) {
    try {
      const {
        width = 300,
        height = 300,
        quality = 80,
        format = 'jpeg'
      } = options;

      let imageBuffer;
      
      if (Buffer.isBuffer(input)) {
        imageBuffer = input;
      } else if (typeof input === 'string') {
        imageBuffer = fs.readFileSync(input);
      } else {
        throw new Error('Input must be a Buffer or file path string');
      }

      const thumbnail = await sharp(imageBuffer)
        .resize(width, height, { 
          fit: 'inside',
          withoutEnlargement: true 
        })
        .jpeg({ quality })
        .toBuffer();

      return thumbnail;
    } catch (error) {
      throw new Error(`Failed to generate thumbnail: ${error.message}`);
    }
  }

  /**
   * Optimize image for web display
   * @param {Buffer} imageBuffer - Original image buffer
   * @param {Object} options - Optimization options
   * @returns {Promise<Buffer>} Optimized image buffer
   */
  async optimizeImage(imageBuffer, options = {}) {
    try {
      const {
        quality = 85,
        format = 'jpeg',
        progressive = true,
        stripMetadata = true
      } = options;

      let pipeline = sharp(imageBuffer);

      if (stripMetadata) {
        pipeline = pipeline.withMetadata(false);
      }

      if (format === 'jpeg') {
        pipeline = pipeline.jpeg({ 
          quality,
          progressive,
          mozjpeg: true 
        });
      } else if (format === 'png') {
        pipeline = pipeline.png({ 
          quality,
          compressionLevel: 9,
          progressive: true
        });
      } else if (format === 'webp') {
        pipeline = pipeline.webp({ 
          quality,
          progressive: true 
        });
      }

      return await pipeline.toBuffer();
    } catch (error) {
      throw new Error(`Failed to optimize image: ${error.message}`);
    }
  }

  /**
   * Check if image can be auto-resized to format
   * @param {number} actualWidth - Actual image width
   * @param {number} actualHeight - Actual image height
   * @param {string} formatId - Target format ID
   * @returns {Object} Resize possibility info
   */
  canAutoResize(actualWidth, actualHeight, formatId) {
    try {
      const format = getFormatById(formatId);
      if (!format) {
        return { canResize: false, error: 'Invalid format ID' };
      }

      const expectedWidth = format.dimensions.width;
      const expectedHeight = format.dimensions.height;
      
      const actualRatio = actualWidth / actualHeight;
      const expectedRatio = expectedWidth / expectedHeight;
      
      // Check if aspect ratios are close (within 5% tolerance)
      const ratioTolerance = 0.05;
      const ratioMatch = Math.abs(actualRatio - expectedRatio) / expectedRatio <= ratioTolerance;

      if (!ratioMatch) {
        return {
          canResize: false,
          error: 'Aspect ratio mismatch - would require cropping',
          actualRatio,
          expectedRatio,
          suggestion: 'Consider cropping the image to match the expected aspect ratio'
        };
      }

      // Check if image is high enough quality for resizing
      const minQualityFactor = 1.5; // Image should be at least 1.5x larger than target
      const qualityOk = (actualWidth >= expectedWidth * minQualityFactor) || 
                       (actualHeight >= expectedHeight * minQualityFactor);

      return {
        canResize: true,
        ratioMatch: true,
        qualityOk,
        resizeType: actualWidth > expectedWidth ? 'downscale' : 'upscale',
        scaleFactor: Math.min(expectedWidth / actualWidth, expectedHeight / actualHeight)
      };
    } catch (error) {
      return {
        canResize: false,
        error: `Resize check failed: ${error.message}`
      };
    }
  }

  /**
   * Auto-resize image to match format requirements
   * @param {Buffer} imageBuffer - Original image buffer
   * @param {string} formatId - Target format ID
   * @returns {Promise<Buffer>} Resized image buffer
   */
  async autoResizeImage(imageBuffer, formatId) {
    try {
      const format = getFormatById(formatId);
      if (!format) {
        throw new Error('Invalid format ID');
      }

      const resized = await sharp(imageBuffer)
        .resize(format.dimensions.width, format.dimensions.height, {
          fit: 'cover', // This will crop if needed to maintain aspect ratio
          position: 'center'
        })
        .jpeg({ quality: 90 })
        .toBuffer();

      return resized;
    } catch (error) {
      throw new Error(`Failed to auto-resize image: ${error.message}`);
    }
  }

  /**
   * Get media type from mime type
   * @param {string} mimeType - File mime type
   * @returns {string|null} Media type (image/video) or null
   */
  getMediaType(mimeType) {
    if (!mimeType) return null;
    
    if (mimeType.startsWith('image/')) {
      const supportedImages = [
        'image/jpeg', 'image/jpg', 'image/png', 
        'image/gif', 'image/webp'
      ];
      return supportedImages.includes(mimeType) ? 'image' : null;
    }
    
    if (mimeType.startsWith('video/')) {
      const supportedVideos = [
        'video/mp4', 'video/mpeg', 'video/quicktime',
        'video/x-msvideo', 'video/webm'
      ];
      return supportedVideos.includes(mimeType) ? 'video' : null;
    }
    
    return null;
  }

  /**
   * Get validation statistics
   * @returns {Object} Validation statistics
   */
  getValidationStats() {
    return {
      cacheSize: this.validationResults.size,
      processingCacheSize: this.processingCache.size,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Clear validation cache
   * @returns {boolean} Success status
   */
  clearCache() {
    try {
      this.validationResults.clear();
      this.processingCache.clear();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get all available ad formats for reference
   * @returns {Array} Array of available formats
   */
  getAvailableFormats() {
    return getAllFormats();
  }

  /**
   * Validate format ID
   * @param {string} formatId - Format ID to validate
   * @returns {Object} Validation result
   */
  validateFormatId(formatId) {
    const format = getFormatById(formatId);
    
    if (!format) {
      return {
        isValid: false,
        error: `Invalid format ID: ${formatId}`,
        availableFormats: getAllFormats().map(f => f.id)
      };
    }

    return {
      isValid: true,
      format
    };
  }
}

module.exports = new MediaValidationService();