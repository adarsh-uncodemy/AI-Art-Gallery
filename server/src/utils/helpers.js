const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const ok = (res, data = {}, message = '', status = 200) =>
  res.status(status).json({ success: true, data, message });

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const idOf = (v) => String(v && v._id ? v._id : v);

module.exports = { asyncHandler, ok, escapeRegex, idOf };
