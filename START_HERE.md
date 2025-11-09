# 🎯 Sinf Boshqaruv Tizimi - Boshlash

## 👋 Xush kelibsiz!

Bu to'liq funksional onlayn sinf va to'lovlarni boshqarish tizimi.

## 📚 Qayerdan boshlash kerak?

### 1️⃣ Tezkor boshlash (5 daqiqa)
👉 **[QUICK_START.md](QUICK_START.md)** ni o'qing

Ushbu faylda:
- PostgreSQL database sozlash
- Backend ishga tushirish
- Frontend ishga tushirish
- Demo hisoblar

### 2️⃣ To'liq ma'lumot
👉 **[README.md](README.md)** ni o'qing

Ushbu faylda:
- Loyiha haqida
- Xususiyatlar ro'yxati
- API documentation
- Texnologiyalar

### 3️⃣ Loyiha tuzilishi
👉 **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** ni o'qing

Ushbu faylda:
- Bajarilgan ishlar
- Fayllar strukturasi
- Funksiyalar ro'yxati
- Statistika

### 4️⃣ Production'ga chiqarish
👉 **[DEPLOY.md](DEPLOY.md)** ni o'qing

Ushbu faylda:
- Render.com deploy
- Heroku deploy
- VPS deploy
- SSL sozlash

## ⚡ Tezkor Yo'l

```bash
# 1. PostgreSQL'da database yaratish
createdb sinf_boshqaruv

# 2. Backend
cd backend
npm install
cp .env.example .env
# .env faylidagi DATABASE_URL ni o'zgartiring!
npm run migrate
npm run seed
npm run dev

# 3. Frontend (yangi terminal)
cd frontend
npm install
cp .env.example .env
npm run dev

# 4. Brauzerda: http://localhost:5173
# Login: admin@sinf.uz / admin123
```

## 📁 Muhim Fayllar

```
📂 magnet sayt/
├── 📄 START_HERE.md          ← Siz shu yerdasiz
├── 📄 QUICK_START.md         ← 5 daqiqada ishga tushirish
├── 📄 README.md              ← To'liq documentation
├── 📄 PROJECT_SUMMARY.md     ← Loyiha xulosasi
├── 📄 DEPLOY.md              ← Production deploy
├── 📂 backend/               ← Node.js API
│   ├── 📄 .env.example       ← Environment sozlamalar
│   ├── 📂 src/
│   │   ├── 📂 db/
│   │   │   ├── schema.sql    ← Database struktura
│   │   │   ├── migrate.js    ← Migration script
│   │   │   └── seed.js       ← Demo data
│   │   └── server.js         ← Backend entry point
│   └── postman_collection.json ← API tests
└── 📂 frontend/              ← React UI
    ├── 📄 .env.example       ← Frontend sozlamalar
    └── 📂 src/
        ├── App.jsx           ← Main app
        ├── 📂 pages/         ← Sahifalar
        └── 📂 components/    ← Komponentlar
```

## 🎯 Demo Hisoblar

Tizimga kirganingizdan so'ng quyidagi hisoblardan foydalaning:

| Rol | Email | Parol |
|-----|-------|-------|
| **Admin** | admin@sinf.uz | admin123 |
| **O'qituvchi** | teacher1@sinf.uz | teacher123 |
| **O'quvchi** | student1@sinf.uz | student123 |

## ✨ Asosiy Funksiyalar

✅ Dashboard - Statistika va grafiklar  
✅ Guruhlar - Guruhlarni boshqarish  
✅ O'quvchilar - O'quvchilarni qo'shish va tahrirlash  
✅ Darslar - Dars rejalari va davomat  
✅ Invoices - To'lovlar va hisob-kitob  
✅ SMS - Avtomatik eslatmalar  
✅ Export - CSV/PDF yuklab olish  

## 🆘 Yordam kerakmi?

- 📧 Email: support@sinf.uz
- 📖 Documentation: README.md
- 🚀 Quick Start: QUICK_START.md
- 🌐 Deploy: DEPLOY.md

## 🎓 Qo'shimcha Resurslar

- **Backend API**: http://localhost:5000
- **Frontend**: http://localhost:5173
- **Postman Collection**: `backend/postman_collection.json`
- **Database Schema**: `backend/src/db/schema.sql`

---

## ✅ Keyingi Qadamlar

1. ✅ QUICK_START.md ni o'qing va loyihani ishga tushiring
2. ✅ Admin hisobi bilan tizimga kiring
3. ✅ Guruh va o'quvchi qo'shing
4. ✅ Invoice va to'lovlarni test qiling
5. ✅ DEPLOY.md orqali production'ga chiqaring

**Muvaffaqiyatlar! 🚀**

---

**💻 Yaratuvchi: Shomurotov Artur**
