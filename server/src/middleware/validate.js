const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] || {});
  if (!result.success) {
    const msg = result.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ');
    return next(new ApiError(400, 'VALIDATION_ERROR', msg));
  }
  req[source] = result.data;
  next();
};

const validId = (name = 'id') => (req, res, next) =>
  mongoose.isValidObjectId(req.params[name]) ? next() : next(new ApiError(400, 'INVALID_ID', 'Invalid id'));

// Remove keys such as "$where" or "a.b" so request data cannot become Mongo operators.
function clean(obj) {
  if (!obj || typeof obj !== 'object') return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) delete obj[key];
    else clean(obj[key]);
  }
}
const sanitize = (req, res, next) => { clean(req.body); clean(req.query); clean(req.params); next(); };

module.exports = { validate, validId, sanitize };
