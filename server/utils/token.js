const jwt = require('jsonwebtoken');

// [VIVA: JWT] Token carries the user id + role and expires in 7 days.
exports.signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
