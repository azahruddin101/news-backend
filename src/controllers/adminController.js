const userService = require('../services/userService');

const getPendingAccounts = async (req, res) => {
  try {
    const pendingUsers = await userService.getPendingAccounts();
    
    res.status(200).json({
      success: true,
      message: 'Pending accounts retrieved successfully',
      data: {
        users: pendingUsers,
        count: pendingUsers.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const approveAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user._id;
    
    const user = await userService.approveAccount(adminId, id);
    
    res.status(200).json({
      success: true,
      message: 'Account approved successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          approvedAt: user.approvedAt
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

const rejectAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user._id;
    
    const result = await userService.rejectAccount(adminId, id, reason);
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        reason: result.reason
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const disableAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user._id;
    
    const user = await userService.disableAccount(adminId, id, reason);
    
    res.status(200).json({
      success: true,
      message: 'Account disabled successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          disabledAt: user.disabledAt,
          statusChangeReason: user.statusChangeReason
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

const enableAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user._id;
    
    const user = await userService.enableAccount(adminId, id);
    
    res.status(200).json({
      success: true,
      message: 'Account enabled successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status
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

const getAllUsers = async (req, res) => {
  try {
    const { page, limit, role, status, search } = req.query;
    const filters = { role, status, search };
    
    const result = await userService.getAllUsers(
      parseInt(page) || 1,
      parseInt(limit) || 10,
      filters
    );
    
    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await userService.getUserById(id);
    
    const userResponse = {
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
      loginAttempts: user.loginAttempts,
      isLocked: user.isLocked,
      approvedBy: user.approvedBy,
      approvedAt: user.approvedAt,
      disabledBy: user.disabledBy,
      disabledAt: user.disabledAt,
      statusChangeReason: user.statusChangeReason,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
    
    res.status(200).json({
      success: true,
      message: 'User retrieved successfully',
      data: {
        user: userResponse
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }
    
    const result = await userService.deleteAccount(id);
    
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

const getDashboardStats = async (req, res) => {
  try {
    const stats = await Promise.all([
      userService.getAllUsers(1, 1, { status: 'active' }),
      userService.getAllUsers(1, 1, { status: 'pending' }),
      userService.getAllUsers(1, 1, { status: 'disabled' }),
      userService.getAllUsers(1, 1, { role: 'USER' }),
      userService.getAllUsers(1, 1, { role: 'REPORTER' }),
      userService.getAllUsers(1, 1, { role: 'EDITOR' }),
      userService.getAllUsers(1, 1, { role: 'MODERATOR' }),
      userService.getAllUsers(1, 1, { role: 'ADMIN' })
    ]);

    res.status(200).json({
      success: true,
      message: 'Dashboard stats retrieved successfully',
      data: {
        stats: {
          totalUsers: stats[0].pagination.totalUsers,
          activeUsers: stats[0].pagination.totalUsers,
          pendingUsers: stats[1].pagination.totalUsers,
          disabledUsers: stats[2].pagination.totalUsers,
          usersByRole: {
            USER: stats[3].pagination.totalUsers,
            REPORTER: stats[4].pagination.totalUsers,
            EDITOR: stats[5].pagination.totalUsers,
            MODERATOR: stats[6].pagination.totalUsers,
            ADMIN: stats[7].pagination.totalUsers
          }
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const createAdmin = async (req, res) => {
  try {
    const adminData = req.body;
    const admin = await userService.createAdminAccount(adminData);
    
    res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      data: {
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          status: admin.status,
          createdAt: admin.createdAt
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

module.exports = {
  getPendingAccounts,
  approveAccount,
  rejectAccount,
  disableAccount,
  enableAccount,
  getAllUsers,
  getUserById,
  deleteUser,
  getDashboardStats,
  createAdmin
};