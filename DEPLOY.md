# 🚀 Deployment Guide

Bu faylda loyihani production muhitiga deploy qilish bo'yicha ko'rsatmalar keltirilgan.

## 📋 Talab et iladigan narsalar

- Node.js 18+
- PostgreSQL 14+
- Twilio account (SMS uchun)
- Click/Payme merchant account (to'lovlar uchun)

## 🌐 Render.com'ga Deploy Qilish

### Backend Deploy

1. [Render.com](https://render.com)'ga kiring

2. **New** > **Web Service** tugmasini bosing

3. GitHub repository'ni ulang

4. Quyidagi sozlamalarni kiriting:
   - **Name**: sinf-boshqaruv-api
   - **Environment**: Node
   - **Build Command**: `cd backend && npm install`
   - **Start Command**: `cd backend && npm start`
   - **Instance Type**: Free yoki Starter

5. **Environment Variables** qo'shing:
   ```
   DATABASE_URL=<render_postgres_url>
   JWT_SECRET=<random_32_char_string>
   TWILIO_ACCOUNT_SID=<your_sid>
   TWILIO_AUTH_TOKEN=<your_token>
   TWILIO_PHONE_NUMBER=<your_number>
   CLICK_MERCHANT_ID=<your_id>
   CLICK_SERVICE_ID=<your_id>
   CLICK_SECRET_KEY=<your_key>
   PAYME_MERCHANT_ID=<your_id>
   PAYME_SECRET_KEY=<your_key>
   FRONTEND_URL=https://your-frontend-url.onrender.com
   NODE_ENV=production
   TZ=Asia/Tashkent
   ```

6. **Create Web Service** tugmasini bosing

7. PostgreSQL Database qo'shing:
   - Dashboard > **New** > **PostgreSQL**
   - Database nomini kiriting
   - **Create Database** bosing
   - Internal Database URL'ni oling va `DATABASE_URL` ga qo'ying

8. Database migration:
   - Render Dashboard > **Shell** tab
   - `npm run migrate` buyrug'ini bajaring
   - `npm run seed` buyrug'ini bajaring (demo data)

### Frontend Deploy

1. Render.com'da **New** > **Static Site** tugmasini bosing

2. Sozlamalar:
   - **Name**: sinf-boshqaruv-frontend
   - **Build Command**: `cd frontend && npm install && npm run build`
   - **Publish Directory**: `frontend/dist`

3. **Environment Variables**:
   ```
   VITE_API_URL=https://your-backend-url.onrender.com/api
   ```

4. **Create Static Site** tugmasini bosing

## 🎯 Heroku'ga Deploy Qilish

### Backend

```bash
# Heroku CLI o'rnating
# https://devcenter.heroku.com/articles/heroku-cli

# Login
heroku login

# App yarating
heroku create sinf-boshqaruv-api

# PostgreSQL qo'shing
heroku addons:create heroku-postgresql:hobby-dev

# Environment variables
heroku config:set JWT_SECRET=your_secret
heroku config:set TWILIO_ACCOUNT_SID=your_sid
heroku config:set TWILIO_AUTH_TOKEN=your_token
heroku config:set TWILIO_PHONE_NUMBER=your_number
heroku config:set FRONTEND_URL=https://your-frontend.herokuapp.com
heroku config:set NODE_ENV=production

# Deploy
git subtree push --prefix backend heroku main

# Migration
heroku run npm run migrate
heroku run npm run seed
```

### Frontend

```bash
# Buildpack qo'shing
heroku create sinf-boshqaruv-frontend
heroku buildpacks:set heroku/nodejs

# Environment variables
heroku config:set VITE_API_URL=https://your-backend.herokuapp.com/api

# Deploy
git subtree push --prefix frontend heroku main
```

## 🔧 VPS (Ubuntu/Debian) ga Deploy

### 1. Server tayyorlash

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Node.js o'rnatish
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# PostgreSQL o'rnatish
sudo apt install postgresql postgresql-contrib -y

# PM2 o'rnatish (process manager)
sudo npm install -g pm2

# Nginx o'rnatish
sudo apt install nginx -y
```

### 2. PostgreSQL sozlash

```bash
sudo -u postgres psql

CREATE DATABASE sinf_boshqaruv;
CREATE USER sinf_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE sinf_boshqaruv TO sinf_user;
\q
```

### 3. Loyihani clone qilish

```bash
cd /var/www
git clone <your-repo-url>
cd "magnet sayt"

# Backend
cd backend
npm install
npm run migrate
npm run seed

# Frontend
cd ../frontend
npm install
npm run build
```

### 4. PM2 bilan backend ishga tushirish

```bash
cd /var/www/magnet\ sayt/backend

# .env faylini yarating
nano .env
# Kerakli ma'lumotlarni kiriting

# PM2 bilan ishga tushiring
pm2 start src/server.js --name sinf-api

# Startup scriptni yarating
pm2 startup
pm2 save
```

### 5. Nginx sozlash

```bash
sudo nano /etc/nginx/sites-available/sinf
```

Quyidagi konfiguratsiyani kiriting:

```nginx
# Backend
server {
    listen 80;
    server_name api.yourdom ain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Frontend
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/magnet\ sayt/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

```bash
# Nginx aktivlashtirish
sudo ln -s /etc/nginx/sites-available/sinf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. SSL (HTTPS) qo'shish

```bash
# Certbot o'rnatish
sudo apt install certbot python3-certbot-nginx -y

# SSL sertifikat olish
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com

# Avtomatik yangilanish
sudo certbot renew --dry-run
```

## 🔐 Security Checklist

- [ ] `.env` faylidagi barcha secret'larni o'zgartiring
- [ ] PostgreSQL parolini murakkab qiling
- [ ] HTTPS'ni yoqing (production)
- [ ] CORS sozlamalarini tekshiring
- [ ] Rate limiting ishlayotganini tekshiring
- [ ] Database backup sozlang
- [ ] Log monitoring sozlang

## 📊 Monitoring

### PM2 logs

```bash
pm2 logs sinf-api
pm2 monit
```

### Database backup

```bash
# Backup
pg_dump sinf_boshqaruv > backup_$(date +%Y%m%d).sql

# Restore
psql sinf_boshqaruv < backup_20250109.sql
```

## 🔄 Updates

```bash
# Backend
cd /var/www/magnet\ sayt/backend
git pull
npm install
npm run migrate
pm2 restart sinf-api

# Frontend
cd /var/www/magnet\ sayt/frontend
git pull
npm install
npm run build
```

## 🆘 Troubleshooting

### Backend ishlamayapti

```bash
# Logs ko'rish
pm2 logs sinf-api

# Restart
pm2 restart sinf-api

# Database ulanishi
psql -U sinf_user -d sinf_boshqaruv
```

### Frontend build xatosi

```bash
cd frontend
rm -rf node_modules
npm install
npm run build
```

### SMS yuborilmayapti

- Twilio credentials'ni tekshiring
- Account balance'ni tekshiring
- Phone number verify qilinganini tekshiring

## 📞 Support

Muammolar bo'lsa: support@sinf.uz

---

**💻 Yaratuvchi: Shomurotov Artur**
