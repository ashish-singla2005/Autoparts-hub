const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Message = require('../models/Message');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/admin/stats — numbers for the dashboard (uses MongoDB aggregation).
// [VIVA: MONGODB AGGREGATION] $group / $sum used for dashboard numbers.
exports.stats = asyncHandler(async (req, res) => {
  const [users, products, orders, lowStock, byStatus, revenueAgg, recent, messages] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
    Product.find({ stock: { $lte: 5 } }).select('name stock partNumber').sort('stock').limit(8),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { status: { $ne: 'Cancelled' } } }, { $group: { _id: null, revenue: { $sum: '$total' } } }]),
    Order.find({ status: { $ne: 'Cancelled' }, createdAt: { $gte: new Date(Date.now() - 7 * 864e5) } }).select('total createdAt'),
    Message.countDocuments(),
  ]);

  // revenue for each of the last 7 days
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, revenue: recent.filter((o) => o.createdAt.toISOString().slice(0, 10) === key).reduce((s, o) => s + o.total, 0) });
  }

  res.json({
    success: true,
    stats: {
      users, products, orders, messages,
      revenue: revenueAgg[0]?.revenue || 0,
      byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
      lowStock,
      last7Days: days,
    },
  });
});
