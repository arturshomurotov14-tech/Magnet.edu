const { body } = require('express-validator');
const db = require('../db');

// Validation
const lessonPlanValidation = [
  body('group_id').isUUID().withMessage('Noto\'g\'ri guruh ID'),
  body('year').isInt({ min: 2020, max: 2100 }).withMessage('Noto\'g\'ri yil'),
  body('month').isInt({ min: 1, max: 12 }).withMessage('Oy 1-12 oralig\'ida bo\'lishi kerak'),
  body('total_lessons').isInt({ min: 1 }).withMessage('Darslar soni kamida 1 ta bo\'lishi kerak')
];

const attendanceValidation = [
  body('student_id').isUUID().withMessage('Noto\'g\'ri o\'quvchi ID'),
  body('lesson_plan_id').isUUID().withMessage('Noto\'g\'ri dars reja ID'),
  body('lesson_date').isDate().withMessage('Noto\'g\'ri sana'),
  body('present').isBoolean().withMessage('present boolean bo\'lishi kerak')
];

// Create lesson plan for month
const createLessonPlan = async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    const { group_id, year, month, total_lessons, fee_per_lesson, notes, auto_generate_invoices } = req.body;

    // Guruh borligini tekshirish
    const groupCheck = await client.query(
      'SELECT id FROM groups WHERE id = $1',
      [group_id]
    );

    if (groupCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Guruh topilmadi' });
    }

    // Lesson plan yaratish
    const planResult = await client.query(
      `INSERT INTO lesson_plans (group_id, year, month, total_lessons, fee_per_lesson, notes) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       ON CONFLICT (group_id, year, month) 
       DO UPDATE SET total_lessons = $4, fee_per_lesson = $5, notes = $6, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [group_id, year, month, total_lessons, fee_per_lesson, notes]
    );

    const lessonPlan = planResult.rows[0];

    // Agar auto_generate_invoices true bo'lsa, invoices yaratish
    if (auto_generate_invoices) {
      const students = await client.query(
        'SELECT id, monthly_fee, payment_day FROM students WHERE group_id = $1 AND is_active = true',
        [group_id]
      );

      for (const student of students.rows) {
        const dueDate = new Date(year, month - 1, student.payment_day);
        
        await client.query(
          `INSERT INTO invoices (student_id, year, month, amount_due, due_date) 
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (student_id, year, month) DO NOTHING`,
          [student.id, year, month, student.monthly_fee, dueDate]
        );
      }
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Dars rejasi muvaffaqiyatli yaratildi',
      lesson_plan: lessonPlan
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create lesson plan error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  } finally {
    client.release();
  }
};

// Get lesson plan
const getLessonPlan = async (req, res) => {
  try {
    const { group_id, year, month } = req.params;

    const result = await db.query(
      `SELECT 
        lp.*,
        g.name as group_name,
        COUNT(DISTINCT a.id) as total_attendances
       FROM lesson_plans lp
       JOIN groups g ON lp.group_id = g.id
       LEFT JOIN attendance a ON lp.id = a.lesson_plan_id
       WHERE lp.group_id = $1 AND lp.year = $2 AND lp.month = $3
       GROUP BY lp.id, g.name`,
      [group_id, year, month]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dars rejasi topilmadi' });
    }

    res.json({ lesson_plan: result.rows[0] });
  } catch (error) {
    console.error('Get lesson plan error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Mark attendance
const markAttendance = async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    const { student_id, lesson_plan_id, lesson_date, present, notes } = req.body;

    // Lesson plan va student borligini tekshirish
    const planCheck = await client.query(
      'SELECT id, year, month FROM lesson_plans WHERE id = $1',
      [lesson_plan_id]
    );

    if (planCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Dars rejasi topilmadi' });
    }

    const studentCheck = await client.query(
      'SELECT id FROM students WHERE id = $1',
      [student_id]
    );

    if (studentCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'O\'quvchi topilmadi' });
    }

    // Attendance qo'shish yoki yangilash
    const attendanceResult = await client.query(
      `INSERT INTO attendance (student_id, lesson_plan_id, lesson_date, present, notes) 
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (student_id, lesson_plan_id, lesson_date)
       DO UPDATE SET present = $4, notes = $5, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [student_id, lesson_plan_id, lesson_date, present, notes]
    );

    // Attended lessons count'ni hisoblash va invoice'ni yangilash
    const { year, month } = planCheck.rows[0];
    
    const attendedCount = await client.query(
      `SELECT COUNT(*) as count 
       FROM attendance a
       JOIN lesson_plans lp ON a.lesson_plan_id = lp.id
       WHERE a.student_id = $1 AND a.present = true 
         AND lp.year = $2 AND lp.month = $3`,
      [student_id, year, month]
    );

    await client.query(
      `UPDATE invoices 
       SET lessons_attended = $1, updated_at = CURRENT_TIMESTAMP
       WHERE student_id = $2 AND year = $3 AND month = $4`,
      [attendedCount.rows[0].count, student_id, year, month]
    );

    await client.query('COMMIT');

    res.json({
      message: 'Davomat muvaffaqiyatli belgilandi',
      attendance: attendanceResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Mark attendance error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  } finally {
    client.release();
  }
};

// Get attendance for group/month
const getAttendance = async (req, res) => {
  try {
    const { group_id, year, month } = req.params;

    const result = await db.query(
      `SELECT 
        a.*,
        s.full_name as student_name,
        lp.total_lessons
       FROM attendance a
       JOIN lesson_plans lp ON a.lesson_plan_id = lp.id
       JOIN students s ON a.student_id = s.id
       WHERE lp.group_id = $1 AND lp.year = $2 AND lp.month = $3
       ORDER BY a.lesson_date DESC, s.full_name`,
      [group_id, year, month]
    );

    res.json({ attendance: result.rows });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Bulk mark attendance (bir necha o'quvchilar uchun)
const bulkMarkAttendance = async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    const { lesson_plan_id, lesson_date, attendances } = req.body;
    // attendances: [{ student_id, present, notes }, ...]

    if (!Array.isArray(attendances) || attendances.length === 0) {
      return res.status(400).json({ error: 'attendances array talab qilinadi' });
    }

    const planCheck = await client.query(
      'SELECT id, year, month FROM lesson_plans WHERE id = $1',
      [lesson_plan_id]
    );

    if (planCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Dars rejasi topilmadi' });
    }

    const { year, month } = planCheck.rows[0];

    for (const att of attendances) {
      await client.query(
        `INSERT INTO attendance (student_id, lesson_plan_id, lesson_date, present, notes) 
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (student_id, lesson_plan_id, lesson_date)
         DO UPDATE SET present = $4, notes = $5, updated_at = CURRENT_TIMESTAMP`,
        [att.student_id, lesson_plan_id, lesson_date, att.present, att.notes || null]
      );

      // Update invoice lessons_attended
      const attendedCount = await client.query(
        `SELECT COUNT(*) as count 
         FROM attendance a
         JOIN lesson_plans lp ON a.lesson_plan_id = lp.id
         WHERE a.student_id = $1 AND a.present = true 
           AND lp.year = $2 AND lp.month = $3`,
        [att.student_id, year, month]
      );

      await client.query(
        `UPDATE invoices 
         SET lessons_attended = $1, updated_at = CURRENT_TIMESTAMP
         WHERE student_id = $2 AND year = $3 AND month = $4`,
        [attendedCount.rows[0].count, att.student_id, year, month]
      );
    }

    await client.query('COMMIT');

    res.json({ 
      message: `${attendances.length} ta o\'quvchi uchun davomat belgilandi` 
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Bulk mark attendance error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  } finally {
    client.release();
  }
};

module.exports = {
  createLessonPlan,
  getLessonPlan,
  markAttendance,
  getAttendance,
  bulkMarkAttendance,
  lessonPlanValidation,
  attendanceValidation
};
