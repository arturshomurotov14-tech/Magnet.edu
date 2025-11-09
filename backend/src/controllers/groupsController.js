const { body } = require('express-validator');
const db = require('../db');

// Validation
const groupValidation = [
  body('name').notEmpty().withMessage('Guruh nomi talab qilinadi'),
  body('teacher_id').optional().isUUID().withMessage('Noto\'g\'ri o\'qituvchi ID'),
  body('description').optional()
];

// Get all groups
const getAllGroups = async (req, res) => {
  try {
    const query = `
      SELECT 
        g.*,
        u.full_name as teacher_name,
        u.phone as teacher_phone,
        COUNT(DISTINCT s.id) as student_count
      FROM groups g
      LEFT JOIN users u ON g.teacher_id = u.id
      LEFT JOIN students s ON g.group_id = s.group_id AND s.is_active = true
      WHERE g.is_active = true
      GROUP BY g.id, u.full_name, u.phone
      ORDER BY g.created_at DESC
    `;

    const result = await db.query(query);
    res.json({ groups: result.rows });
  } catch (error) {
    console.error('Get all groups error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Get single group
const getGroup = async (req, res) => {
  try {
    const { id } = req.params;

    const groupResult = await db.query(`
      SELECT 
        g.*,
        u.full_name as teacher_name,
        u.phone as teacher_phone,
        u.email as teacher_email
      FROM groups g
      LEFT JOIN users u ON g.teacher_id = u.id
      WHERE g.id = $1
    `, [id]);

    if (groupResult.rows.length === 0) {
      return res.status(404).json({ error: 'Guruh topilmadi' });
    }

    const studentsResult = await db.query(`
      SELECT 
        s.*,
        COALESCE(
          (SELECT COUNT(*) FROM invoices WHERE student_id = s.id AND status != 'paid'),
          0
        ) as unpaid_invoices_count
      FROM students s
      WHERE s.group_id = $1 AND s.is_active = true
      ORDER BY s.full_name
    `, [id]);

    const group = {
      ...groupResult.rows[0],
      students: studentsResult.rows
    };

    res.json({ group });
  } catch (error) {
    console.error('Get group error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Create group
const createGroup = async (req, res) => {
  try {
    const { name, teacher_id, description } = req.body;

    // Agar teacher_id berilgan bo'lsa, o'qituvchi borligini tekshirish
    if (teacher_id) {
      const teacherCheck = await db.query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [teacher_id, 'teacher']
      );

      if (teacherCheck.rows.length === 0) {
        return res.status(400).json({ error: 'O\'qituvchi topilmadi' });
      }
    }

    const result = await db.query(
      `INSERT INTO groups (name, teacher_id, description) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [name, teacher_id || null, description || null]
    );

    res.status(201).json({
      message: 'Guruh muvaffaqiyatli yaratildi',
      group: result.rows[0]
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Update group
const updateGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, teacher_id, description, is_active } = req.body;

    // Guruh borligini tekshirish
    const groupCheck = await db.query('SELECT id FROM groups WHERE id = $1', [id]);
    if (groupCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Guruh topilmadi' });
    }

    // Agar teacher_id berilgan bo'lsa tekshirish
    if (teacher_id) {
      const teacherCheck = await db.query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [teacher_id, 'teacher']
      );

      if (teacherCheck.rows.length === 0) {
        return res.status(400).json({ error: 'O\'qituvchi topilmadi' });
      }
    }

    const result = await db.query(
      `UPDATE groups 
       SET name = COALESCE($1, name),
           teacher_id = COALESCE($2, teacher_id),
           description = COALESCE($3, description),
           is_active = COALESCE($4, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING *`,
      [name, teacher_id, description, is_active, id]
    );

    res.json({
      message: 'Guruh muvaffaqiyatli yangilandi',
      group: result.rows[0]
    });
  } catch (error) {
    console.error('Update group error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Delete group (soft delete)
const deleteGroup = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `UPDATE groups 
       SET is_active = false, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Guruh topilmadi' });
    }

    res.json({ message: 'Guruh muvaffaqiyatli o\'chirildi' });
  } catch (error) {
    console.error('Delete group error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Get group's lesson plans
const getGroupLessonPlans = async (req, res) => {
  try {
    const { id } = req.params;
    const { year, month } = req.query;

    let query = `
      SELECT * FROM lesson_plans 
      WHERE group_id = $1
    `;
    const params = [id];

    if (year) {
      query += ` AND year = $${params.length + 1}`;
      params.push(year);
    }

    if (month) {
      query += ` AND month = $${params.length + 1}`;
      params.push(month);
    }

    query += ' ORDER BY year DESC, month DESC';

    const result = await db.query(query, params);

    res.json({ lesson_plans: result.rows });
  } catch (error) {
    console.error('Get lesson plans error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

module.exports = {
  getAllGroups,
  getGroup,
  createGroup,
  updateGroup,
  deleteGroup,
  getGroupLessonPlans,
  groupValidation
};
