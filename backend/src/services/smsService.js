const twilio = require('twilio');
const db = require('../db');

// Twilio client
const client = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

// Send SMS
const sendSMS = async (phone, message, invoiceId = null) => {
  try {
    let status = 'pending';
    let errorMessage = null;
    let providerMessageId = null;

    if (!client) {
      console.warn('⚠️  Twilio configured emas. SMS simulation mode.');
      status = 'sent';
      providerMessageId = `SIM-${Date.now()}`;
    } else {
      try {
        const result = await client.messages.create({
          body: message,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: phone
        });

        status = 'sent';
        providerMessageId = result.sid;
      } catch (twilioError) {
        console.error('Twilio SMS xatosi:', twilioError.message);
        status = 'failed';
        errorMessage = twilioError.message;
      }
    }

    // SMS log'ni saqlash
    const logResult = await db.query(
      `INSERT INTO sms_logs (phone, message, status, invoice_id, error_message, provider_message_id) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
      [phone, message, status, invoiceId, errorMessage, providerMessageId]
    );

    return {
      success: status === 'sent',
      log: logResult.rows[0]
    };
  } catch (error) {
    console.error('SMS xatosi:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Send payment reminder
const sendPaymentReminder = async (invoice) => {
  const { student_phone, parent_phone, student_name, balance, year, month, due_date } = invoice;

  const monthNames = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'
  ];

  const monthName = monthNames[month - 1];
  const formattedBalance = new Intl.NumberFormat('uz-UZ').format(balance);

  const message = `Hurmatli ${student_name}! ${monthName} oyi uchun to'lovingiz: ${formattedBalance} so'm. Muddat: ${new Date(due_date).toLocaleDateString('uz-UZ')}. Iltimos, o'z vaqtida to'lovni amalga oshiring. Rahmat!`;

  // O'quvchining telefon raqamiga yuborish
  const result = await sendSMS(student_phone, message, invoice.id);

  // Agar parent phone bo'lsa, unga ham yuborish
  if (parent_phone && parent_phone !== student_phone) {
    await sendSMS(parent_phone, message, invoice.id);
  }

  return result;
};

// Send payment reminder with link
const sendPaymentReminderWithLink = async (invoice, paymentLink) => {
  const { student_phone, parent_phone, student_name, balance, year, month } = invoice;

  const monthNames = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'
  ];

  const monthName = monthNames[month - 1];
  const formattedBalance = new Intl.NumberFormat('uz-UZ').format(balance);

  const message = `Hurmatli ${student_name}! ${monthName} oyi uchun qarzingiz: ${formattedBalance} so'm. To'lovni onlayn amalga oshirish uchun: ${paymentLink}`;

  const result = await sendSMS(student_phone, message, invoice.id);

  if (parent_phone && parent_phone !== student_phone) {
    await sendSMS(parent_phone, message, invoice.id);
  }

  return result;
};

// Get SMS logs
const getSMSLogs = async (filters = {}) => {
  try {
    let query = `
      SELECT 
        sl.*,
        s.full_name as student_name,
        i.year,
        i.month
      FROM sms_logs sl
      LEFT JOIN invoices i ON sl.invoice_id = i.id
      LEFT JOIN students s ON i.student_id = s.id
      WHERE 1=1
    `;

    const params = [];

    if (filters.status) {
      params.push(filters.status);
      query += ` AND sl.status = $${params.length}`;
    }

    if (filters.from_date) {
      params.push(filters.from_date);
      query += ` AND sl.sent_at >= $${params.length}`;
    }

    if (filters.to_date) {
      params.push(filters.to_date);
      query += ` AND sl.sent_at <= $${params.length}`;
    }

    query += ' ORDER BY sl.sent_at DESC LIMIT 100';

    const result = await db.query(query, params);

    return result.rows;
  } catch (error) {
    console.error('Get SMS logs error:', error);
    throw error;
  }
};

module.exports = {
  sendSMS,
  sendPaymentReminder,
  sendPaymentReminderWithLink,
  getSMSLogs
};
