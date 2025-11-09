const express = require('express');
const router = express.Router();
const lessonsController = require('../controllers/lessonsController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

// Create lesson plan (admin va teacher)
router.post('/plans',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  lessonsController.lessonPlanValidation,
  validate,
  lessonsController.createLessonPlan
);

// Get lesson plan
router.get('/plans/:group_id/:year/:month',
  authenticateToken,
  lessonsController.getLessonPlan
);

// Mark single attendance (teacher)
router.post('/attendance',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  lessonsController.attendanceValidation,
  validate,
  lessonsController.markAttendance
);

// Bulk mark attendance
router.post('/attendance/bulk',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  lessonsController.bulkMarkAttendance
);

// Get attendance
router.get('/attendance/:group_id/:year/:month',
  authenticateToken,
  lessonsController.getAttendance
);

module.exports = router;
