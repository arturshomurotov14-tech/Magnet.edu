const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// Get dashboard stats (admin va teacher)
router.get('/stats',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  dashboardController.getStats
);

// Get monthly report
router.get('/reports/:year/:month',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  dashboardController.getMonthlyReport
);

// Export CSV
router.get('/export/csv',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  dashboardController.exportCSV
);

// Export PDF
router.get('/export/pdf',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  dashboardController.exportPDF
);

module.exports = router;
