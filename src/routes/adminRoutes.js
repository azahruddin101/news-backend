const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const { authenticate, adminOnly } = require('../middleware/auth');
const { strictLimiter } = require('../middleware/rateLimiter');
const { 
  validate, 
  validateQuery, 
  adminActionSchema, 
  getUsersQuerySchema,
  createAdminSchema 
} = require('../validators/userValidation');

router.use(authenticate);
router.use(adminOnly);
router.use(strictLimiter);

router.get('/dashboard/stats', adminController.getDashboardStats);

router.get('/users', 
  validateQuery(getUsersQuerySchema), 
  adminController.getAllUsers
);

router.get('/users/pending', adminController.getPendingAccounts);

router.get('/users/:id', adminController.getUserById);

router.post('/users/:id/approve', adminController.approveAccount);

router.post('/users/:id/reject', 
  validate(adminActionSchema), 
  adminController.rejectAccount
);

router.post('/users/:id/disable', 
  validate(adminActionSchema), 
  adminController.disableAccount
);

router.post('/users/:id/enable', adminController.enableAccount);

router.delete('/users/:id', adminController.deleteUser);

router.post('/create-admin', 
  validate(createAdminSchema), 
  adminController.createAdmin
);

module.exports = router;