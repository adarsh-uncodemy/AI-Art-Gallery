const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { asyncHandler } = require('../utils/helpers');

async function loadUser(req) {
  const token = req.cookies && req.cookies.token;
  if (!token) return null;
  try {
    const { sub } = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(sub);
    return user && user.status === 'active' ? user : null;
  } catch {
    return null;
  }
}

const requireAuth = asyncHandler(async (req, res, next) => {
  const user = await loadUser(req);
  if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Please log in to continue');
  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  req.user = await loadUser(req);
  next();
});

const requireRole = (role) => (req, res, next) =>
  req.user && req.user.role === role ? next() : next(new ApiError(403, 'FORBIDDEN', 'You do not have permission'));

// Cookie auth needs a CSRF guard: browsers cannot add this header cross-site without a CORS preflight.
const csrfGuard = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With')) return next();
  next(new ApiError(403, 'CSRF_BLOCKED', 'Missing X-Requested-With header'));
};

module.exports = { requireAuth, optionalAuth, requireRole, csrfGuard };
