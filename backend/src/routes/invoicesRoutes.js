const express = require('express');
const router = express.Router();
const invoicesController = require('../controllers/invoicesController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// Get all invoices
router.get('/',
  authenticateToken,
  invoicesController.getAllInvoices
);

// Get single invoice
router.get('/:id',
  authenticateToken,
  invoicesController.getInvoice
);

// Get overdue invoices (admin va teacher)
router.get('/status/overdue',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  invoicesController.getOverdueInvoices
);

// Create manual invoice (admin)
router.post('/',
  authenticateToken,
  authorizeRole('admin'),
  invoicesController.createInvoice
);

// Update invoice status (admin va teacher)
router.put('/:id/status',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  invoicesController.updateInvoiceStatus
);

// Generate payment link
router.post('/:id/payment-link',
  authenticateToken,
  invoicesController.generatePaymentLink
);

module.exports = router;
