const db = require('../db');

// Get all invoices
const getAllInvoices = async (req, res) => {
  try {
    const { year, month, status, student_id } = req.query;

    let query = `
      SELECT 
        i.*,
        s.full_name as student_name,
        s.phone as student_phone,
        g.name as group_name,
        (i.amount_due - i.amount_paid) as balance
      FROM invoices i
      JOIN students s ON i.student_id = s.id
      LEFT JOIN groups g ON s.group_id = g.id
      WHERE 1=1
    `;

    const params = [];

    if (year) {
      params.push(year);
      query += ` AND i.year = $${params.length}`;
    }

    if (month) {
      params.push(month);
      query += ` AND i.month = $${params.length}`;
    }

    if (status) {
      params.push(status);
      query += ` AND i.status = $${params.length}`;
    }

    if (student_id) {
      params.push(student_id);
      query += ` AND i.student_id = $${params.length}`;
    }

    // Rol tekshiruvi
    if (req.user.role === 'student') {
      // O'quvchi faqat o'zining invoicelarini ko'radi
      const studentResult = await db.query(
        'SELECT id FROM students WHERE user_id = $1',
        [req.user.id]
      );
      
      if (studentResult.rows.length > 0) {
        params.push(studentResult.rows[0].id);
        query += ` AND i.student_id = $${params.length}`;
      }
    }

    query += ' ORDER BY i.year DESC, i.month DESC, s.full_name';

    const result = await db.query(query, params);

    res.json({ invoices: result.rows });
  } catch (error) {
    console.error('Get all invoices error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Get single invoice
const getInvoice = async (req, res) => {
  try {
    const { id } = req.params;

    const invoiceResult = await db.query(`
      SELECT 
        i.*,
        s.full_name as student_name,
        s.phone as student_phone,
        s.email as student_email,
        s.parent_phone,
        g.name as group_name,
        (i.amount_due - i.amount_paid) as balance
      FROM invoices i
      JOIN students s ON i.student_id = s.id
      LEFT JOIN groups g ON s.group_id = g.id
      WHERE i.id = $1
    `, [id]);

    if (invoiceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice topilmadi' });
    }

    // Payments
    const paymentsResult = await db.query(
      'SELECT * FROM payments WHERE invoice_id = $1 ORDER BY payment_date DESC',
      [id]
    );

    const invoice = {
      ...invoiceResult.rows[0],
      payments: paymentsResult.rows
    };

    res.json({ invoice });
  } catch (error) {
    console.error('Get invoice error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Get overdue invoices
const getOverdueInvoices = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        i.*,
        s.full_name as student_name,
        s.phone as student_phone,
        s.parent_phone,
        g.name as group_name,
        (i.amount_due - i.amount_paid) as balance,
        (CURRENT_DATE - i.due_date) as days_overdue
      FROM invoices i
      JOIN students s ON i.student_id = s.id
      LEFT JOIN groups g ON s.group_id = g.id
      WHERE i.status IN ('unpaid', 'partial', 'overdue')
        AND i.due_date < CURRENT_DATE
      ORDER BY i.due_date ASC
    `);

    res.json({ overdue_invoices: result.rows });
  } catch (error) {
    console.error('Get overdue invoices error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Update invoice status
const updateInvoiceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ['unpaid', 'partial', 'paid', 'overdue'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Noto\'g\'ri status' });
    }

    const result = await db.query(
      `UPDATE invoices 
       SET status = $1, notes = COALESCE($2, notes), updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 
       RETURNING *`,
      [status, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice topilmadi' });
    }

    res.json({
      message: 'Invoice status yangilandi',
      invoice: result.rows[0]
    });
  } catch (error) {
    console.error('Update invoice status error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Create manual invoice
const createInvoice = async (req, res) => {
  try {
    const { student_id, year, month, amount_due, due_date, billing_type, notes } = req.body;

    // Student borligini tekshirish
    const studentCheck = await db.query(
      'SELECT id, monthly_fee, payment_day FROM students WHERE id = $1',
      [student_id]
    );

    if (studentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'O\'quvchi topilmadi' });
    }

    const student = studentCheck.rows[0];
    const finalDueDate = due_date || new Date(year, month - 1, student.payment_day);
    const finalAmount = amount_due || student.monthly_fee;

    const result = await db.query(
      `INSERT INTO invoices (student_id, year, month, amount_due, due_date, billing_type, notes) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (student_id, year, month) DO NOTHING
       RETURNING *`,
      [student_id, year, month, finalAmount, finalDueDate, billing_type || 'fixed', notes]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Bu oy uchun invoice allaqachon mavjud' });
    }

    res.status(201).json({
      message: 'Invoice yaratildi',
      invoice: result.rows[0]
    });
  } catch (error) {
    console.error('Create invoice error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Generate payment link
const generatePaymentLink = async (req, res) => {
  try {
    const { id } = req.params;
    const { provider } = req.body; // 'click' or 'payme'

    const invoiceResult = await db.query(
      `SELECT 
        i.*,
        s.phone as student_phone,
        (i.amount_due - i.amount_paid) as balance
       FROM invoices i
       JOIN students s ON i.student_id = s.id
       WHERE i.id = $1`,
      [id]
    );

    if (invoiceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice topilmadi' });
    }

    const invoice = invoiceResult.rows[0];
    const amount = invoice.balance;

    let paymentLink = '';

    if (provider === 'click') {
      // Click to'lov linki
      const merchantId = process.env.CLICK_MERCHANT_ID;
      const serviceId = process.env.CLICK_SERVICE_ID;
      paymentLink = `https://my.click.uz/services/pay?service_id=${serviceId}&merchant_id=${merchantId}&amount=${amount}&transaction_param=${id}`;
    } else if (provider === 'payme') {
      // Payme to'lov linki
      const merchantId = process.env.PAYME_MERCHANT_ID;
      const encodedParams = Buffer.from(`m=${merchantId};ac.invoice_id=${id};a=${amount * 100}`).toString('base64');
      paymentLink = `https://checkout.paycom.uz/${encodedParams}`;
    } else {
      return res.status(400).json({ error: 'Provider click yoki payme bo\'lishi kerak' });
    }

    res.json({ 
      payment_link: paymentLink,
      amount: amount,
      provider: provider
    });
  } catch (error) {
    console.error('Generate payment link error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

module.exports = {
  getAllInvoices,
  getInvoice,
  getOverdueInvoices,
  updateInvoiceStatus,
  createInvoice,
  generatePaymentLink
};
