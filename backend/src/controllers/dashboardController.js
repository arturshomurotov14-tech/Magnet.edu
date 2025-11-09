const db = require('../db');
const PDFDocument = require('pdfkit');
const { Parser } = require('json2csv');

// Get dashboard stats
const getStats = async (req, res) => {
  try {
    // Total students
    const studentsResult = await db.query(
      'SELECT COUNT(*) as total FROM students WHERE is_active = true'
    );

    // Total groups
    const groupsResult = await db.query(
      'SELECT COUNT(*) as total FROM groups WHERE is_active = true'
    );

    // Total teachers
    const teachersResult = await db.query(
      "SELECT COUNT(*) as total FROM users WHERE role = 'teacher'"
    );

    // Current month collections
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;

    const collectionsResult = await db.query(
      `SELECT 
        COALESCE(SUM(amount_due), 0) as total_due,
        COALESCE(SUM(amount_paid), 0) as total_paid,
        COALESCE(SUM(amount_due - amount_paid), 0) as total_outstanding
       FROM invoices
       WHERE year = $1 AND month = $2`,
      [currentYear, currentMonth]
    );

    // Overdue invoices
    const overdueResult = await db.query(
      `SELECT COUNT(*) as total, COALESCE(SUM(amount_due - amount_paid), 0) as total_amount
       FROM invoices
       WHERE status IN ('unpaid', 'partial', 'overdue')
         AND due_date < CURRENT_DATE`
    );

    // Payment stats by method
    const paymentMethodsResult = await db.query(
      `SELECT 
        payment_method,
        COUNT(*) as count,
        COALESCE(SUM(amount), 0) as total
       FROM payments
       WHERE payment_date >= DATE_TRUNC('month', CURRENT_DATE)
       GROUP BY payment_method`
    );

    // Monthly trends (last 6 months)
    const trendsResult = await db.query(
      `SELECT 
        year,
        month,
        COALESCE(SUM(amount_due), 0) as total_due,
        COALESCE(SUM(amount_paid), 0) as total_paid
       FROM invoices
       WHERE (year = $1 AND month >= $2 - 5) OR (year = $1 - 1 AND month > 12 - (6 - $2))
       GROUP BY year, month
       ORDER BY year DESC, month DESC
       LIMIT 6`,
      [currentYear, currentMonth]
    );

    res.json({
      stats: {
        total_students: parseInt(studentsResult.rows[0].total),
        total_groups: parseInt(groupsResult.rows[0].total),
        total_teachers: parseInt(teachersResult.rows[0].total),
        current_month: {
          total_due: parseFloat(collectionsResult.rows[0].total_due),
          total_paid: parseFloat(collectionsResult.rows[0].total_paid),
          total_outstanding: parseFloat(collectionsResult.rows[0].total_outstanding)
        },
        overdue: {
          count: parseInt(overdueResult.rows[0].total),
          amount: parseFloat(overdueResult.rows[0].total_amount)
        },
        payment_methods: paymentMethodsResult.rows.map(pm => ({
          method: pm.payment_method,
          count: parseInt(pm.count),
          total: parseFloat(pm.total)
        })),
        monthly_trends: trendsResult.rows.map(t => ({
          year: t.year,
          month: t.month,
          total_due: parseFloat(t.total_due),
          total_paid: parseFloat(t.total_paid)
        }))
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Get monthly report
const getMonthlyReport = async (req, res) => {
  try {
    const { year, month } = req.params;

    // Summary
    const summaryResult = await db.query(
      `SELECT 
        COUNT(DISTINCT student_id) as total_students,
        COALESCE(SUM(amount_due), 0) as total_due,
        COALESCE(SUM(amount_paid), 0) as total_paid,
        COALESCE(SUM(amount_due - amount_paid), 0) as total_outstanding,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count,
        COUNT(CASE WHEN status = 'unpaid' THEN 1 END) as unpaid_count,
        COUNT(CASE WHEN status = 'partial' THEN 1 END) as partial_count
       FROM invoices
       WHERE year = $1 AND month = $2`,
      [year, month]
    );

    // Detailed invoices
    const invoicesResult = await db.query(
      `SELECT 
        i.*,
        s.full_name as student_name,
        s.phone as student_phone,
        g.name as group_name,
        (i.amount_due - i.amount_paid) as balance
       FROM invoices i
       JOIN students s ON i.student_id = s.id
       LEFT JOIN groups g ON s.group_id = g.id
       WHERE i.year = $1 AND i.month = $2
       ORDER BY g.name, s.full_name`,
      [year, month]
    );

    // Group-wise summary
    const groupSummaryResult = await db.query(
      `SELECT 
        g.name as group_name,
        COUNT(DISTINCT i.student_id) as student_count,
        COALESCE(SUM(i.amount_due), 0) as total_due,
        COALESCE(SUM(i.amount_paid), 0) as total_paid
       FROM invoices i
       JOIN students s ON i.student_id = s.id
       LEFT JOIN groups g ON s.group_id = g.id
       WHERE i.year = $1 AND i.month = $2
       GROUP BY g.id, g.name
       ORDER BY g.name`,
      [year, month]
    );

    res.json({
      report: {
        year: parseInt(year),
        month: parseInt(month),
        summary: {
          total_students: parseInt(summaryResult.rows[0].total_students),
          total_due: parseFloat(summaryResult.rows[0].total_due),
          total_paid: parseFloat(summaryResult.rows[0].total_paid),
          total_outstanding: parseFloat(summaryResult.rows[0].total_outstanding),
          paid_count: parseInt(summaryResult.rows[0].paid_count),
          unpaid_count: parseInt(summaryResult.rows[0].unpaid_count),
          partial_count: parseInt(summaryResult.rows[0].partial_count)
        },
        invoices: invoicesResult.rows,
        groups: groupSummaryResult.rows.map(g => ({
          group_name: g.group_name,
          student_count: parseInt(g.student_count),
          total_due: parseFloat(g.total_due),
          total_paid: parseFloat(g.total_paid)
        }))
      }
    });
  } catch (error) {
    console.error('Get monthly report error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Export to CSV
const exportCSV = async (req, res) => {
  try {
    const { year, month } = req.query;

    if (!year || !month) {
      return res.status(400).json({ error: 'year va month talab qilinadi' });
    }

    const result = await db.query(
      `SELECT 
        s.full_name as "O'quvchi",
        s.phone as "Telefon",
        g.name as "Guruh",
        i.amount_due as "To'lov summasi",
        i.amount_paid as "To'langan",
        (i.amount_due - i.amount_paid) as "Qarz",
        i.status as "Status",
        i.due_date as "Muddat",
        i.lessons_attended as "Qatnashgan darslar"
       FROM invoices i
       JOIN students s ON i.student_id = s.id
       LEFT JOIN groups g ON s.group_id = g.id
       WHERE i.year = $1 AND i.month = $2
       ORDER BY g.name, s.full_name`,
      [year, month]
    );

    const parser = new Parser({
      fields: [
        "O'quvchi",
        "Telefon",
        "Guruh",
        "To'lov summasi",
        "To'langan",
        "Qarz",
        "Status",
        "Muddat",
        "Qatnashgan darslar"
      ]
    });

    const csv = parser.parse(result.rows);

    res.header('Content-Type', 'text/csv; charset=utf-8');
    res.header('Content-Disposition', `attachment; filename=hisobot-${year}-${month}.csv`);
    res.send('\uFEFF' + csv); // UTF-8 BOM for Excel
  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Export to PDF
const exportPDF = async (req, res) => {
  try {
    const { year, month } = req.query;

    if (!year || !month) {
      return res.status(400).json({ error: 'year va month talab qilinadi' });
    }

    const monthNames = [
      'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
      'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'
    ];

    // Get data
    const result = await db.query(
      `SELECT 
        s.full_name as student_name,
        s.phone as student_phone,
        g.name as group_name,
        i.amount_due,
        i.amount_paid,
        (i.amount_due - i.amount_paid) as balance,
        i.status
       FROM invoices i
       JOIN students s ON i.student_id = s.id
       LEFT JOIN groups g ON s.group_id = g.id
       WHERE i.year = $1 AND i.month = $2
       ORDER BY g.name, s.full_name`,
      [year, month]
    );

    const summaryResult = await db.query(
      `SELECT 
        COALESCE(SUM(amount_due), 0) as total_due,
        COALESCE(SUM(amount_paid), 0) as total_paid,
        COALESCE(SUM(amount_due - amount_paid), 0) as total_outstanding
       FROM invoices
       WHERE year = $1 AND month = $2`,
      [year, month]
    );

    // Create PDF
    const doc = new PDFDocument({ margin: 50 });

    res.header('Content-Type', 'application/pdf');
    res.header('Content-Disposition', `attachment; filename=hisobot-${year}-${month}.pdf`);

    doc.pipe(res);

    // Title
    doc.fontSize(20).text(`Oylik Hisobot`, { align: 'center' });
    doc.fontSize(14).text(`${monthNames[month - 1]} ${year}`, { align: 'center' });
    doc.moveDown();

    // Summary
    const summary = summaryResult.rows[0];
    doc.fontSize(12);
    doc.text(`Jami to'lov: ${new Intl.NumberFormat('uz-UZ').format(summary.total_due)} so'm`);
    doc.text(`To'langan: ${new Intl.NumberFormat('uz-UZ').format(summary.total_paid)} so'm`);
    doc.text(`Qarz: ${new Intl.NumberFormat('uz-UZ').format(summary.total_outstanding)} so'm`);
    doc.moveDown();

    // Table header
    doc.fontSize(10);
    const tableTop = doc.y;
    doc.text('O\'quvchi', 50, tableTop);
    doc.text('Guruh', 200, tableTop);
    doc.text('To\'lov', 320, tableTop);
    doc.text('To\'langan', 400, tableTop);
    doc.text('Qarz', 480, tableTop);

    doc.moveTo(50, doc.y + 5).lineTo(550, doc.y + 5).stroke();
    doc.moveDown();

    // Table rows
    result.rows.forEach((row, i) => {
      const y = doc.y;
      
      if (y > 700) {
        doc.addPage();
        doc.y = 50;
      }

      doc.text(row.student_name, 50, doc.y);
      doc.text(row.group_name || '-', 200, doc.y);
      doc.text(new Intl.NumberFormat('uz-UZ').format(row.amount_due), 320, doc.y);
      doc.text(new Intl.NumberFormat('uz-UZ').format(row.amount_paid), 400, doc.y);
      doc.text(new Intl.NumberFormat('uz-UZ').format(row.balance), 480, doc.y);
      doc.moveDown(0.5);
    });

    doc.end();
  } catch (error) {
    console.error('Export PDF error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Server xatosi' });
    }
  }
};

module.exports = {
  getStats,
  getMonthlyReport,
  exportCSV,
  exportPDF
};
