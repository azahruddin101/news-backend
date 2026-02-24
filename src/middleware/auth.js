const jwt = require('jsonwebtoken');
const { promisify } = require('util');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.headers['x-auth-token']) {
      token = req.headers['x-auth-token'];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'You are not logged in. Please log in to access this resource.'
      });
    }

    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.'
      });
    }

    if (currentUser.status === 'disabled') {
      return res.status(401).json({
        success: false,
        message: 'Your account has been disabled. Please contact support.'
      });
    }

    if (currentUser.status === 'pending') {
      return res.status(401).json({
        success: false,
        message: 'Your account is pending approval. Please wait for admin approval.'
      });
    }

    if (currentUser.isLocked) {
      return res.status(401).json({
        success: false,
        message: 'Your account is temporarily locked due to multiple failed login attempts.'
      });
    }

    if (currentUser.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({
        success: false,
        message: 'User recently changed password. Please log in again.'
      });
    }

    req.user = currentUser;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Please log in again.'
      });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your token has expired. Please log in again.'
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'Something went wrong during authentication.'
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }
    console.log('User role:', req.user.role);

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.'
      });
    }

    next();
  };
};

const checkAccountStatus = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }

  if (!req.user.isActive) {
    return res.status(403).json({
      success: false,
      message: 'Your account is not active. Please contact support.'
    });
  }

  next();
};

const optionalAuth = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.headers['x-auth-token']) {
      token = req.headers['x-auth-token'];
    }

    if (token) {
      try {
        const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
        const currentUser = await User.findById(decoded.id);
        
        if (currentUser && currentUser.isActive && !currentUser.changedPasswordAfter(decoded.iat)) {
          req.user = currentUser;
        }
      } catch (error) {
        // Token is invalid or expired, but we continue without authentication
      }
    }

    next();
  } catch (error) {
    next();
  }
};

const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.'
    });
  }
  next();
};

const canManageAccounts = (req, res, next) => {
  if (!req.user || !['ADMIN', 'MODERATOR'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Moderator privileges required.'
    });
  }
  next();
};

const checkSelfOrAdmin = (req, res, next) => {
  const targetUserId = req.params.id || req.params.userId;
  
  if (req.user._id.toString() === targetUserId || req.user.role === 'ADMIN') {
    return next();
  }
  
  return res.status(403).json({
    success: false,
    message: 'You can only access your own data or you need admin privileges.'
  });
};

module.exports = {
  authenticate,
  authorize,
  checkAccountStatus,
  optionalAuth,
  adminOnly,
  canManageAccounts,
  checkSelfOrAdmin
};