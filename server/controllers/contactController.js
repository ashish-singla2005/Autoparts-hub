const Message = require('../models/Message');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');

exports.create = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  await Message.create({ name, email, subject, message });
  logger.info(`Contact message from ${email}`);
  res.status(201).json({ success: true, message: 'Thanks! Your message has been sent.' });
});
exports.list = asyncHandler(async (req, res) => {
  const messages = await Message.find().sort('-createdAt');
  res.json({ success: true, count: messages.length, messages });
});
exports.remove = asyncHandler(async (req, res) => {
  if (!(await Message.findByIdAndDelete(req.params.id))) throw new AppError('Message not found.', 404);
  res.json({ success: true });
});
