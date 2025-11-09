const bcrypt = require('bcrypt');
const db = require('./index');

async function seed() {
  try {
    console.log('🌱 Sample data yuklanmoqda...');

    // Admin foydalanuvchi
    const adminPassword = await bcrypt.hash('admin123', 10);
    const adminResult = await db.query(
      `INSERT INTO users (email, password_hash, full_name, role, phone) 
       VALUES ($1, $2, $3, $4, $5) 
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      ['admin@sinf.uz', adminPassword, 'Admin Adminov', 'admin', '+998901234567']
    );

    // 3 ta o'qituvchi
    const teacherPassword = await bcrypt.hash('teacher123', 10);
    const teachers = [
      ['teacher1@sinf.uz', 'Aziza Karimova', '+998901234568'],
      ['teacher2@sinf.uz', 'Bobur Rahimov', '+998901234569'],
      ['teacher3@sinf.uz', 'Dilnoza Saidova', '+998901234570']
    ];

    const teacherIds = [];
    for (const [email, name, phone] of teachers) {
      const result = await db.query(
        `INSERT INTO users (email, password_hash, full_name, role, phone) 
         VALUES ($1, $2, $3, $4, $5) 
         ON CONFLICT (email) DO NOTHING
         RETURNING id`,
        [email, teacherPassword, name, 'teacher', phone]
      );
      if (result.rows[0]) teacherIds.push(result.rows[0].id);
    }

    console.log(`✅ ${teacherIds.length} ta o'qituvchi yaratildi`);

    // 5 ta guruh
    const groups = [
      ['Boshlang\'ich guruh A', teacherIds[0], 'Dushanba, Chorshanba, Juma 14:00'],
      ['O\'rta guruh B', teacherIds[0], 'Seshanba, Payshanba 15:00'],
      ['Yuqori guruh A', teacherIds[1], 'Dushanba, Chorshanba, Juma 16:00'],
      ['IELTS tayyorlov', teacherIds[1], 'Seshanba, Payshanba, Shanba 10:00'],
      ['Konversatsiya guruhi', teacherIds[2], 'Har kuni 18:00']
    ];

    const groupIds = [];
    for (const [name, teacherId, description] of groups) {
      const result = await db.query(
        `INSERT INTO groups (name, teacher_id, description) 
         VALUES ($1, $2, $3) 
         RETURNING id`,
        [name, teacherId, description]
      );
      groupIds.push(result.rows[0].id);
    }

    console.log(`✅ ${groupIds.length} ta guruh yaratildi`);

    // 30 ta o'quvchi (har guruhda 6 tadan)
    const studentPassword = await bcrypt.hash('student123', 10);
    const firstNames = ['Ali', 'Aziz', 'Bekzod', 'Dilshod', 'Eldor', 'Farrux', 'Gulnora', 'Hilola', 
                        'Iroda', 'Jamila', 'Kamola', 'Lobar', 'Malika', 'Nodira', 'Oydin'];
    const lastNames = ['Aliyev', 'Karimov', 'Rahimov', 'Saidov', 'Toshmatov', 'Usmanov', 
                       'Yusupov', 'Qodirov', 'Hamidov', 'Sharipov'];
    
    let studentCount = 0;
    let phoneNumber = 998901111111;

    for (let groupIndex = 0; groupIndex < groupIds.length; groupIndex++) {
      for (let i = 0; i < 6; i++) {
        const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
        const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
        const fullName = `${firstName} ${lastName}`;
        const email = `student${studentCount + 1}@sinf.uz`;
        const phone = `+${phoneNumber++}`;
        const monthlyFee = [300000, 350000, 400000, 450000, 500000][groupIndex];
        const paymentDay = Math.floor(Math.random() * 25) + 1; // 1-25 oralig'ida

        // User yaratish
        const userResult = await db.query(
          `INSERT INTO users (email, password_hash, full_name, role, phone) 
           VALUES ($1, $2, $3, $4, $5) 
           RETURNING id`,
          [email, studentPassword, fullName, 'student', phone]
        );

        // Student yaratish
        await db.query(
          `INSERT INTO students (user_id, full_name, phone, email, group_id, monthly_fee, payment_day, parent_name, parent_phone) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            userResult.rows[0].id,
            fullName,
            phone,
            email,
            groupIds[groupIndex],
            monthlyFee,
            paymentDay,
            `${firstName}ning ota-onasi`,
            `+${phoneNumber++}`
          ]
        );

        studentCount++;
      }
    }

    console.log(`✅ ${studentCount} ta o'quvchi yaratildi`);

    // Joriy oy uchun lesson plans yaratish
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    for (const groupId of groupIds) {
      const totalLessons = [12, 8, 12, 12, 20][groupIds.indexOf(groupId)]; // Har xil
      
      await db.query(
        `INSERT INTO lesson_plans (group_id, year, month, total_lessons) 
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (group_id, year, month) DO NOTHING`,
        [groupId, currentYear, currentMonth, totalLessons]
      );
    }

    console.log('✅ Joriy oy uchun dars rejalar yaratildi');

    // Har bir o'quvchi uchun invoice yaratish
    const students = await db.query('SELECT id, monthly_fee, payment_day FROM students');
    
    for (const student of students.rows) {
      const dueDate = new Date(currentYear, currentMonth - 1, student.payment_day);
      
      await db.query(
        `INSERT INTO invoices (student_id, year, month, amount_due, due_date, billing_type) 
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (student_id, year, month) DO NOTHING`,
        [student.id, currentYear, currentMonth, student.monthly_fee, dueDate, 'fixed']
      );
    }

    console.log('✅ Joriy oy uchun invoices yaratildi');

    // Bir nechta to'lovlarni simulyatsiya qilish
    const invoices = await db.query(
      'SELECT id, amount_due FROM invoices ORDER BY RANDOM() LIMIT 15'
    );

    for (const invoice of invoices.rows) {
      const paymentAmount = Math.random() > 0.3 ? invoice.amount_due : invoice.amount_due / 2;
      
      await db.query(
        `INSERT INTO payments (invoice_id, amount, payment_method) 
         VALUES ($1, $2, $3)`,
        [invoice.id, paymentAmount, ['cash', 'click', 'payme'][Math.floor(Math.random() * 3)]]
      );

      // Invoice'ni yangilash
      const status = paymentAmount >= invoice.amount_due ? 'paid' : 'partial';
      await db.query(
        `UPDATE invoices SET amount_paid = $1, status = $2 WHERE id = $3`,
        [paymentAmount, status, invoice.id]
      );
    }

    console.log('✅ Sample to\'lovlar yaratildi');

    // Bir necha SMS log
    const sampleSMS = await db.query(`
      SELECT i.id, s.phone 
      FROM invoices i 
      JOIN students s ON i.student_id = s.id 
      WHERE i.status IN ('unpaid', 'partial')
      LIMIT 5
    `);

    for (const sms of sampleSMS.rows) {
      await db.query(
        `INSERT INTO sms_logs (phone, message, status, invoice_id) 
         VALUES ($1, $2, $3, $4)`,
        [
          sms.phone,
          'Hurmatli o\'quvchi! Sizning oylik to\'lovingiz muddati yetdi. Iltimos, to\'lovni amalga oshiring.',
          'sent',
          sms.id
        ]
      );
    }

    console.log('✅ Sample SMS logs yaratildi');
    console.log('\n🎉 Barcha sample data muvaffaqiyatli yuklandi!');
    console.log('\n📊 Statistika:');
    console.log(`   - Foydalanuvchilar: ${1 + teacherIds.length + studentCount}`);
    console.log(`   - Guruhlar: ${groupIds.length}`);
    console.log(`   - O'quvchilar: ${studentCount}`);
    console.log(`   - Invoices: ${students.rows.length}`);
    console.log(`   - To'lovlar: ${invoices.rows.length}`);
    console.log('\n🔐 Demo login ma\'lumotlari:');
    console.log('   Admin: admin@sinf.uz / admin123');
    console.log('   O\'qituvchi: teacher1@sinf.uz / teacher123');
    console.log('   O\'quvchi: student1@sinf.uz / student123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed xatosi:', error);
    process.exit(1);
  }
}

seed();
