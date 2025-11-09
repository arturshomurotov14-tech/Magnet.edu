const bcrypt = require('bcrypt');
const { body } = require('express-validator');
const db = require('../db');
const { generateToken } = require('../middleware/auth');

// Validation rules
const loginValidation = [
  body('email').isEmail().withMessage('To\'g\'ri email kiriting'),
  body('password').notEmpty().withMessage('Parol talab qilinadi')
];

const registerValidation = [
  body('email').isEmail().withMessage('To\'g\'ri email kiriting'),
  body('password').isLength({ min: 6 }).withMessage('Parol kamida 6 ta belgidan iborat bo\'lishi kerak'),
  body('full_name').notEmpty().withMessage('To\'liq ism talab qilinadi'),
  body('role').isIn(['admin', 'teacher', 'student']).withMessage('Noto\'g\'ri rol'),
  body('phone').optional().matches(/^\+998\d{9}$/).withMessage('To\'g\'ri telefon raqam kiriting (+998XXXXXXXXX)')
];

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Foydalanuvchini topish
    const result = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
    }

    const user = result.rows[0];

    // Parolni tekshirish
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
    }

    // Token yaratish
    const token = generateToken(user.id);

    // Password hashni o'chirish
    delete user.password_hash;

    res.json({
      message: 'Muvaffaqiyatli kirdingiz',
      token,
      user
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Register (faqat admin)
const register = async (req, res) => {
  try {
    const { email, password, full_name, role, phone } = req.body;

    // Email borligini tekshirish
    const existingUser = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Bu email allaqachon ro\'yxatdan o\'tgan' });
    }

    // Parolni hashlash
    const passwordHash = await bcrypt.hash(password, 10);

    // Yangi foydalanuvchi yaratish
    const result = await db.query(
      `INSERT INTO users (email, password_hash, full_name, role, phone) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING id, email, full_name, role, phone, created_at`,
      [email, passwordHash, full_name, role, phone || null]
    );

    const newUser = result.rows[0];

    res.status(201).json({
      message: 'Foydalanuvchi muvaffaqiyatli yaratildi',
      user: newUser
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Get current user
const getCurrentUser = async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Joriy va yangi parol talab qilinadi' });
    }

    if (new_password.length < 6) {
      return res.status(400).json({ error: 'Yangi parol kamida 6 ta belgidan iborat bo\'lishi kerak' });
    }

    // Joriy parolni tekshirish
    const result = await db.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    );

    const isValid = await bcrypt.compare(current_password, result.rows[0].password_hash);

    if (!isValid) {
      return res.status(401).json({ error: 'Joriy parol noto\'g\'ri' });
    }

    // Yangi parolni hashlash va saqlash
    const newPasswordHash = await bcrypt.hash(new_password, 10);

    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newPasswordHash, req.user.id]
    );

    res.json({ message: 'Parol muvaffaqiyatli o\'zgartirildi' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

module.exports = {
  login,
  loginValidation,
  register,
  registerValidation,
  getCurrentUser,
  changePassword
};
