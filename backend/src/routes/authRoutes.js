const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimiter');

// Public routes
router.post('/login', 
  authLimiter,
  authController.loginValidation,
  validate,
  authController.login
);

// Protected routes
router.get('/me', 
  authenticateToken,
  authController.getCurrentUser
);

router.post('/register',
  authenticateToken,
  authController.registerValidation,
  validate,
  authController.register
);

router.post('/change-password',
  authenticateToken,
  authController.changePassword
);

module.exports = router;
