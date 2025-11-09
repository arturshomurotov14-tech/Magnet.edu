const express = require('express');
const router = express.Router();
const smsService = require('../services/smsService');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// Get SMS logs (admin va teacher)
router.get('/logs',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  async (req, res) => {
    try {
      const { status, from_date, to_date } = req.query;
      
      const logs = await smsService.getSMSLogs({
        status,
        from_date,
        to_date
      });

      res.json({ logs });
    } catch (error) {
      console.error('Get SMS logs error:', error);
      res.status(500).json({ error: 'Server xatosi' });
    }
  }
);

// Send manual SMS (admin)
router.post('/send',
  authenticateToken,
  authorizeRole('admin'),
  async (req, res) => {
    try {
      const { phone, message, invoice_id } = req.body;

      if (!phone || !message) {
        return res.status(400).json({ error: 'phone va message talab qilinadi' });
      }

      const result = await smsService.sendSMS(phone, message, invoice_id);

      if (result.success) {
        res.json({
          message: 'SMS muvaffaqiyatli yuborildi',
          log: result.log
        });
      } else {
        res.status(500).json({
          error: 'SMS yuborishda xatolik',
          details: result.error
        });
      }
    } catch (error) {
      console.error('Send SMS error:', error);
      res.status(500).json({ error: 'Server xatosi' });
    }
  }
);

module.exports = router;
