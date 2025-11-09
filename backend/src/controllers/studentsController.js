const { body } = require('express-validator');
const bcrypt = require('bcrypt');
const db = require('../db');

// Validation
const studentValidation = [
  body('full_name').notEmpty().withMessage('To\'liq ism talab qilinadi'),
  body('phone').matches(/^\+998\d{9}$/).withMessage('To\'g\'ri telefon raqam kiriting (+998XXXXXXXXX)'),
  body('email').optional().isEmail().withMessage('To\'g\'ri email kiriting'),
  body('group_id').optional().isUUID().withMessage('Noto\'g\'ri guruh ID'),
  body('monthly_fee').isFloat({ min: 0 }).withMessage('Oylik to\'lov 0 dan katta bo\'lishi kerak'),
  body('payment_day').isInt({ min: 1, max: 31 }).withMessage('To\'lov kuni 1-31 oralig\'ida bo\'lishi kerak')
];

// Get all students
const getAllStudents = async (req, res) => {
  try {
    const { group_id, search } = req.query;

    let query = `
      SELECT 
        s.*,
        g.name as group_name,
        u.full_name as teacher_name,
        (SELECT COUNT(*) FROM invoices WHERE student_id = s.id AND status != 'paid') as unpaid_count,
        (SELECT SUM(amount_due - amount_paid) FROM invoices WHERE student_id = s.id AND status != 'paid') as total_debt
      FROM students s
      LEFT JOIN groups g ON s.group_id = g.id
      LEFT JOIN users u ON g.teacher_id = u.id
      WHERE s.is_active = true
    `;

    const params = [];

    if (group_id) {
      params.push(group_id);
      query += ` AND s.group_id = $${params.length}`;
    }

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (s.full_name ILIKE $${params.length} OR s.phone ILIKE $${params.length})`;
    }

    query += ' ORDER BY s.full_name';

    const result = await db.query(query, params);

    res.json({ students: result.rows });
  } catch (error) {
    console.error('Get all students error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Get single student
const getStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const studentResult = await db.query(`
      SELECT 
        s.*,
        g.name as group_name,
        g.id as group_id,
        u.full_name as teacher_name,
        u.phone as teacher_phone
      FROM students s
      LEFT JOIN groups g ON s.group_id = g.id
      LEFT JOIN users u ON g.teacher_id = u.id
      WHERE s.id = $1
    `, [id]);

    if (studentResult.rows.length === 0) {
      return res.status(404).json({ error: 'O\'quvchi topilmadi' });
    }

    // Invoices
    const invoicesResult = await db.query(`
      SELECT * FROM invoices 
      WHERE student_id = $1 
      ORDER BY year DESC, month DESC
      LIMIT 12
    `, [id]);

    const student = {
      ...studentResult.rows[0],
      recent_invoices: invoicesResult.rows
    };

    res.json({ student });
  } catch (error) {
    console.error('Get student error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Create student
const createStudent = async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    const {
      full_name,
      phone,
      email,
      group_id,
      monthly_fee,
      payment_day,
      parent_name,
      parent_phone,
      password
    } = req.body;

    // Guruh borligini tekshirish
    if (group_id) {
      const groupCheck = await client.query(
        'SELECT id FROM groups WHERE id = $1',
        [group_id]
      );

      if (groupCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Guruh topilmadi' });
      }
    }

    // Telefon raqami borligini tekshirish
    const phoneCheck = await client.query(
      'SELECT id FROM students WHERE phone = $1',
      [phone]
    );

    if (phoneCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Bu telefon raqami allaqachon ro\'yxatdan o\'tgan' });
    }

    // User yaratish (agar email berilgan bo'lsa)
    let userId = null;
    if (email) {
      const passwordHash = await bcrypt.hash(password || 'student123', 10);
      
      const userResult = await client.query(
        `INSERT INTO users (email, password_hash, full_name, role, phone) 
         VALUES ($1, $2, $3, $4, $5) 
         RETURNING id`,
        [email, passwordHash, full_name, 'student', phone]
      );

      userId = userResult.rows[0].id;
    }

    // Student yaratish
    const studentResult = await client.query(
      `INSERT INTO students (user_id, full_name, phone, email, group_id, monthly_fee, payment_day, parent_name, parent_phone) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
       RETURNING *`,
      [userId, full_name, phone, email, group_id, monthly_fee, payment_day, parent_name, parent_phone]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'O\'quvchi muvaffaqiyatli yaratildi',
      student: studentResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create student error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  } finally {
    client.release();
  }
};

// Update student
const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      full_name,
      phone,
      email,
      group_id,
      monthly_fee,
      payment_day,
      parent_name,
      parent_phone,
      is_active
    } = req.body;

    // Student borligini tekshirish
    const studentCheck = await db.query('SELECT id FROM students WHERE id = $1', [id]);
    if (studentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'O\'quvchi topilmadi' });
    }

    const result = await db.query(
      `UPDATE students 
       SET full_name = COALESCE($1, full_name),
           phone = COALESCE($2, phone),
           email = COALESCE($3, email),
           group_id = COALESCE($4, group_id),
           monthly_fee = COALESCE($5, monthly_fee),
           payment_day = COALESCE($6, payment_day),
           parent_name = COALESCE($7, parent_name),
           parent_phone = COALESCE($8, parent_phone),
           is_active = COALESCE($9, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $10
       RETURNING *`,
      [full_name, phone, email, group_id, monthly_fee, payment_day, parent_name, parent_phone, is_active, id]
    );

    res.json({
      message: 'O\'quvchi ma\'lumotlari yangilandi',
      student: result.rows[0]
    });
  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Delete student (soft delete)
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `UPDATE students 
       SET is_active = false, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'O\'quvchi topilmadi' });
    }

    res.json({ message: 'O\'quvchi muvaffaqiyatli o\'chirildi' });
  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

module.exports = {
  getAllStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  studentValidation
};
