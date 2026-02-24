require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const { connectDB, gracefulShutdown, getConnectionStats } = require("./src/config/database");
const authRoutes = require("./src/routes/authRoutes");
const adminRoutes = require("./src/routes/adminRoutes");
const newsRoutes = require("./src/routes/newsRoutes");
const categoryRoutes = require("./src/routes/categoryRoutes");
const aiRoutes = require("./src/routes/aiRoutes");
const roleStatsRoutes = require("./src/routes/roleStatsRoutes");
const locationRoutes = require("./src/routes/locationRoutes");
const subscriptionRoutes = require("./src/routes/subscriptionRoutes");
const adRoutes = require("./src/routes/adRoutes");
const factCheckRoutes = require("./src/routes/factCheckRoutes");
const newsletterRoutes = require("./src/routes/newsletterRoutes");
const dynamicContentRoutes = require("./src/routes/dynamicContentRoutes");
const { generalLimiter } = require("./src/middleware/rateLimiter");
const { requestLogger, errorLogger } = require("./src/utils/logger");
const swaggerUi = require("swagger-ui-express");
// Use the fully modular swagger configuration
const swaggerSpecs = require('./src/config/swagger-modular');
const cronManager = require('./src/utils/cronManager');

const app = express();

// Connect to database
connectDB();

// Initialize Cron Manager
cronManager.startAllJobs()
  .then(() => {
    console.log('✅ Cron jobs initialized successfully');
  })
  .catch((error) => {
    console.error('❌ Failed to initialize Cron jobs:', error.message);
  });

// app.use(helmet());

// Trust proxy headers for proper client IP detection when behind reverse proxy/load balancer
app.set('trust proxy', true);

// CORS configuration - allow all origins for universal deployment
app.use(cors({
  origin: true,
  credentials: true,
  optionsSuccessStatus: 200
}));
app.use(morgan("combined"));
app.use(requestLogger);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(generalLimiter);

app.get("/", (req, res) => {
  res.json({
    message: "News Portal API is running!",
    version: "1.0.0",
  });
});

// Health check endpoints
app.use("/api/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Database health check endpoint
app.use("/api/health/database", (req, res) => {
  try {
    const stats = getConnectionStats();

    if (!stats) {
      return res.status(503).json({
        success: false,
        message: "Database connection is not available",
        error: "DATABASE_UNAVAILABLE"
      });
    }

    // Map readyState to human-readable status
    const statusMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    res.status(200).json({
      success: true,
      message: "Database connection is healthy",
      data: {
        status: statusMap[stats.readyState] || 'unknown',
        readyState: stats.readyState,
        host: stats.host,
        port: stats.port,
        database: stats.name,
        collections: stats.collections,
        models: stats.models,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: "Error checking database health",
      error: "DATABASE_CHECK_FAILED",
      details: error.message
    });
  }
});

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpecs, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "News Portal API Documentation",
  })
);

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/news", newsRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/stats", roleStatsRoutes);
app.use("/api/location", locationRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/ads", adRoutes);

app.use("/api/fact-check", factCheckRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/dynamic-content", dynamicContentRoutes);

app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorLogger);
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: "Something went wrong!",
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`API Documentation: http://localhost:${PORT}/api-docs`);
}).on('error', (err) => {
  console.error(`Error starting server: ${err.message}`);
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Try a different port.`);
  }
  process.exit(1);
});


// Graceful shutdown handler
const gracefulShutdownHandler = async (signal) => {
  console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);

  try {
    // Stop all cron jobs
    cronManager.stopAllJobs();
    console.log('✅ Cron jobs stopped');

    // Close MongoDB connections
    await gracefulShutdown();
    console.log('✅ Database connections closed');

    console.log('👋 Server shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error.message);
    process.exit(1);
  }
};

// Global error handlers for uncaught exceptions and unhandled promise rejections
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  gracefulShutdownHandler('UNCAUGHT_EXCEPTION');
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection:', reason);
  gracefulShutdownHandler('UNHANDLED_REJECTION');
});

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdownHandler('SIGTERM'));
process.on('SIGINT', () => gracefulShutdownHandler('SIGINT'));