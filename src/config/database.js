const mongoose = require('mongoose');
const { logger } = require('../utils/logger');

// Connection pool configuration based on environment
const getConnectionOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  
  return {
    // Connection Pool Settings
    maxPoolSize: parseInt(process.env.DB_MAX_POOL_SIZE) || (isProduction ? 20 : 5),
    minPoolSize: parseInt(process.env.DB_MIN_POOL_SIZE) || (isProduction ? 5 : 1),
    maxIdleTimeMS: parseInt(process.env.DB_MAX_IDLE_TIME_MS) || 30000, // 30 seconds
    
    // Connection Timeout Settings
    serverSelectionTimeoutMS: parseInt(process.env.DB_SERVER_SELECTION_TIMEOUT_MS) || 30000, // 30 seconds
    socketTimeoutMS: parseInt(process.env.DB_SOCKET_TIMEOUT_MS) || 45000, // 45 seconds
    connectTimeoutMS: parseInt(process.env.DB_CONNECT_TIMEOUT_MS) || 30000, // 30 seconds
    
    // Retry Configuration
    retryWrites: true,
    retryReads: true,
    
    // Other Settings
    heartbeatFrequencyMS: 10000, // 10 seconds - how often to check the connection
  };
};

// Connection event handlers
const setupConnectionEventHandlers = (connection) => {
  connection.on('connected', () => {
    logger.info('MongoDB connection established successfully');
  });

  connection.on('error', (error) => {
    logger.error('MongoDB connection error:', error);
  });

  connection.on('disconnected', () => {
    logger.warn('MongoDB connection lost');
  });

  connection.on('reconnected', () => {
    logger.info('MongoDB reconnected successfully');
  });

  connection.on('close', () => {
    logger.info('MongoDB connection closed');
  });

  // Connection pool events
  connection.on('connectionPoolCreated', () => {
    logger.info('MongoDB connection pool created');
  });

  connection.on('connectionPoolClosed', () => {
    logger.info('MongoDB connection pool closed');
  });

  connection.on('connectionCreated', (event) => {
    logger.debug(`MongoDB connection created. Connection ID: ${event.connectionId}`);
  });

  connection.on('connectionClosed', (event) => {
    logger.debug(`MongoDB connection closed. Connection ID: ${event.connectionId}`);
  });

  connection.on('connectionCheckOutStarted', () => {
    logger.debug('MongoDB connection check out started');
  });

  connection.on('connectionCheckedOut', (event) => {
    logger.debug(`MongoDB connection checked out. Connection ID: ${event.connectionId}`);
  });

  connection.on('connectionCheckedIn', (event) => {
    logger.debug(`MongoDB connection checked in. Connection ID: ${event.connectionId}`);
  });
};

// Get connection pool statistics
const getConnectionStats = () => {
  if (mongoose.connection.readyState === 1) {
    const db = mongoose.connection.db;
    const stats = {
      readyState: mongoose.connection.readyState,
      host: mongoose.connection.host,
      port: mongoose.connection.port,
      name: mongoose.connection.name,
      // Note: Detailed pool stats require MongoDB driver 4.x+
      collections: Object.keys(mongoose.connection.collections).length,
      models: Object.keys(mongoose.connection.models).length
    };
    return stats;
  }
  return null;
};

const connectDB = async () => {
  try {
    // Configure Mongoose buffer settings (for Mongoose 8.x)
    // mongoose.set('bufferCommands', false);
    // mongoose.set('bufferMaxEntries', 0);
    
    // Get connection options
    const options = getConnectionOptions();
    
    logger.info('Attempting to connect to MongoDB with connection pooling...', {
      maxPoolSize: options.maxPoolSize,
      minPoolSize: options.minPoolSize,
      environment: process.env.NODE_ENV
    });

    // Connect to MongoDB with pooling options
    const conn = await mongoose.connect(process.env.MONGODB_URI, options);

    // Setup event handlers
    setupConnectionEventHandlers(mongoose.connection);

    logger.info('MongoDB Connected Successfully', {
      host: conn.connection.host,
      port: conn.connection.port,
      database: conn.connection.name,
      maxPoolSize: options.maxPoolSize,
      minPoolSize: options.minPoolSize
    });

    // Log connection pool statistics periodically in development
    if (process.env.NODE_ENV === 'development') {
      setInterval(() => {
        const stats = getConnectionStats();
        if (stats) {
          logger.debug('MongoDB Connection Stats:', stats);
        }
      }, 60000); // Every minute
    }

    return conn;
  } catch (error) {
    logger.error('Error connecting to MongoDB:', {
      message: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
};

// Graceful shutdown handler
const gracefulShutdown = async () => {
  try {
    logger.info('Closing MongoDB connection...');
    await mongoose.connection.close();
    logger.info('MongoDB connection closed successfully');
  } catch (error) {
    logger.error('Error during MongoDB shutdown:', error);
  }
};

module.exports = {
  connectDB,
  gracefulShutdown,
  getConnectionStats
};