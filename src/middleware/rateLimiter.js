const rateLimit = require('express-rate-limit');

const createRateLimiter = (windowMs, max, message) => {
  // Skip limiting in development
  if (process.env.NODE_ENV === 'development') {
    return (req, res, next) => next(); // no-op middleware
  }

  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

const loginLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts
  'Too many login attempts from this IP, please try again after 15 minutes.'
);

const registerLimiter = createRateLimiter(
  60 * 60 * 1000, // 1 hour
  3, // 3 attempts
  'Too many registration attempts from this IP, please try again after an hour.'
);

const generalLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests
  'Too many requests from this IP, please try again later.'
);

const strictLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  10, // 10 requests
  'Too many requests from this IP, please try again later.'
);

const adsLimiter = createRateLimiter(
  1 * 60 * 1000, // 1 minute
  30, // 30 requests per minute
  'Too many ad requests from this IP, please try again later.'
);

module.exports = {
  loginLimiter,
  registerLimiter,
  generalLimiter,
  strictLimiter,
  adsLimiter
};