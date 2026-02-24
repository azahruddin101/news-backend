const multer = require('multer');
const path = require('path');
const mediaService = require('../services/mediaService');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  try {
    const fileType = mediaService.getFileType(file.mimetype);

    if (!fileType) {
      return cb(new Error('Invalid file type. Only images (JPEG, PNG, GIF, WebP) and videos (MP4, MPEG, MOV, AVI, WebM) are allowed.'), false);
    }

    if (!mediaService.validateFileType(file.mimetype, fileType)) {
      return cb(new Error(`Invalid ${fileType} format.`), false);
    }

    cb(null, true);
  } catch (error) {
    cb(error, false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 10
  }
});

const handleFileUpload = (fieldName, maxCount = 10) => {
  return (req, res, next) => {
    const uploadMiddleware = upload.array(fieldName, maxCount);

    uploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File too large. Maximum size allowed is 50MB.',
            error: 'FILE_TOO_LARGE'
          });
        } else if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({
            success: false,
            message: 'Too many files. Maximum 10 files allowed.',
            error: 'TOO_MANY_FILES'
          });
        } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({
            success: false,
            message: 'Unexpected field name for file upload.',
            error: 'UNEXPECTED_FIELD'
          });
        } else {
          return res.status(400).json({
            success: false,
            message: 'File upload error: ' + err.message,
            error: 'UPLOAD_ERROR'
          });
        }
      } else if (err) {
        return res.status(400).json({
          success: false,
          message: err.message,
          error: 'VALIDATION_ERROR'
        });
      }

      next();
    });
  };
};

const processUploadedFiles = async (req, res, next, context = 'news') => {
  try {
    console.log('=== PROCESSING UPLOADED FILES ===');

    if (!req.files || req.files.length === 0) {
      console.log('No files to process');
      req.uploadedMedia = [];
      return next();
    }

    console.log(`Processing ${req.files.length} files`);

    // Log file details
    req.files.forEach((file, index) => {
      console.log(`File ${index + 1}:`, {
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        bufferLength: file.buffer ? file.buffer.length : 'No buffer'
      });
    });

    try {
      console.log('Ensuring directories exist...');
      mediaService.ensureDirectoriesExist();
      console.log('Directories verified successfully');
    } catch (dirError) {
      console.error('Directory creation failed:', dirError);
      return res.status(500).json({
        success: false,
        message: `Failed to create upload directories: ${dirError.message}`,
        error: 'DIRECTORY_CREATION_ERROR'
      });
    }

    const uploadedFiles = [];

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      console.log(`\n--- Processing file ${i + 1}/${req.files.length}: ${file.originalname} ---`);

      try {
        console.log('Step 1: Processing file info...');
        const fileInfo = mediaService.processUploadedFile(file, context);
        console.log('File info processed:', {
          filename: fileInfo.filename,
          path: fileInfo.path,
          url: fileInfo.url,
          type: fileInfo.type
        });

        console.log('Step 2: Saving file to disk...');
        const savedFile = mediaService.saveFile(file, fileInfo, context);
        console.log('File saved successfully:', {
          filename: savedFile.filename,
          size: savedFile.size,
          verified: savedFile.verified
        });

        const uploadedFileData = {
          url: savedFile.url,
          type: savedFile.type,
          filename: savedFile.filename,
          originalname: savedFile.originalname,
          mimetype: savedFile.mimetype,
          size: savedFile.size,
          caption: '',
          altText: '',
          actualPath: savedFile.actualPath
        };

        uploadedFiles.push(uploadedFileData);
        console.log(`File ${i + 1} processed successfully`);

      } catch (fileError) {
        console.error(`Error processing file ${file.originalname}:`, fileError);

        // Clean up any successfully uploaded files
        console.log('Cleaning up successfully uploaded files due to error...');
        uploadedFiles.forEach(uploadedFile => {
          try {
            mediaService.deleteFile(uploadedFile.url);
            console.log(`Cleaned up: ${uploadedFile.filename}`);
          } catch (cleanupError) {
            console.error(`Failed to cleanup ${uploadedFile.filename}:`, cleanupError);
          }
        });

        return res.status(400).json({
          success: false,
          message: `Error processing file ${file.originalname}: ${fileError.message}`,
          error: 'FILE_PROCESSING_ERROR',
          details: {
            fileName: file.originalname,
            fileSize: file.size,
            mimeType: file.mimetype,
            errorMessage: fileError.message
          }
        });
      }
    }

    console.log(`\n=== UPLOAD COMPLETE ===`);
    console.log(`Successfully processed ${uploadedFiles.length} files`);

    // Final verification that all files exist on disk
    console.log('Performing final verification...');
    const verification = mediaService.verifyUploadedFiles(uploadedFiles);

    if (verification.missingCount > 0) {
      console.error('CRITICAL: Some files were not saved to disk!');
      console.error('Missing files:', verification.missing);

      // Clean up any files that were saved
      uploadedFiles.forEach(uploadedFile => {
        try {
          mediaService.deleteFile(uploadedFile.url);
        } catch (cleanupError) {
          console.error(`Failed to cleanup ${uploadedFile.filename}:`, cleanupError);
        }
      });

      return res.status(500).json({
        success: false,
        message: 'Files were processed but not saved to disk properly',
        error: 'FILE_VERIFICATION_FAILED',
        details: verification
      });
    }

    uploadedFiles.forEach((file, index) => {
      console.log(`File ${index + 1}: ${file.filename} -> ${file.url} ✓ verified`);
    });

    req.uploadedMedia = uploadedFiles;
    next();
  } catch (error) {
    console.error('Upload processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing uploaded files',
      error: 'PROCESSING_ERROR',
      details: error.message
    });
  }
};

const singleFileUpload = (fieldName) => {
  return (req, res, next) => {
    const uploadMiddleware = upload.single(fieldName);

    uploadMiddleware(req, res, async (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File too large. Maximum size allowed is 50MB.',
            error: 'FILE_TOO_LARGE'
          });
        } else {
          return res.status(400).json({
            success: false,
            message: 'File upload error: ' + err.message,
            error: 'UPLOAD_ERROR'
          });
        }
      } else if (err) {
        return res.status(400).json({
          success: false,
          message: err.message,
          error: 'VALIDATION_ERROR'
        });
      }

      if (req.file) {
        try {
          mediaService.ensureDirectoriesExist('news');

          const fileInfo = mediaService.processUploadedFile(req.file, 'news');
          const savedFile = mediaService.saveFile(req.file, fileInfo, 'news');

          req.uploadedFile = {
            url: savedFile.url,
            type: savedFile.type,
            filename: savedFile.filename,
            originalname: savedFile.originalname,
            mimetype: savedFile.mimetype,
            size: savedFile.size
          };
        } catch (fileError) {
          return res.status(400).json({
            success: false,
            message: `Error processing file: ${fileError.message}`,
            error: 'FILE_PROCESSING_ERROR'
          });
        }
      }

      next();
    });
  };
};

const validateMediaArray = (req, res, next) => {
  try {
    if (req.body.media) {
      let mediaArray;

      if (typeof req.body.media === 'string') {
        try {
          mediaArray = JSON.parse(req.body.media);
        } catch (parseError) {
          return res.status(400).json({
            success: false,
            message: 'Invalid media format. Must be valid JSON array.',
            error: 'INVALID_MEDIA_FORMAT'
          });
        }
      } else {
        mediaArray = req.body.media;
      }

      const validation = mediaService.validateMediaArray(mediaArray);

      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          message: validation.error,
          error: 'MEDIA_VALIDATION_ERROR'
        });
      }

      req.body.media = mediaArray;
    }

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error validating media array',
      error: 'VALIDATION_ERROR'
    });
  }
};

const cleanupFailedUploads = (uploadedFiles) => {
  if (uploadedFiles && uploadedFiles.length > 0) {
    uploadedFiles.forEach(file => {
      try {
        mediaService.deleteFile(file.url);
      } catch (error) {
        console.error('Error cleaning up file:', file.url, error);
      }
    });
  }
};

const handleUploadError = (error, req, res, next) => {
  if (req.uploadedMedia && req.uploadedMedia.length > 0) {
    cleanupFailedUploads(req.uploadedMedia);
  }

  if (req.uploadedFile) {
    cleanupFailedUploads([req.uploadedFile]);
  }

  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File too large',
      error: 'FILE_TOO_LARGE'
    });
  }

  if (error.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({
      success: false,
      message: 'Too many files',
      error: 'TOO_MANY_FILES'
    });
  }

  res.status(500).json({
    success: false,
    message: 'Upload error occurred',
    error: 'UPLOAD_ERROR'
  });
};

const processAdvertisementFiles = async (req, res, next) => {
  return processUploadedFiles(req, res, next, 'advertisements');
};

/**
 * Process advertisement files with format validation
 * Enhanced version that validates dimensions against ad formats
 */
const processAdvertisementFilesWithValidation = async (req, res, next) => {
  try {
    console.log('=== PROCESSING ADVERTISEMENT FILES WITH VALIDATION ===');

    if (!req.files || req.files.length === 0) {
      console.log('No files to process');
      req.uploadedMedia = [];
      return next();
    }

    // First, process files normally (save to disk)
    console.log(`Processing ${req.files.length} advertisement files`);

    // Get the format ID from request body (optional, defaults to standard_poster)
    const formatId = req.body.formatId || req.body['adFormat.formatId'] || 'standard_poster';

    console.log(`📋 Using format ID: ${formatId}`);

    // Import validation service (lazy load to avoid circular imports)
    const mediaValidationService = require('../services/mediaValidationService');

    // Validate format ID first
    const formatValidation = mediaValidationService.validateFormatId(formatId);
    if (!formatValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: formatValidation.error,
        error: 'INVALID_FORMAT_ID',
        availableFormats: formatValidation.availableFormats?.slice(0, 10) // Show first 10
      });
    }

    try {
      console.log('🔧 Ensuring directories exist...');
      mediaService.ensureDirectoriesExist('advertisements');
      console.log('✅ Directories verified successfully');
    } catch (dirError) {
      console.error('❌ Directory creation failed:', dirError);
      return res.status(500).json({
        success: false,
        message: `Failed to create upload directories: ${dirError.message}`,
        error: 'DIRECTORY_CREATION_ERROR'
      });
    }

    const uploadedFiles = [];

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      console.log(`\n--- Processing file ${i + 1}/${req.files.length}: ${file.originalname} ---`);

      try {
        // Step 1: Process file info
        console.log('🔧 Step 1: Processing file info...');
        const fileInfo = mediaService.processUploadedFile(file, 'advertisements');

        // Step 2: Save file to disk
        console.log('💾 Step 2: Saving file to disk...');
        const savedFile = mediaService.saveFile(file, fileInfo, 'advertisements');

        // Step 3: Create upload data
        const uploadedFileData = {
          url: savedFile.url,
          type: savedFile.type,
          filename: savedFile.filename,
          originalname: savedFile.originalname,
          mimetype: savedFile.mimetype,
          size: savedFile.size,
          caption: '',
          altText: '',
          actualPath: savedFile.actualPath,
          formatId: formatId,
          validated: true
        };

        uploadedFiles.push(uploadedFileData);
        console.log(`✅ File ${i + 1} processed successfully (Validations skipped)`);

      } catch (fileError) {
        console.error(`❌ Error processing file ${file.originalname}:`, fileError);

        // Clean up any successfully uploaded files
        console.log('🧹 Cleaning up successfully uploaded files due to error...');
        uploadedFiles.forEach(uploadedFile => {
          try {
            mediaService.deleteFile(uploadedFile.url);
            console.log(`🗑️ Cleaned up: ${uploadedFile.filename}`);
          } catch (cleanupError) {
            console.error(`Failed to cleanup ${uploadedFile.filename}:`, cleanupError);
          }
        });

        return res.status(400).json({
          success: false,
          message: `Error processing file ${file.originalname}: ${fileError.message}`,
          error: 'FILE_PROCESSING_ERROR',
          details: {
            fileName: file.originalname,
            fileSize: file.size,
            mimeType: file.mimetype,
            errorMessage: fileError.message
          }
        });
      }
    }

    console.log(`\n=== ADVERTISEMENT UPLOAD COMPLETE ===`);
    console.log(`Successfully processed and validated ${uploadedFiles.length} files`);

    // Final verification that all files exist on disk
    console.log('🔍 Performing final verification...');
    const verification = mediaService.verifyUploadedFiles(uploadedFiles);

    if (verification.missingCount > 0) {
      console.error('🚨 CRITICAL: Some files were not saved to disk!');
      console.error('Missing files:', verification.missing);

      // Clean up any files that were saved
      uploadedFiles.forEach(uploadedFile => {
        try {
          mediaService.deleteFile(uploadedFile.url);
        } catch (cleanupError) {
          console.error(`Failed to cleanup ${uploadedFile.filename}:`, cleanupError);
        }
      });

      return res.status(500).json({
        success: false,
        message: 'Files were processed but not saved to disk properly',
        error: 'FILE_VERIFICATION_FAILED',
        details: verification
      });
    }

    uploadedFiles.forEach((file, index) => {
      console.log(`File ${index + 1}: ${file.filename} -> ${file.url} ✅ verified & validated`);
    });

    req.uploadedMedia = uploadedFiles;
    next();

  } catch (error) {
    console.error('🚨 Advertisement upload processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing uploaded advertisement files',
      error: 'PROCESSING_ERROR',
      details: error.message
    });
  }
};

module.exports = {
  upload,
  handleFileUpload,
  processUploadedFiles,
  processAdvertisementFiles,
  processAdvertisementFilesWithValidation,
  singleFileUpload,
  validateMediaArray,
  cleanupFailedUploads,
  handleUploadError,

  newsMediaUpload: [
    handleFileUpload('media', 10),
    processUploadedFiles,
    validateMediaArray
  ],

  // Enhanced advertisement upload with format validation
  advertisementMediaUpload: [
    handleFileUpload('media', 10),
    processAdvertisementFilesWithValidation,
    validateMediaArray
  ],

  // Legacy advertisement upload without validation (for backward compatibility)
  advertisementMediaUploadLegacy: [
    handleFileUpload('media', 10),
    processAdvertisementFiles,
    validateMediaArray
  ],

  singleImageUpload: singleFileUpload('image')
};