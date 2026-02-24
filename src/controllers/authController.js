const userService = require('../services/userService');

const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  res.status(statusCode).json({
    success: true,
    message,
    data: {
      user: user.user,
      token: user.token
    }
  });
};

const register = async (req, res) => {
  try {
    const result = await userService.registerUser(req.body);
    
    let message = 'Registration successful';
    if (result.user.status === 'pending') {
      message = 'Registration successful. Your account is pending approval from an administrator.';
    }
    
    sendTokenResponse(result, 201, res, message);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await userService.loginUser(email, password);
    
    sendTokenResponse(result, 200, res, 'Login successful');
  } catch (error) {
    res.status(401).json({
      success: false,
      message: error.message
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await userService.getUserById(req.user._id);
    
    res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          phone: user.phone,
          bio: user.bio,
          profileImage: user.profileImage,
          lastLogin: user.lastLogin,
          emailVerified: user.emailVerified,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const user = await userService.updateUserProfile(req.user._id, req.body);
    
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          bio: user.bio,
          profileImage: user.profileImage,
          updatedAt: user.updatedAt
        }
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await userService.changePassword(req.user._id, currentPassword, newPassword);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

const getMe = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'User data retrieved successfully',
      data: {
        user: {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
          status: req.user.status,
          phone: req.user.phone,
          bio: req.user.bio,
          profileImage: req.user.profileImage,
          lastLogin: req.user.lastLogin,
          emailVerified: req.user.emailVerified,
          createdAt: req.user.createdAt
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const result = await userService.deleteAccount(req.user._id);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const result = await userService.forgotPassword(email);
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        resetToken: result.resetToken,
        expiresIn: result.expiresIn,
        instructions: result.instructions
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    const result = await userService.resetPassword(token, newPassword);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const verifyResetToken = async (req, res) => {
  try {
    const { token } = req.body;
    const result = await userService.verifyResetToken(token);
    
    res.status(200).json({
      success: true,
      message: 'Reset token is valid',
      data: result
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword,
  getMe,
  deleteAccount,
  forgotPassword,
  resetPassword,
  verifyResetToken
};