require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');

const { apiLimiter } = require('./middleware/rateLimiter');
const { startReminderCron } = require('./jobs/reminderCron');

// Routes
const authRoutes = require('./routes/authRoutes');
const groupsRoutes = require('./routes/groupsRoutes');
const studentsRoutes = require('./routes/studentsRoutes');
const lessonsRoutes = require('./routes/lessonsRoutes');
const invoicesRoutes = require('./routes/invoicesRoutes');
const paymentsRoutes = require('./routes/paymentsRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const smsRoutes = require('./routes/smsRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(morgan('dev'));
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API rate limiting
app.use('/api', apiLimiter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/lessons', lessonsRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/sms', smsRoutes);

// Root
app.get('/', (req, res) => {
  res.json({
    message: 'Sinf Boshqaruv Tizimi API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      groups: '/api/groups',
      students: '/api/students',
      lessons: '/api/lessons',
      invoices: '/api/invoices',
      payments: '/api/payments',
      dashboard: '/api/dashboard',
      sms: '/api/sms'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint topilmadi' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Server xatosi',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Server ishga tushdi!`);
  console.log(`   📡 Port: ${PORT}`);
  console.log(`   🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   🔗 URL: http://localhost:${PORT}`);
  console.log(`   📚 API Docs: http://localhost:${PORT}/`);
  
  // Start cron jobs
  if (process.env.NODE_ENV !== 'test') {
    startReminderCron();
  }
  
  console.log(`\n✅ Sistema tayyor!\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

module.exports = app;
