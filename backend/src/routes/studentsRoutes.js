const express = require('express');
const router = express.Router();
const studentsController = require('../controllers/studentsController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

// Get all students
router.get('/',
  authenticateToken,
  studentsController.getAllStudents
);

// Get single student
router.get('/:id',
  authenticateToken,
  studentsController.getStudent
);

// Create student (admin va teacher)
router.post('/',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  studentsController.studentValidation,
  validate,
  studentsController.createStudent
);

// Update student
router.put('/:id',
  authenticateToken,
  authorizeRole('admin', 'teacher'),
  studentsController.updateStudent
);

// Delete student (faqat admin)
router.delete('/:id',
  authenticateToken,
  authorizeRole('admin'),
  studentsController.deleteStudent
);

module.exports = router;
