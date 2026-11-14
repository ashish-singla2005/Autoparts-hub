const Product = require('../models/Product');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');

// POST /api/orders  — prices are re-read from the DB; the client's prices are never trusted.
// [VIVA: BUSINESS LOGIC] Prices come from the database (not the browser); stock is decreased atomically.
exports.createOrder = asyncHandler(async (req, res) => {
  const { items, shipping, paymentMethod } = req.body;

  // merge duplicate product ids
  const wanted = new Map();
  items.forEach((i) => wanted.set(i.product, (wanted.get(i.product) || 0) + Number(i.quantity)));

  const products = await Product.find({ _id: { $in: [...wanted.keys()] } });
  if (products.length !== wanted.size) throw new AppError('One or more products no longer exist.', 400);

  const reserved = []; // for rollback
  try {
    for (const p of products) {
      const qty = wanted.get(p._id.toString());
      // atomic: decrement only if enough stock (prevents overselling under concurrency)
      const updated = await Product.findOneAndUpdate({ _id: p._id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
      if (!updated) throw new AppError(`Insufficient stock for "${p.name}".`, 409);
      reserved.push({ id: p._id, qty });
    }
  } catch (err) {
    await Promise.all(reserved.map((r) => Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } })));
    throw err;
  }

  const orderItems = products.map((p) => ({
    product: p._id, name: p.name, image: p.image, price: p.price, quantity: wanted.get(p._id.toString()),
  }));
  const total = orderItems.reduce((s, i) => s + i.price * i.quantity, 0);

  const order = await Order.create({ user: req.user._id, items: orderItems, shipping, paymentMethod, total });
  logger.info(`Order ${order.orderId} placed by ${req.user.email} total=${total}`);
  res.status(201).json({ success: true, order });
});

exports.myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort('-createdAt');
  res.json({ success: true, count: orders.length, orders });
});

exports.allOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find().populate('user', 'name email').sort('-createdAt');
  res.json({ success: true, count: orders.length, orders });
});

// [VIVA: AUTHORIZATION] Ownership check: a user can open only their own order, admin can open any.
exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404);
  // owner-or-admin check (resource-level authorization)
  if (req.user.role !== 'admin' && !order.user.equals(req.user._id)) {
    throw new AppError('You do not have permission to view this order.', 403);
  }
  res.json({ success: true, order });
});

// Owner can cancel only while the order is still "Order Placed"; stock is restored.
exports.cancelMine = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404);
  if (!order.user.equals(req.user._id)) throw new AppError('You do not have permission to cancel this order.', 403);
  if (order.status !== 'Order Placed') throw new AppError(`Order cannot be cancelled once it is "${order.status}".`, 409);
  order.status = 'Cancelled';
  await order.save();
  await Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));
  logger.info(`Order ${order.orderId} cancelled by owner ${req.user.email}`);
  res.json({ success: true, order });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404);
  const wasCancelled = order.status === 'Cancelled';
  order.status = req.body.status;
  await order.save();
  // restock on first cancellation
  if (order.status === 'Cancelled' && !wasCancelled) {
    await Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));
  }
  logger.info(`Order ${order.orderId} -> ${order.status} by ${req.user.email}`);
  res.json({ success: true, order });
});
