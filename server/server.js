require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const bcrypt = require('bcryptjs');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');
const User = require('./models/User');
const ReminderDelivery = require('./models/ReminderDelivery');
const ReminderRun = require('./models/ReminderRun');
const seedDemoData = require('./utils/seedDemoData');
const { startReminderScheduler } = require('./utils/reminderScheduler');

const app = express();

// Honour the X-Forwarded-For header so req.ip reflects the real client IP
// behind Render / other single-proxy deployments. Needed by the rate limiter.
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);
if (!allowedOrigins.length) {
  console.warn('⚠️  CLIENT_URL is not set. CORS will allow all origins (*). Set CLIENT_URL in production.');
}
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || !allowedOrigins.length) return callback(null, true);

    const normalizedOrigin = origin.replace(/\/$/, '');
    const isLocalDevelopmentOrigin = process.env.NODE_ENV !== 'production'
      && /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(normalizedOrigin);

    if (allowedOrigins.includes(normalizedOrigin) || isLocalDevelopmentOrigin) {
      return callback(null, true);
    }
    return callback(new Error('Origin is not allowed by CORS'));
  },
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.get('/', (req, res) => res.json({ status: 'WarrantyVault API is running 🛡️' }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/documents', require('./routes/documentRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/internal', require('./routes/internalRoutes'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function seedAdmin() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return;
  const email = process.env.ADMIN_EMAIL.toLowerCase();
  const exists = await User.findOne({ email });
  if (!exists) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
    await User.create({ name: 'Administrator', email, password: hash, role: 'admin' });
    console.log('👑 Admin user created:', email);
  }
}

async function startServer() {
  await connectDB();
  await Promise.all([ReminderDelivery.createIndexes(), ReminderRun.createIndexes()]);
  await seedDemoData();
  await seedAdmin();
  if ((process.env.REMINDER_SCHEDULER_ENABLED || 'true').trim().toLowerCase() === 'false') {
    console.log('In-process reminder scheduler disabled; use the dedicated scheduled job.');
  } else {
    startReminderScheduler();
  }
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
}

startServer().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});