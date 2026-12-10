const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');
const logger = require('../utils/logger');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, avatar: u.avatar, wishlist: u.wishlist });

// [VIVA: AUTHENTICATION] Register: duplicate check, password hashed by User model, JWT returned.
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new AppError('An account with this email already exists.', 409);
  // role is NEVER taken from the request body -> no privilege escalation
  const user = await User.create({ name, email, password });
  logger.info(`New user registered: ${user.email}`);
  res.status(201).json({ success: true, token: signToken(user), user: publicUser(user) });
});

// [VIVA: AUTHENTICATION] Login: bcrypt.compare(password, hash) then sign a JWT.
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    logger.warn(`Failed login attempt for ${email}`);
    throw new AppError('Invalid email or password.', 401);
  }
  res.json({ success: true, token: signToken(user), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
});

// multer puts the file on req.file; we store its public path in the user document.
exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please attach an image in the "avatar" field.', 400);
  if (req.user.avatar?.startsWith('/uploads/')) {
    fs.unlink(path.join(__dirname, '..', req.user.avatar), () => {});
  }
  req.user.avatar = `/uploads/${req.file.filename}`;
  await req.user.save();
  res.json({ success: true, user: publicUser(req.user) });
});

exports.toggleWishlist = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) throw new AppError('Product not found.', 404);
  const idx = req.user.wishlist.findIndex((id) => id.equals(product._id));
  if (idx >= 0) req.user.wishlist.splice(idx, 1);
  else req.user.wishlist.push(product._id);
  await req.user.save();
  res.json({ success: true, wishlist: req.user.wishlist });
});

// Admin: list users
exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort('-createdAt');
  res.json({ success: true, count: users.length, users: users.map(publicUser) });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  req.user.name = req.body.name;
  await req.user.save();
  res.json({ success: true, user: publicUser(req.user) });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(req.body.currentPassword))) throw new AppError('Current password is incorrect.', 401);
  user.password = req.body.newPassword; // re-hashed by the pre-save hook
  await user.save();
  logger.info(`Password changed for ${user.email}`);
  res.json({ success: true, message: 'Password updated.' });
});
