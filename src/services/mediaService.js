const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class MediaService {
  constructor() {
    this.uploadDir = path.join(process.cwd(), 'uploads');
    this.newsDir = path.join(this.uploadDir, 'news');
    this.advertisementDir = path.join(this.uploadDir, 'advertisements');
    
    // News directories
    this.newsImagesDir = path.join(this.newsDir, 'images');
    this.newsVideosDir = path.join(this.newsDir, 'videos');
    
    // Advertisement directories
    this.advertisementImagesDir = path.join(this.advertisementDir, 'images');
    this.advertisementVideosDir = path.join(this.advertisementDir, 'videos');
    
    // Keep legacy references for backward compatibility
    this.imagesDir = this.newsImagesDir;
    this.videosDir = this.newsVideosDir;
    
    // Current context (news or advertisements)
    this.currentContext = 'news';
    
    this.allowedImageTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp'
    ];
    
    this.allowedVideoTypes = [
      'video/mp4',
      'video/mpeg',
      'video/quicktime',
      'video/x-msvideo',
      'video/webm'
    ];
    
    this.maxImageSize = 5 * 1024 * 1024;
    this.maxVideoSize = 50 * 1024 * 1024;
  }

  ensureDirectoriesExist(context = 'news') {
    try {
      const directories = [
        { path: this.uploadDir, name: 'uploads' },
        { path: this.newsDir, name: 'news' },
        { path: this.advertisementDir, name: 'advertisements' },
        { path: this.newsImagesDir, name: 'news-images' },
        { path: this.newsVideosDir, name: 'news-videos' },
        { path: this.advertisementImagesDir, name: 'advertisement-images' },
        { path: this.advertisementVideosDir, name: 'advertisement-videos' }
      ];

      for (const dir of directories) {
        if (!fs.existsSync(dir.path)) {
          console.log(`Creating directory: ${dir.path}`);
          fs.mkdirSync(dir.path, { recursive: true });
          
          // Verify directory was created
          if (!fs.existsSync(dir.path)) {
            throw new Error(`Failed to create ${dir.name} directory: ${dir.path}`);
          }
          
          console.log(`Successfully created ${dir.name} directory`);
        } else {
          console.log(`Directory already exists: ${dir.path}`);
        }
        
        // Check write permissions
        try {
          const testFile = path.join(dir.path, '.write-test');
          fs.writeFileSync(testFile, 'test');
          fs.unlinkSync(testFile);
          console.log(`Write permission verified for: ${dir.path}`);
        } catch (permError) {
          throw new Error(`No write permission for ${dir.name} directory: ${dir.path}`);
        }
      }
      
      return true;
    } catch (error) {
      console.error('Directory creation error:', error);
      throw new Error(`Failed to create directories: ${error.message}`);
    }
  }

  validateFileType(mimetype, fileType) {
    try {
      if (fileType === 'image') {
        return this.allowedImageTypes.includes(mimetype);
      } else if (fileType === 'video') {
        return this.allowedVideoTypes.includes(mimetype);
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  validateFileSize(size, fileType) {
    try {
      if (fileType === 'image') {
        return size <= this.maxImageSize;
      } else if (fileType === 'video') {
        return size <= this.maxVideoSize;
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  generateUniqueFilename(originalname) {
    try {
      const timestamp = Date.now();
      const randomString = crypto.randomBytes(8).toString('hex');
      const ext = path.extname(originalname);
      const nameWithoutExt = path.basename(originalname, ext);
      
      const cleanName = nameWithoutExt
        .replace(/[^a-zA-Z0-9]/g, '_')
        .substring(0, 20);
      
      return `${cleanName}_${timestamp}_${randomString}${ext}`;
    } catch (error) {
      throw new Error(`Failed to generate filename: ${error.message}`);
    }
  }

  getFileType(mimetype) {
    if (this.allowedImageTypes.includes(mimetype)) {
      return 'image';
    } else if (this.allowedVideoTypes.includes(mimetype)) {
      return 'video';
    }
    return null;
  }

  getUploadPath(fileType, context = null) {
    const uploadContext = context || this.currentContext;
    
    if (uploadContext === 'advertisements') {
      return fileType === 'image' ? this.advertisementImagesDir : this.advertisementVideosDir;
    } else {
      return fileType === 'image' ? this.newsImagesDir : this.newsVideosDir;
    }
  }

  setContext(context) {
    this.currentContext = context;
  }

  processUploadedFile(file, context = null) {
    try {
      const fileType = this.getFileType(file.mimetype);
      
      if (!fileType) {
        throw new Error('Invalid file type. Only images and videos are allowed.');
      }

      if (!this.validateFileType(file.mimetype, fileType)) {
        throw new Error(`Invalid ${fileType} format.`);
      }

      if (!this.validateFileSize(file.size, fileType)) {
        const maxSize = fileType === 'image' ? '5MB' : '50MB';
        throw new Error(`File size exceeds ${maxSize} limit.`);
      }

      const filename = this.generateUniqueFilename(file.originalname);
      const uploadPath = this.getUploadPath(fileType, context);
      const filePath = path.join(uploadPath, filename);
      const relativePath = path.relative(process.cwd(), filePath);
      
      return {
        filename,
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        path: filePath,
        relativePath,
        url: `/${relativePath.replace(/\\/g, '/')}`,
        type: fileType
      };
    } catch (error) {
      throw new Error(`Failed to process file: ${error.message}`);
    }
  }

  saveFile(file, fileInfo, context = null) {
    try {
      // Ensure directories exist before writing
      const uploadContext = context || this.currentContext;
      console.log(`Creating directories for file save (context: ${uploadContext})...`);
      this.ensureDirectoriesExist(uploadContext);
      
      // Verify the file buffer exists
      if (!file.buffer) {
        throw new Error('File buffer is empty or undefined');
      }
      
      console.log(`Attempting to save file to: ${fileInfo.path}`);
      console.log(`File buffer size: ${file.buffer.length} bytes`);
      
      // Write file to disk
      fs.writeFileSync(fileInfo.path, file.buffer);
      
      // Verify file was actually written
      if (!fs.existsSync(fileInfo.path)) {
        throw new Error(`File was not written to disk: ${fileInfo.path}`);
      }
      
      // Verify file size matches
      const stats = fs.statSync(fileInfo.path);
      if (stats.size !== file.buffer.length) {
        throw new Error(`File size mismatch. Expected: ${file.buffer.length}, Actual: ${stats.size}`);
      }
      
      console.log(`Successfully saved file: ${fileInfo.filename} (${stats.size} bytes)`);
      
      return {
        url: fileInfo.url,
        filename: fileInfo.filename,
        originalname: fileInfo.originalname,
        mimetype: fileInfo.mimetype,
        size: fileInfo.size,
        type: fileInfo.type,
        uploadedAt: new Date(),
        actualPath: fileInfo.path,
        verified: true
      };
    } catch (error) {
      console.error(`Failed to save file ${fileInfo.filename}:`, error);
      throw new Error(`Failed to save file: ${error.message}`);
    }
  }

  deleteFile(filePath) {
    try {
      const fullPath = path.join(process.cwd(), filePath);
      
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error(`Failed to delete file ${filePath}:`, error.message);
      return false;
    }
  }

  deleteMultipleFiles(filePaths) {
    try {
      const results = [];
      
      for (const filePath of filePaths) {
        const deleted = this.deleteFile(filePath);
        results.push({ path: filePath, deleted });
      }
      
      return results;
    } catch (error) {
      throw new Error(`Failed to delete multiple files: ${error.message}`);
    }
  }

  getFileInfo(filePath) {
    try {
      const fullPath = path.join(process.cwd(), filePath);
      
      if (!fs.existsSync(fullPath)) {
        return null;
      }
      
      const stats = fs.statSync(fullPath);
      const ext = path.extname(filePath);
      const mimetype = this.getMimetypeFromExtension(ext);
      
      return {
        path: filePath,
        size: stats.size,
        mimetype,
        createdAt: stats.birthtime,
        modifiedAt: stats.mtime,
        type: this.getFileType(mimetype)
      };
    } catch (error) {
      throw new Error(`Failed to get file info: ${error.message}`);
    }
  }

  getMimetypeFromExtension(ext) {
    const mimetypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
      '.mpeg': 'video/mpeg',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.webm': 'video/webm'
    };
    
    return mimetypes[ext.toLowerCase()] || 'application/octet-stream';
  }

  cleanupOldFiles(daysOld = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const deletedFiles = [];
      
      const cleanDirectory = (dir) => {
        if (!fs.existsSync(dir)) return;
        
        const files = fs.readdirSync(dir);
        
        for (const file of files) {
          const filePath = path.join(dir, file);
          const stats = fs.statSync(filePath);
          
          if (stats.isDirectory()) {
            cleanDirectory(filePath);
          } else if (stats.birthtime < cutoffDate) {
            try {
              fs.unlinkSync(filePath);
              deletedFiles.push(filePath);
            } catch (error) {
              console.error(`Failed to delete old file ${filePath}:`, error.message);
            }
          }
        }
      };
      
      cleanDirectory(this.newsDir);
      cleanDirectory(this.advertisementDir);
      
      return {
        deletedCount: deletedFiles.length,
        deletedFiles
      };
    } catch (error) {
      throw new Error(`Failed to cleanup old files: ${error.message}`);
    }
  }

  getStorageStats() {
    try {
      const getDirectorySize = (dir) => {
        if (!fs.existsSync(dir)) return { size: 0, files: 0 };
        
        let totalSize = 0;
        let fileCount = 0;
        
        const files = fs.readdirSync(dir);
        
        for (const file of files) {
          const filePath = path.join(dir, file);
          const stats = fs.statSync(filePath);
          
          if (stats.isDirectory()) {
            const subDir = getDirectorySize(filePath);
            totalSize += subDir.size;
            fileCount += subDir.files;
          } else {
            totalSize += stats.size;
            fileCount++;
          }
        }
        
        return { size: totalSize, files: fileCount };
      };
      
      const newsImagesStats = getDirectorySize(this.newsImagesDir);
      const newsVideosStats = getDirectorySize(this.newsVideosDir);
      const adImagesStats = getDirectorySize(this.advertisementImagesDir);
      const adVideosStats = getDirectorySize(this.advertisementVideosDir);
      
      const totalSize = newsImagesStats.size + newsVideosStats.size + adImagesStats.size + adVideosStats.size;
      const totalFiles = newsImagesStats.files + newsVideosStats.files + adImagesStats.files + adVideosStats.files;
      
      return {
        news: {
          images: {
            size: newsImagesStats.size,
            files: newsImagesStats.files,
            sizeFormatted: this.formatFileSize(newsImagesStats.size)
          },
          videos: {
            size: newsVideosStats.size,
            files: newsVideosStats.files,
            sizeFormatted: this.formatFileSize(newsVideosStats.size)
          },
          total: {
            size: newsImagesStats.size + newsVideosStats.size,
            files: newsImagesStats.files + newsVideosStats.files,
            sizeFormatted: this.formatFileSize(newsImagesStats.size + newsVideosStats.size)
          }
        },
        advertisements: {
          images: {
            size: adImagesStats.size,
            files: adImagesStats.files,
            sizeFormatted: this.formatFileSize(adImagesStats.size)
          },
          videos: {
            size: adVideosStats.size,
            files: adVideosStats.files,
            sizeFormatted: this.formatFileSize(adVideosStats.size)
          },
          total: {
            size: adImagesStats.size + adVideosStats.size,
            files: adImagesStats.files + adVideosStats.files,
            sizeFormatted: this.formatFileSize(adImagesStats.size + adVideosStats.size)
          }
        },
        total: {
          size: totalSize,
          files: totalFiles,
          sizeFormatted: this.formatFileSize(totalSize)
        }
      };
    } catch (error) {
      throw new Error(`Failed to get storage stats: ${error.message}`);
    }
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  validateMediaArray(mediaArray) {
    try {
      if (!Array.isArray(mediaArray)) {
        return { isValid: false, error: 'Media must be an array' };
      }
      
      if (mediaArray.length > 10) {
        return { isValid: false, error: 'Maximum 10 media files allowed per news article' };
      }
      
      for (const media of mediaArray) {
        if (!media.url || !media.type) {
          return { isValid: false, error: 'Each media item must have url and type' };
        }
        
        if (!['image', 'video'].includes(media.type)) {
          return { isValid: false, error: 'Media type must be either image or video' };
        }
      }
      
      return { isValid: true };
    } catch (error) {
      return { isValid: false, error: error.message };
    }
  }

  generateThumbnail(imagePath) {
    try {
      return imagePath;
    } catch (error) {
      throw new Error(`Failed to generate thumbnail: ${error.message}`);
    }
  }

  /**
   * Verify that uploaded files actually exist on disk
   * @param {Array} uploadedFiles - Array of uploaded file objects
   * @returns {Object} Verification results
   */
  verifyUploadedFiles(uploadedFiles) {
    try {
      const results = {
        verified: [],
        missing: [],
        totalCount: uploadedFiles.length,
        verifiedCount: 0,
        missingCount: 0
      };

      for (const file of uploadedFiles) {
        let fullPath;
        
        if (file.actualPath) {
          // actualPath is already an absolute path
          fullPath = file.actualPath;
        } else if (file.url) {
          // Convert URL to absolute path
          const relativePath = file.url.startsWith('/') ? file.url.substring(1) : file.url;
          fullPath = path.join(process.cwd(), relativePath);
        } else {
          continue; // Skip if no path information
        }
        
        if (fs.existsSync(fullPath)) {
          const stats = fs.statSync(fullPath);
          results.verified.push({
            filename: file.filename,
            path: fullPath,
            size: stats.size,
            expectedSize: file.size,
            sizeMatch: stats.size === file.size
          });
          results.verifiedCount++;
        } else {
          results.missing.push({
            filename: file.filename,
            expectedPath: fullPath,
            url: file.url
          });
          results.missingCount++;
        }
      }

      console.log('File verification results:', {
        total: results.totalCount,
        verified: results.verifiedCount,
        missing: results.missingCount
      });

      return results;
    } catch (error) {
      throw new Error(`Failed to verify uploaded files: ${error.message}`);
    }
  }

  /**
   * Get comprehensive upload diagnostics
   * @returns {Object} Diagnostic information
   */
  getUploadDiagnostics() {
    try {
      const diagnostics = {
        directories: {},
        permissions: {},
        storage: this.getStorageStats(),
        timestamp: new Date().toISOString()
      };

      const dirs = [
        { name: 'uploads', path: this.uploadDir },
        { name: 'news', path: this.newsDir },
        { name: 'advertisements', path: this.advertisementDir },
        { name: 'news-images', path: this.newsImagesDir },
        { name: 'news-videos', path: this.newsVideosDir },
        { name: 'advertisement-images', path: this.advertisementImagesDir },
        { name: 'advertisement-videos', path: this.advertisementVideosDir }
      ];

      for (const dir of dirs) {
        diagnostics.directories[dir.name] = {
          exists: fs.existsSync(dir.path),
          path: dir.path,
          writable: false
        };

        if (diagnostics.directories[dir.name].exists) {
          try {
            const testFile = path.join(dir.path, '.diagnostic-test');
            fs.writeFileSync(testFile, 'test');
            fs.unlinkSync(testFile);
            diagnostics.directories[dir.name].writable = true;
          } catch (error) {
            diagnostics.directories[dir.name].writable = false;
            diagnostics.directories[dir.name].error = error.message;
          }
        }
      }

      return diagnostics;
    } catch (error) {
      throw new Error(`Failed to get upload diagnostics: ${error.message}`);
    }
  }
}

module.exports = new MediaService();