const winston = require('winston');
const path = require('path');

const logDir = path.join(process.cwd(), 'logs');

const { combine, timestamp, errors, json, printf, colorize } = winston.format;

const customFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  let log = `${timestamp} [${level}]: ${message}`;
  
  if (stack) {
    log += `\n${stack}`;
  }
  
  if (Object.keys(meta).length > 0) {
    log += `\n${JSON.stringify(meta, null, 2)}`;
  }
  
  return log;
});

const fileFormat = combine(
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  json()
);

const consoleFormat = combine(
  colorize(),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  customFormat
);

const createLogger = () => {
  const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: fileFormat,
    defaultMeta: { service: 'newsportal-api' },
    transports: [
      new winston.transports.File({
        filename: path.join(logDir, 'error.log'),
        level: 'error',
        maxsize: 10 * 1024 * 1024,
        maxFiles: 5,
        tailable: true
      }),
      new winston.transports.File({
        filename: path.join(logDir, 'combined.log'),
        maxsize: 10 * 1024 * 1024,
        maxFiles: 5,
        tailable: true
      })
    ],
    exceptionHandlers: [
      new winston.transports.File({
        filename: path.join(logDir, 'exceptions.log'),
        maxsize: 10 * 1024 * 1024,
        maxFiles: 5
      })
    ],
    rejectionHandlers: [
      new winston.transports.File({
        filename: path.join(logDir, 'rejections.log'),
        maxsize: 10 * 1024 * 1024,
        maxFiles: 5
      })
    ]
  });

  if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
      format: consoleFormat
    }));
  }

  return logger;
};

const logger = createLogger();

const newsLogger = {
  submission: (userId, newsData, result) => {
    logger.info('News submission', {
      action: 'news_submission',
      userId,
      newsId: result._id,
      title: newsData.title,
      category: newsData.category,
      status: result.status,
      accessType: result.accessType,
      submissionLocation: result.submissionLocation
    });
  },

  approval: (editorId, newsId, newsTitle) => {
    logger.info('News approved', {
      action: 'news_approval',
      editorId,
      newsId,
      title: newsTitle,
      timestamp: new Date().toISOString()
    });
  },

  rejection: (editorId, newsId, newsTitle, reason) => {
    logger.info('News rejected', {
      action: 'news_rejection',
      editorId,
      newsId,
      title: newsTitle,
      reason,
      timestamp: new Date().toISOString()
    });
  },

  view: (newsId, newsTitle, userInfo, userAgent, ip) => {
    logger.info('News viewed', {
      action: 'news_view',
      newsId,
      title: newsTitle,
      userId: userInfo?.id || 'anonymous',
      userSubscription: userInfo?.subscription || 'free',
      userAgent,
      ip,
      timestamp: new Date().toISOString()
    });
  },

  search: (query, userId, results) => {
    logger.info('News search', {
      action: 'news_search',
      query,
      userId: userId || 'anonymous',
      resultCount: results,
      timestamp: new Date().toISOString()
    });
  },

  premiumAccess: (userId, newsId, accessType) => {
    logger.info('Premium content accessed', {
      action: 'premium_access',
      userId,
      newsId,
      accessType,
      timestamp: new Date().toISOString()
    });
  },

  upload: (userId, fileInfo) => {
    logger.info('File uploaded', {
      action: 'file_upload',
      userId,
      filename: fileInfo.filename,
      originalname: fileInfo.originalname,
      size: fileInfo.size,
      type: fileInfo.type,
      timestamp: new Date().toISOString()
    });
  },

  error: (error, context = {}) => {
    logger.error('Application error', {
      error: error.message,
      stack: error.stack,
      ...context,
      timestamp: new Date().toISOString()
    });
  },

  security: (event, userId, details = {}) => {
    logger.warn('Security event', {
      action: 'security_event',
      event,
      userId: userId || 'anonymous',
      ...details,
      timestamp: new Date().toISOString()
    });
  },

  performance: (operation, duration, details = {}) => {
    logger.info('Performance metric', {
      action: 'performance',
      operation,
      duration: `${duration}ms`,
      ...details,
      timestamp: new Date().toISOString()
    });
  },

  audit: (action, userId, target, changes = {}) => {
    logger.info('Audit log', {
      action: 'audit',
      operation: action,
      userId,
      target,
      changes,
      timestamp: new Date().toISOString()
    });
  }
};

const httpLogger = winston.createLogger({
  level: 'info',
  format: combine(
    timestamp(),
    json()
  ),
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, 'http.log'),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
      tailable: true
    })
  ]
});

const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    httpLogger.info('HTTP Request', {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
      userId: req.user?.id || 'anonymous',
      timestamp: new Date().toISOString()
    });
    
    if (duration > 5000) {
      logger.warn('Slow request detected', {
        method: req.method,
        url: req.originalUrl,
        duration: `${duration}ms`,
        userId: req.user?.id || 'anonymous'
      });
    }
  });
  
  next();
};

const errorLogger = (error, req, res, next) => {
  logger.error('Request error', {
    error: error.message,
    stack: error.stack,
    method: req.method,
    url: req.originalUrl,
    body: req.body,
    userId: req.user?.id || 'anonymous',
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });
  
  next(error);
};

const sanitizeLogData = (data) => {
  const sanitized = { ...data };
  
  const sensitiveFields = ['password', 'token', 'secret', 'key', 'authorization'];
  
  const sanitizeObject = (obj) => {
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
          obj[key] = '[REDACTED]';
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
          sanitizeObject(obj[key]);
        }
      }
    }
  };
  
  if (typeof sanitized === 'object' && sanitized !== null) {
    sanitizeObject(sanitized);
  }
  
  return sanitized;
};

const createLogDirectory = () => {
  const fs = require('fs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
};

createLogDirectory();

module.exports = {
  logger,
  newsLogger,
  httpLogger,
  requestLogger,
  errorLogger,
  sanitizeLogData
};