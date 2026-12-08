const env = require('../config/env');

const notFound = (req, res) =>
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found' } });

// One error format for the whole API. Stack traces and internals never reach the client.
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let status = err.status || 500;
  let code = err.code && typeof err.code === 'string' ? err.code : 'SERVER_ERROR';
  let message = err.status ? err.message : 'Something went wrong';

  if (err.name === 'MulterError') {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    code = 'INVALID_FILE';
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller' : 'Invalid upload';
  } else if (err.name === 'CastError') {
    status = 400; code = 'INVALID_ID'; message = 'Invalid id';
  } else if (err.code === 11000) {
    status = 409; code = 'DUPLICATE'; message = 'That record already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; code = 'BAD_JSON'; message = 'Invalid JSON body';
  }
  if (status >= 500 && !env.isTest) console.error(err.stack || err);
  res.status(status).json({ success: false, error: { code: status === 500 ? 'SERVER_ERROR' : code, message } });
}
module.exports = { notFound, errorHandler };
