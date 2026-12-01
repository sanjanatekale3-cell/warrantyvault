const router = require('express').Router();
const protect = require('../middleware/auth');
const demoReadOnly = require('../middleware/demoReadOnly');
const rateLimit = require('../middleware/rateLimit');
const { register, login, demoLogin, me, updatePreferences } = require('../controllers/authController');

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10 });
const demoLoginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.post('/demo', demoLoginLimiter, demoLogin);
router.get('/me', protect, me);
router.put('/preferences', protect, demoReadOnly, updatePreferences);

module.exports = router;