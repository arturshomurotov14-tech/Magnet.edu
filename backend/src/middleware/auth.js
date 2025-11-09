const jwt = require('jsonwebtoken');
const db = require('../db');

// JWT token yaratish
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: '24h'
  });
};

// Token tekshirish middleware
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ error: 'Token topilmadi' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const result = await db.query(
      'SELECT id, email, full_name, role, phone FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({ error: 'Foydalanuvchi topilmadi' });
    }

    req.user = result.rows[0];
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({ error: 'Noto\'g\'ri token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(403).json({ error: 'Token muddati tugagan' });
    }
    return res.status(500).json({ error: 'Server xatosi' });
  }
};

// Rolni tekshirish middleware
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Autentifikatsiya talab qilinadi' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Sizda bu amalni bajarish uchun ruxsat yo\'q' 
      });
    }

    next();
  };
};

// O'qituvchi faqat o'z guruhlariga ruxsat
const authorizeTeacherAccess = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return next(); // Admin hamma narsaga ruxsat
    }

    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Faqat o\'qituvchilar uchun' });
    }

    const groupId = req.params.groupId || req.body.group_id;
    
    if (!groupId) {
      return res.status(400).json({ error: 'Guruh ID talab qilinadi' });
    }

    const result = await db.query(
      'SELECT id FROM groups WHERE id = $1 AND teacher_id = $2',
      [groupId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({ 
        error: 'Sizda bu guruhga ruxsat yo\'q' 
      });
    }

    next();
  } catch (error) {
    console.error('Authorization error:', error);
    return res.status(500).json({ error: 'Server xatosi' });
  }
};

// Student faqat o'z ma'lumotlariga ruxsat
const authorizeStudentAccess = async (req, res, next) => {
  try {
    if (req.user.role === 'admin' || req.user.role === 'teacher') {
      return next(); // Admin va teacher hamma narsaga ruxsat
    }

    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Faqat o\'quvchilar uchun' });
    }

    const studentId = req.params.studentId || req.params.id;
    
    // User'ning student recordini topish
    const result = await db.query(
      'SELECT id FROM students WHERE user_id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'O\'quvchi ma\'lumoti topilmadi' });
    }

    if (studentId && result.rows[0].id !== studentId) {
      return res.status(403).json({ 
        error: 'Sizda bu ma\'lumotga ruxsat yo\'q' 
      });
    }

    req.studentId = result.rows[0].id;
    next();
  } catch (error) {
    console.error('Authorization error:', error);
    return res.status(500).json({ error: 'Server xatosi' });
  }
};

module.exports = {
  generateToken,
  authenticateToken,
  authorizeRole,
  authorizeTeacherAccess,
  authorizeStudentAccess
};
