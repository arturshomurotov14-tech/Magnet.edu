const cron = require('node-cron');
const db = require('../db');
const smsService = require('../services/smsService');

// Har kuni 09:00 da ishga tushadi (O'zbekiston vaqti)
const startReminderCron = () => {
  // Development uchun har 5 daqiqada ishga tushirish
  const isDev = process.env.NODE_ENV === 'development';
  const schedule = isDev ? '*/30 * * * *' : '0 9 * * *'; // 30 min / 09:00 har kuni

  cron.schedule(schedule, async () => {
    console.log(`🔔 SMS eslatma job boshlandi - ${new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' })}`);

    try {
      // Kechikkan invoices'larni topish
      const overdueResult = await db.query(`
        SELECT 
          i.id,
          i.year,
          i.month,
          i.due_date,
          i.amount_due,
          i.amount_paid,
          (i.amount_due - i.amount_paid) as balance,
          (CURRENT_DATE - i.due_date) as days_overdue,
          s.full_name as student_name,
          s.phone as student_phone,
          s.parent_phone
        FROM invoices i
        JOIN students s ON i.student_id = s.id
        WHERE i.status IN ('unpaid', 'partial', 'overdue')
          AND i.due_date < CURRENT_DATE
          AND s.is_active = true
        ORDER BY i.due_date ASC
      `);

      console.log(`📊 ${overdueResult.rows.length} ta kechikkan invoice topildi`);

      if (overdueResult.rows.length === 0) {
        console.log('✅ Kechikkan to\'lovlar yo\'q');
        return;
      }

      let sentCount = 0;
      let failedCount = 0;

      for (const invoice of overdueResult.rows) {
        // Invoice statusni overdue ga o'zgartirish
        await db.query(
          'UPDATE invoices SET status = $1 WHERE id = $2',
          ['overdue', invoice.id]
        );

        // SMS yuborish
        const result = await smsService.sendPaymentReminder(invoice);

        if (result.success) {
          sentCount++;
          console.log(`✅ SMS yuborildi: ${invoice.student_name} - ${invoice.student_phone}`);
        } else {
          failedCount++;
          console.error(`❌ SMS yuborilmadi: ${invoice.student_name} - ${result.error}`);
        }

        // Rate limiting oldini olish uchun kichik pause
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      console.log(`\n📈 SMS eslatma natijalari:`);
      console.log(`   ✅ Yuborildi: ${sentCount}`);
      console.log(`   ❌ Xato: ${failedCount}`);
      console.log(`   📊 Jami: ${overdueResult.rows.length}\n`);
    } catch (error) {
      console.error('❌ Reminder cron xatosi:', error);
    }
  });

  console.log(`⏰ SMS eslatma job configured: ${schedule}`);
  if (isDev) {
    console.log('   (Development mode: har 30 daqiqada)');
  } else {
    console.log('   (Production mode: har kuni 09:00 da)');
  }
};

module.exports = { startReminderCron };
