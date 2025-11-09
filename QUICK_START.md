# ⚡ Quick Start Guide

5 daqiqada loyihani ishga tushiring!

## 📋 1. Talablar

- ✅ Node.js 18+ ([Yuklab olish](https://nodejs.org/))
- ✅ PostgreSQL 14+ ([Yuklab olish](https://www.postgresql.org/download/))
- ✅ Git

## 🚀 2. O'rnatish (5 daqiqa)

### Step 1: PostgreSQL database yaratish

```bash
# PostgreSQL'ga kiring
psql -U postgres

# Database yaratish
CREATE DATABASE sinf_boshqaruv;

# Chiqish
\q
```

### Step 2: Backend sozlash

```bash
# Backend papkasiga kiring
cd backend

# Dependencies o'rnatish
npm install

# .env faylini yaratish
copy .env.example .env    # Windows
# yoki
cp .env.example .env      # Mac/Linux

# .env faylini tahrirlang (faqat DATABASE_URL ni o'zgartiring)
# DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/sinf_boshqaruv

# Database migration
npm run migrate

# Demo data yuklash
npm run seed

# Serverni ishga tushirish
npm run dev
```

✅ Backend tayyor: http://localhost:5000

### Step 3: Frontend sozlash

Yangi terminal oching:

```bash
# Frontend papkasiga kiring
cd frontend

# Dependencies o'rnatish
npm install

# .env faylini yaratish
copy .env.example .env    # Windows
# yoki
cp .env.example .env      # Mac/Linux

# Frontend ishga tushirish
npm run dev
```

✅ Frontend tayyor: http://localhost:5173

## 🎉 3. Tizimga kirish

Brauzerda http://localhost:5173 ni oching

### Demo hisoblar:

| Rol | Email | Parol | Imkoniyatlar |
|-----|-------|-------|--------------|
| **Admin** | admin@sinf.uz | admin123 | Barcha funksiyalar |
| **O'qituvchi** | teacher1@sinf.uz | teacher123 | O'z guruhini boshqarish |
| **O'quvchi** | student1@sinf.uz | student123 | Faqat ko'rish |

## 📱 4. Asosiy Funksiyalar

### Admin:
1. **Dashboard** - Statistika va grafiklar
2. **Guruhlar** - Yangi guruh yaratish
3. **O'quvchilar** - O'quvchi qo'shish
4. **Invoices** - To'lovlarni ko'rish
5. **SMS Logs** - Yuborilgan SMS'larni ko'rish
6. **Export** - CSV/PDF yuklab olish

### O'qituvchi:
1. O'z guruhidagi o'quvchilarni boshqarish
2. Davomat belgilash
3. Invoices va to'lovlarni ko'rish

### O'quvchi:
1. O'z profilini ko'rish
2. O'z to'lovlarini ko'rish

## 🧪 5. Test qilish

### Backend API test:

```bash
cd backend
npm test
```

### Postman bilan test:

1. Postman'ni oching
2. `backend/postman_collection.json` ni import qiling
3. "Login - Admin" request'ini yuboring
4. Boshqa endpoint'larni test qiling

## 🔧 6. SMS va To'lov sozlamalari (ixtiyoriy)

### SMS (Twilio):
1. [Twilio Console](https://console.twilio.com)'ga kiring
2. Account SID, Auth Token va Phone Number oling
3. `backend/.env` fayliga qo'shing:
```env
TWILIO_ACCOUNT_SID=your_sid
TWILIO_AUTH_TOKEN=your_token
TWILIO_PHONE_NUMBER=+998901234567
```

### Click to'lov:
```env
CLICK_MERCHANT_ID=your_merchant_id
CLICK_SERVICE_ID=your_service_id
CLICK_SECRET_KEY=your_secret_key
```

## ❓ Muammolar va yechimlar

### Database ulanmayapti?
```bash
# PostgreSQL ishga tushganini tekshiring
psql -U postgres -c "SELECT version();"

# Database mavjudligini tekshiring
psql -U postgres -c "\l"
```

### Port band?
Backend `.env` da `PORT=5000` ni o'zgartiring (masalan, 5001)

### Frontend API'ga ulanmayapti?
Frontend `.env` da `VITE_API_URL` ni tekshiring

## 📚 Keyingi qadamlar

1. **Database Schema** - `backend/src/db/schema.sql` ni o'rganing
2. **API Documentation** - `backend/postman_collection.json` ni ko'ring
3. **Deploy** - `DEPLOY.md` faylini o'qing
4. **Customization** - O'z ehtiyojlaringizga moslang

## 🆘 Yordam

- Email: support@sinf.uz
- Documentation: README.md
- Deployment: DEPLOY.md

---

**🎯 Muvaffaqiyatlar! Savollar bo'lsa, murojaat qiling.**

---

**💻 Yaratuvchi: Shomurotov Artur**
