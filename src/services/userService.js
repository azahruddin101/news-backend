const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

class UserService {
  generateToken(id) {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE,
    });
  }

  async registerUser(userData) {
    const { name, email, password, role, phone, bio } = userData;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    if (role === 'ADMIN') {
      throw new Error('Admin registration is not allowed through this endpoint');
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'USER',
      phone,
      bio
    });

    const token = this.generateToken(user._id);

    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt
    };

    return { user: userResponse, token };
  }

  async loginUser(email, password) {
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      throw new Error('Invalid email or password');
    }

    if (user.isLocked) {
      throw new Error('Account is temporarily locked due to multiple failed login attempts');
    }

    if (user.status === 'disabled') {
      throw new Error('Your account has been disabled. Please contact support.');
    }

    if (user.status === 'pending') {
      throw new Error('Your account is pending approval. Please wait for admin approval.');
    }

    const isCorrectPassword = await user.correctPassword(password, user.password);
    
    if (!isCorrectPassword) {
      await user.incLoginAttempts();
      throw new Error('Invalid email or password');
    }

    if (user.loginAttempts > 0) {
      await user.updateOne({
        $unset: { loginAttempts: 1, lockUntil: 1 },
        $set: { lastLogin: new Date() }
      });
    } else {
      user.lastLogin = new Date();
      await user.save({ validateBeforeSave: false });
    }

    const token = this.generateToken(user._id);

    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      lastLogin: user.lastLogin
    };

    return { user: userResponse, token };
  }

  async getUserById(id) {
    const user = await User.findById(id);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async updateUserProfile(userId, updateData) {
    const allowedUpdates = ['name', 'phone', 'bio', 'profileImage'];
    const updates = {};
    
    Object.keys(updateData).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = updateData[key];
      }
    });

    const user = await User.findByIdAndUpdate(userId, updates, {
      new: true,
      runValidators: true
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId).select('+password');
    
    if (!user) {
      throw new Error('User not found');
    }

    const isCorrectPassword = await user.correctPassword(currentPassword, user.password);
    if (!isCorrectPassword) {
      throw new Error('Current password is incorrect');
    }

    user.password = newPassword;
    await user.save();

    return { message: 'Password changed successfully' };
  }

  async getPendingAccounts() {
    const pendingUsers = await User.find({ 
      status: 'pending',
      role: { $in: ['REPORTER', 'EDITOR', 'MODERATOR'] }
    }).select('-password').sort({ createdAt: -1 });

    return pendingUsers;
  }

  async approveAccount(adminId, userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.status !== 'pending') {
      throw new Error('User account is not pending approval');
    }

    user.status = 'active';
    user.approvedBy = adminId;
    user.approvedAt = new Date();
    user.statusChangeReason = 'Account approved by admin';
    await user.save();

    return user;
  }

  async rejectAccount(adminId, userId, reason) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.status !== 'pending') {
      throw new Error('User account is not pending approval');
    }

    await User.findByIdAndDelete(userId);
    
    return { message: 'Account rejected and removed', reason };
  }

  async disableAccount(adminId, userId, reason) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.role === 'ADMIN') {
      throw new Error('Cannot disable admin accounts');
    }

    user.status = 'disabled';
    user.disabledBy = adminId;
    user.disabledAt = new Date();
    user.statusChangeReason = reason || 'Account disabled by admin';
    await user.save();

    return user;
  }

  async enableAccount(adminId, userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.status !== 'disabled') {
      throw new Error('User account is not disabled');
    }

    user.status = 'active';
    user.disabledBy = undefined;
    user.disabledAt = undefined;
    user.statusChangeReason = 'Account re-enabled by admin';
    await user.save();

    return user;
  }

  async getAllUsers(page = 1, limit = 10, filters = {}) {
    const skip = (page - 1) * limit;
    const query = {};

    if (filters.role) {
      query.role = filters.role;
    }
    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.search) {
      query.$or = [
        { name: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('approvedBy', 'name email')
      .populate('disabledBy', 'name email');

    const total = await User.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    return {
      users,
      pagination: {
        currentPage: page,
        totalPages,
        totalUsers: total,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };
  }

  async createAdminAccount(adminData) {
    const existingAdmin = await User.findOne({ email: adminData.email });
    if (existingAdmin) {
      throw new Error('Admin with this email already exists');
    }

    const admin = await User.create({
      ...adminData,
      role: 'ADMIN',
      status: 'active'
    });

    return admin;
  }

  async deleteAccount(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.role === 'ADMIN') {
      throw new Error('Cannot delete admin accounts');
    }

    await User.findByIdAndDelete(userId);
    return { message: 'Account deleted successfully' };
  }

  async forgotPassword(email) {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new Error('No user found with that email address');
    }

    if (user.status === 'disabled') {
      throw new Error('Your account has been disabled. Please contact support.');
    }

    if (user.status === 'pending') {
      throw new Error('Your account is pending approval. Please wait for admin approval.');
    }

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    return {
      message: 'Password reset token generated successfully',
      resetToken,
      expiresIn: '15 minutes',
      instructions: 'Use this token with the reset password endpoint to change your password'
    };
  }

  async resetPassword(token, newPassword) {
    const crypto = require('crypto');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      throw new Error('Password reset token is invalid or has expired');
    }

    if (user.status === 'disabled') {
      throw new Error('Your account has been disabled. Please contact support.');
    }

    user.password = newPassword;
    user.clearPasswordResetToken();
    user.passwordChangedAt = Date.now();
    
    if (user.loginAttempts > 0) {
      user.loginAttempts = 0;
      user.lockUntil = undefined;
    }

    await user.save();

    return { message: 'Password reset successful. You can now login with your new password.' };
  }

  async verifyResetToken(token) {
    const crypto = require('crypto');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      throw new Error('Password reset token is invalid or has expired');
    }

    return {
      valid: true,
      email: user.email,
      expiresAt: new Date(user.passwordResetExpires),
      timeRemaining: Math.round((user.passwordResetExpires - Date.now()) / 1000 / 60) + ' minutes'
    };
  }
}

module.exports = new UserService();