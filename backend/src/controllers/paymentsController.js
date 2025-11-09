const db = require('../db');
const crypto = require('crypto');

// Get all payments
const getAllPayments = async (req, res) => {
  try {
    const { student_id, from_date, to_date } = req.query;

    let query = `
      SELECT 
        p.*,
        s.full_name as student_name,
        i.year,
        i.month
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      JOIN students s ON i.student_id = s.id
      WHERE 1=1
    `;

    const params = [];

    if (student_id) {
      params.push(student_id);
      query += ` AND i.student_id = $${params.length}`;
    }

    if (from_date) {
      params.push(from_date);
      query += ` AND p.payment_date >= $${params.length}`;
    }

    if (to_date) {
      params.push(to_date);
      query += ` AND p.payment_date <= $${params.length}`;
    }

    query += ' ORDER BY p.payment_date DESC';

    const result = await db.query(query, params);

    res.json({ payments: result.rows });
  } catch (error) {
    console.error('Get all payments error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Record manual payment
const recordPayment = async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    const { invoice_id, amount, payment_method, transaction_id, notes } = req.body;

    if (!invoice_id || !amount || amount <= 0) {
      return res.status(400).json({ error: 'invoice_id va amount (> 0) talab qilinadi' });
    }

    // Invoice tekshirish
    const invoiceResult = await client.query(
      'SELECT * FROM invoices WHERE id = $1',
      [invoice_id]
    );

    if (invoiceResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Invoice topilmadi' });
    }

    const invoice = invoiceResult.rows[0];

    // Payment qo'shish
    const paymentResult = await client.query(
      `INSERT INTO payments (invoice_id, amount, payment_method, transaction_id, notes) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [invoice_id, amount, payment_method || 'cash', transaction_id, notes]
    );

    // Invoice'ni yangilash
    const newAmountPaid = parseFloat(invoice.amount_paid) + parseFloat(amount);
    const balance = parseFloat(invoice.amount_due) - newAmountPaid;
    
    let newStatus = 'unpaid';
    if (balance <= 0) {
      newStatus = 'paid';
    } else if (newAmountPaid > 0) {
      newStatus = 'partial';
    }

    await client.query(
      `UPDATE invoices 
       SET amount_paid = $1, status = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [newAmountPaid, newStatus, invoice_id]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'To\'lov muvaffaqiyatli qayd etildi',
      payment: paymentResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Record payment error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  } finally {
    client.release();
  }
};

// Click webhook
const clickWebhook = async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    const {
      click_trans_id,
      service_id,
      click_paydoc_id,
      merchant_trans_id, // invoice_id
      amount,
      action,
      error,
      error_note,
      sign_time,
      sign_string
    } = req.body;

    // Sign tekshirish (production uchun)
    // const secretKey = process.env.CLICK_SECRET_KEY;
    // const signCheck = crypto.createHash('md5')
    //   .update(`${click_trans_id}${service_id}${secretKey}${merchant_trans_id}${amount}${action}${sign_time}`)
    //   .digest('hex');
    // if (signCheck !== sign_string) {
    //   return res.json({ error: -1, error_note: 'Invalid signature' });
    // }

    if (action === 0) {
      // Prepare - tekshirish
      const invoiceCheck = await client.query(
        'SELECT id, amount_due, amount_paid FROM invoices WHERE id = $1',
        [merchant_trans_id]
      );

      if (invoiceCheck.rows.length === 0) {
        return res.json({ error: -5, error_note: 'Invoice topilmadi' });
      }

      const invoice = invoiceCheck.rows[0];
      const balance = parseFloat(invoice.amount_due) - parseFloat(invoice.amount_paid);

      if (parseFloat(amount) > balance) {
        return res.json({ error: -2, error_note: 'Noto\'g\'ri miqdor' });
      }

      await client.query('COMMIT');

      return res.json({
        click_trans_id: click_trans_id,
        merchant_trans_id: merchant_trans_id,
        merchant_prepare_id: merchant_trans_id,
        error: 0,
        error_note: 'Success'
      });
    }

    if (action === 1) {
      // Complete - to'lovni tasdiqlash
      if (error < 0) {
        await client.query('ROLLBACK');
        return res.json({ 
          error: error, 
          error_note: error_note 
        });
      }

      const invoiceResult = await client.query(
        'SELECT * FROM invoices WHERE id = $1',
        [merchant_trans_id]
      );

      if (invoiceResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.json({ error: -5, error_note: 'Invoice topilmadi' });
      }

      const invoice = invoiceResult.rows[0];

      // Payment yaratish
      await client.query(
        `INSERT INTO payments (invoice_id, amount, payment_method, transaction_id) 
         VALUES ($1, $2, $3, $4)`,
        [merchant_trans_id, amount, 'click', click_trans_id]
      );

      // Invoice yangilash
      const newAmountPaid = parseFloat(invoice.amount_paid) + parseFloat(amount);
      const balance = parseFloat(invoice.amount_due) - newAmountPaid;
      
      let newStatus = balance <= 0 ? 'paid' : 'partial';

      await client.query(
        `UPDATE invoices 
         SET amount_paid = $1, status = $2, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $3`,
        [newAmountPaid, newStatus, merchant_trans_id]
      );

      await client.query('COMMIT');

      return res.json({
        click_trans_id: click_trans_id,
        merchant_trans_id: merchant_trans_id,
        merchant_confirm_id: merchant_trans_id,
        error: 0,
        error_note: 'Success'
      });
    }

    await client.query('ROLLBACK');
    res.json({ error: -3, error_note: 'Action not found' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Click webhook error:', error);
    res.json({ error: -9, error_note: 'System error' });
  } finally {
    client.release();
  }
};

// Payme webhook
const paymeWebhook = async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    const { method, params, id } = req.body;

    // Authorization tekshirish (production uchun)
    // const auth = req.headers['authorization'];
    // if (!auth || !auth.startsWith('Basic ')) {
    //   return res.json({ error: { code: -32504, message: 'Insufficient privilege' }, id });
    // }

    await client.query('BEGIN');

    if (method === 'CheckPerformTransaction') {
      const { account } = params;
      const invoiceId = account.invoice_id;

      const invoiceCheck = await client.query(
        'SELECT id, amount_due, amount_paid FROM invoices WHERE id = $1',
        [invoiceId]
      );

      if (invoiceCheck.rows.length === 0) {
        return res.json({
          error: { code: -31050, message: 'Invoice topilmadi' },
          id
        });
      }

      const invoice = invoiceCheck.rows[0];
      const balance = parseFloat(invoice.amount_due) - parseFloat(invoice.amount_paid);

      await client.query('COMMIT');

      return res.json({
        result: {
          allow: true,
          additional: {
            balance: balance * 100 // tiyin
          }
        },
        id
      });
    }

    if (method === 'CreateTransaction') {
      const { account, amount, time } = params;
      const invoiceId = account.invoice_id;
      const paymeAmount = amount / 100; // tiyin to UZS

      const invoiceResult = await client.query(
        'SELECT * FROM invoices WHERE id = $1',
        [invoiceId]
      );

      if (invoiceResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.json({
          error: { code: -31050, message: 'Invoice topilmadi' },
          id
        });
      }

      const invoice = invoiceResult.rows[0];

      // Payment yaratish
      await client.query(
        `INSERT INTO payments (invoice_id, amount, payment_method, transaction_id, notes) 
         VALUES ($1, $2, $3, $4, $5)`,
        [invoiceId, paymeAmount, 'payme', params.id, `Payme transaction at ${time}`]
      );

      // Invoice yangilash
      const newAmountPaid = parseFloat(invoice.amount_paid) + paymeAmount;
      const balance = parseFloat(invoice.amount_due) - newAmountPaid;
      
      let newStatus = balance <= 0 ? 'paid' : 'partial';

      await client.query(
        `UPDATE invoices 
         SET amount_paid = $1, status = $2, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $3`,
        [newAmountPaid, newStatus, invoiceId]
      );

      await client.query('COMMIT');

      return res.json({
        result: {
          create_time: time,
          transaction: params.id,
          state: 1
        },
        id
      });
    }

    // Boshqa methodlar uchun placeholder
    await client.query('COMMIT');
    res.json({
      result: { success: true },
      id
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Payme webhook error:', error);
    res.json({
      error: { code: -32400, message: 'System error' },
      id: req.body.id
    });
  } finally {
    client.release();
  }
};

module.exports = {
  getAllPayments,
  recordPayment,
  clickWebhook,
  paymeWebhook
};
