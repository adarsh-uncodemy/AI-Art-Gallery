const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { asyncHandler, ok } = require('../utils/helpers');
const { userSelf } = require('../utils/serializers');

const COOKIE = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.COOKIE_SAMESITE, // use "none" only when the API and site are on different domains (needs HTTPS)
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

const startSession = (res, user) => {
  const token = jwt.sign({ sub: String(user._id) }, env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, COOKIE);
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  startSession(res, user);
  ok(res, { user: userSelf(user) }, 'Account created', 201);
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for unknown email and wrong password, so accounts cannot be probed.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  if (user.status !== 'active') throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended');
  startSession(res, user);
  ok(res, { user: userSelf(user) }, 'Logged in');
});

exports.logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', { ...COOKIE, maxAge: undefined });
  ok(res, {}, 'Logged out');
});

exports.me = asyncHandler(async (req, res) => ok(res, { user: userSelf(req.user) }));
