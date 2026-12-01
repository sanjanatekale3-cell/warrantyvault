const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { DEMO_EMAIL } = require('../config/demo');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    if (!normalizedName || !normalizedEmail || typeof password !== 'string' || !password)
      return res.status(400).json({ message: 'Name, email and password are required' });
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) return res.status(400).json({ message: 'An account with this email already exists' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: normalizedName, email: normalizedEmail, password: hash });

    res.status(201).json({ token: signToken(user._id), user: user.toSafeObject() });
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || typeof password !== 'string' || !password)
      return res.status(400).json({ message: 'Email and password are required' });

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

    res.json({ token: signToken(user._id), user: user.toSafeObject() });
  } catch (err) { next(err); }
};

exports.demoLogin = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: DEMO_EMAIL, isDemo: true });
    if (!user) return res.status(503).json({ message: 'The demo account is not available right now' });

    res.json({ token: signToken(user._id), user: user.toSafeObject() });
  } catch (err) { next(err); }
};

exports.me = async (req, res) => res.json({ user: req.user.toSafeObject() });

exports.updatePreferences = async (req, res, next) => {
  try {
    const { emailReminders, reminderDays } = req.body;

    if (emailReminders !== undefined) {
      if (typeof emailReminders !== 'boolean')
        return res.status(400).json({ message: 'Email reminders must be true or false' });
      req.user.emailReminders = emailReminders;
    }

    if (reminderDays !== undefined) {
      const n = Number(reminderDays);
      if (!Number.isInteger(n) || n < 1 || n > 90)
        return res.status(400).json({ message: 'Reminder days must be a whole number between 1 and 90' });
      req.user.reminderDays = n;
    }

    await req.user.save();
    res.json({ user: req.user.toSafeObject() });
  } catch (err) { next(err); }
};
