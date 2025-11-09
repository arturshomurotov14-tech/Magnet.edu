# 🎓 Sinf Boshqaruv Tizimi

To'liq funksional onlayn sinf va oylik to'lovlarni boshqaruvchi web ilova.

## 📋 Xususiyatlar

- ✅ **Rollar**: Admin, O'qituvchi, O'quvchi/Ota-ona
- ✅ **Guruhlar boshqaruvi**: Guruh yaratish, o'qituvchi biriktirish
- ✅ **Davomat**: Har darsga qatnashgan o'quvchilarni belgilash
- ✅ **Invoices**: Avtomatik oylik hisob-kitob
- ✅ **SMS eslatmalar**: Kechikkan to'lovlar uchun avtomatik SMS
- ✅ **To'lov integratsiyasi**: Click/Payme/Stripe
- ✅ **Dashboard**: Grafik va hisobotlar
- ✅ **Export**: CSV va PDF formatida

## 🛠 Texnologiyalar

**Frontend:**
- React (Vite)
- React Router
- Tailwind CSS
- Recharts (grafiklar)
- Axios

**Backend:**
- Node.js + Express
- PostgreSQL
- JWT authentication
- bcrypt (parol hashlash)
- Twilio (SMS)
- node-cron (avtomatik vazifalar)
- PDFKit (PDF export)

## 🚀 Tezkor Ishga Tushirish

### 1. Talablar
- Node.js 18+ va npm
- PostgreSQL 14+

### 2. O'rnatish

```bash
# Loyihani clone qiling
git clone <repo-url>
cd "magnet sayt"

# Backend o'rnatish
cd backend
npm install

# Frontend o'rnatish
cd ../frontend
npm install
```

### 3. Database sozlash

```bash
# PostgreSQL'da database yarating
createdb sinf_boshqaruv

# Backend papkasida migrations ishga tushiring
cd backend
npm run migrate

# Sample data yuklash (ixtiyoriy)
npm run seed
```

### 4. Environment o'zgaruvchilarini sozlash

**backend/.env:**
```env
# Server
PORT=5000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/sinf_boshqaruv

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-characters

# Twilio SMS
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=+998901234567

# Payment (Click)
CLICK_MERCHANT_ID=your_merchant_id
CLICK_SERVICE_ID=your_service_id
CLICK_SECRET_KEY=your_secret_key

# Payment (Payme)
PAYME_MERCHANT_ID=your_merchant_id
PAYME_SECRET_KEY=your_secret_key

# Frontend URL
FRONTEND_URL=http://localhost:5173
```

**frontend/.env:**
```env
VITE_API_URL=http://localhost:5000/api
```

### 5. Ishga tushirish

```bash
# Backend (terminal 1)
cd backend
npm run dev

# Frontend (terminal 2)
cd frontend
npm run dev
```

Frontend: http://localhost:5173
Backend API: http://localhost:5000

## 👤 Demo Foydalanuvchilar

Seed data yuklanganda quyidagi foydalanuvchilar yaratiladi:

| Email | Parol | Rol |
|-------|-------|-----|
| admin@sinf.uz | admin123 | Admin |
| teacher1@sinf.uz | teacher123 | O'qituvchi |
| student1@sinf.uz | student123 | O'quvchi |

## 📚 API Documentation

API endpoints Postman collection: `backend/postman_collection.json`

### Asosiy Endpoints

#### Authentication
- `POST /api/auth/login` - Kirish
- `POST /api/auth/register` - Ro'yxatdan o'tish (faqat admin)
- `GET /api/auth/me` - Joriy foydalanuvchi

#### Guruhlar
- `GET /api/groups` - Barcha guruhlar
- `POST /api/groups` - Guruh yaratish (admin)
- `GET /api/groups/:id` - Guruh ma'lumotlari
- `PUT /api/groups/:id` - Guruh tahrirlash
- `DELETE /api/groups/:id` - Guruh o'chirish

#### O'quvchilar
- `GET /api/students` - Barcha o'quvchilar
- `POST /api/students` - O'quvchi qo'shish
- `GET /api/students/:id` - O'quvchi ma'lumotlari
- `PUT /api/students/:id` - O'quvchi tahrirlash

#### Darslar va Davomat
- `POST /api/lessons` - Oylik dars rejalari yaratish
- `POST /api/attendance` - Davomat belgilash
- `GET /api/attendance/:groupId/:year/:month` - Davomat ko'rish

#### Invoices va To'lovlar
- `GET /api/invoices/:year/:month` - Oylik invoices
- `GET /api/invoices/overdue` - Kechikkan to'lovlar
- `POST /api/payments/webhook` - To'lov webhook (Click/Payme)

#### Dashboard
- `GET /api/dashboard/stats` - Umumiy statistika
- `GET /api/dashboard/reports/:year/:month` - Oylik hisobot
- `GET /api/dashboard/export/csv` - CSV export
- `GET /api/dashboard/export/pdf` - PDF export

#### SMS
- `GET /api/sms/logs` - SMS tarixini ko'rish

## 🗄 Database Schema

```
users (id, email, password_hash, full_name, role, phone)
groups (id, name, teacher_id, created_at)
students (id, full_name, phone, email, group_id, monthly_fee, payment_day)
lesson_plans (id, group_id, year, month, total_lessons)
attendance (id, student_id, lesson_plan_id, lesson_date, present)
invoices (id, student_id, year, month, amount_due, amount_paid, status, due_date)
payments (id, invoice_id, amount, payment_date, payment_method, transaction_id)
sms_logs (id, phone, message, sent_at, status, invoice_id)
```

## 🔐 Security

- Parollar bcrypt bilan hashlangan (10 rounds)
- JWT token'lar (24 soat amal qiladi)
- Rate limiting auth endpoints'larda (15 so'rov/15 daqiqa)
- Input validation barcha endpoints'larda
- SQL injection himoyasi (parameterized queries)
- CORS sozlamalari
- Helmet.js security headers

## 📱 SMS Integration

**Twilio sozlash:**
1. [Twilio Console](https://console.twilio.com)'ga kiring
2. Phone Number oling
3. Account SID va Auth Token'ni `.env`ga qo'shing

**O'zbekiston SMS provayderiga o'tkazish:**
Faylni o'zgartiring: `backend/src/services/smsService.js`

## 💳 To'lov Integration

### Click
1. [Click Merchant](https://my.click.uz) da ro'yxatdan o'ting
2. Merchant ID va Secret Key oling
3. Webhook URL: `https://yourapp.com/api/payments/webhook/click`

### Payme
1. [Payme Business](https://business.payme.uz) da ro'yxatdan o'ting
2. Merchant ID va Secret Key oling
3. Callback URL: `https://yourapp.com/api/payments/webhook/payme`

## 🚀 Production Deploy

### Render.com

1. Render.com'da yangi Web Service yarating
2. GitHub repo'ni ulang
3. Build Command: `cd backend && npm install`
4. Start Command: `cd backend && npm start`
5. Environment variables qo'shing
6. PostgreSQL database yarating (Render)

### Heroku

```bash
# Heroku CLI o'rnatilgan bo'lsin
heroku create sinf-boshqaruv
heroku addons:create heroku-postgresql:hobby-dev
heroku config:set JWT_SECRET=your_secret
heroku config:set TWILIO_ACCOUNT_SID=your_sid
# ... boshqa env variables
git push heroku main
heroku run npm run migrate
```

## 🧪 Testing

```bash
# Backend unit tests
cd backend
npm test

# Test coverage
npm run test:coverage

# E2E tests (Postman)
npm run test:postman
```

## 📊 Cron Jobs

Avtomatik SMS eslatmalar har kuni 09:00 da ishga tushadi (O'zbekiston vaqti).

Sozlash: `backend/src/jobs/reminderCron.js`

```javascript
// Har kuni 09:00
cron.schedule('0 9 * * *', async () => { ... })
```

## 🎨 Frontend Screenshots

(Screenshots qo'shiladi ishlab chiqish jarayonida)

## 📝 License

MIT

## 🤝 Support

Savollar uchun: support@sinf.uz

---

**💻 Yaratuvchi: Shomurotov Artur**
