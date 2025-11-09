const express = require('express');
const router = express.Router();
const paymentsController = require('../controllers/paymentsController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// Get all payments
router.get('/',
  authenticateToken,
  paymentsController.getAllPayments
);

// Record manual payment (admin va teacher)
router.post('/',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  paymentsController.recordPayment
);

// Payment webhooks (public - no auth)
router.post('/webhook/click',
  paymentsController.clickWebhook
);

router.post('/webhook/payme',
  paymentsController.paymeWebhook
);

module.exports = router;
