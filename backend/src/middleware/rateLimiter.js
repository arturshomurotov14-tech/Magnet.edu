const rateLimit = require('express-rate-limit');

// Auth endpoints uchun rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 daqiqa
  max: 15, // 15 ta so'rov
  message: 'Juda ko\'p urinish. Iltimos, keyinroq qayta urinib ko\'ring',
  standardHeaders: true,
  legacyHeaders: false,
});

// API endpoints uchun umumiy rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 daqiqa
  max: 200, // 200 ta so'rov
  message: 'So\'rovlar soni chegaradan oshdi. Iltimos, keyinroq qayta urinib ko\'ring',
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  authLimiter,
  apiLimiter
};
