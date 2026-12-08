const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { detectImageType } = require('../utils/fileType');

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new ApiError(400, 'INVALID_FILE', 'Only PNG, JPEG, WebP or GIF images are allowed')),
});

// After multer: confirm the bytes really are an image of an allowed type.
function verifyImage(required) {
  return (req, res, next) => {
    if (!req.file) return required ? next(new ApiError(400, 'FILE_REQUIRED', 'Please choose an image')) : next();
    const real = detectImageType(req.file.buffer);
    if (!real) return next(new ApiError(400, 'INVALID_FILE', 'File content is not a supported image'));
    req.file.mimetype = real;
    next();
  };
}
module.exports = { upload, verifyImage };
