const express = require('express');
const router = express.Router();
const groupsController = require('../controllers/groupsController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

// Barcha guruhlarni ko'rish (hamma foydalanuvchilar)
router.get('/', 
  authenticateToken,
  groupsController.getAllGroups
);

// Bitta guruhni ko'rish
router.get('/:id',
  authenticateToken,
  groupsController.getGroup
);

// Guruh yaratish (faqat admin)
router.post('/',
  authenticateToken,
  authorizeRole('admin'),
  groupsController.groupValidation,
  validate,
  groupsController.createGroup
);

// Guruhni yangilash (faqat admin)
router.put('/:id',
  authenticateToken,
  authorizeRole('admin'),
  groupsController.updateGroup
);

// Guruhni o'chirish (faqat admin)
router.delete('/:id',
  authenticateToken,
  authorizeRole('admin'),
  groupsController.deleteGroup
);

// Guruh dars rejalarini ko'rish
router.get('/:id/lesson-plans',
  authenticateToken,
  groupsController.getGroupLessonPlans
);

module.exports = router;
