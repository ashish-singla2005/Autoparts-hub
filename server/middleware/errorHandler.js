const multer = require('multer');
const logger = require('../utils/logger');
const AppError = require('../utils/AppError');

exports.notFound = (req, res, next) => next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

// Central error handler: converts every error into a consistent JSON response.
// eslint-disable-next-line no-unused-vars
// [VIVA: ERROR HANDLING] One place that turns every error into a clean JSON response.
exports.errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;

  if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image too large (max 2 MB).' : err.message;
  } else if (err.code === 11000) {
    status = 409;
    message = `Duplicate value for ${Object.keys(err.keyValue || {}).join(', ')}.`;
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === 'ValidationError') {
    status = 422;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  }

  if (status >= 500) logger.error(`${req.method} ${req.originalUrl} -> ${err.stack || err}`);
  else logger.warn(`${req.method} ${req.originalUrl} -> ${status} ${message}`);

  res.status(status).json({
    success: false,
    message: status >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
    ...(err.details && { errors: err.details }),
  });
};
