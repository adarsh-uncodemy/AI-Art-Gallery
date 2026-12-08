const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const make = (windowMs, max, message) =>
  rateLimit({
    windowMs, max: env.isTest ? 10000 : max, standardHeaders: true, legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message } }),
  });

module.exports = {
  authLimiter: make(15 * 60 * 1000, 30, 'Too many attempts. Try again in a few minutes.'),
  generationLimiter: make(60 * 1000, 6, 'Too many generation requests. Wait a minute.'),
  commentLimiter: make(60 * 1000, 20, 'You are commenting too fast.'),
  reportLimiter: make(60 * 60 * 1000, 20, 'Too many reports. Try again later.'),
  apiLimiter: make(60 * 1000, 300, 'Too many requests.'),
};
