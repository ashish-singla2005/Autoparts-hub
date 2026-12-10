const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

// [VIVA: VALIDATION] Collects express-validator errors and returns 422 with field messages.
module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new AppError('Validation failed', 422, details));
};
