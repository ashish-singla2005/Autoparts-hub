const Review = require('../models/Review');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Recalculate the product's cached average rating after any change.
async function refreshRating(productId) {
  const reviews = await Review.find({ product: productId });
  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  await Product.updateOne({ _id: productId }, { ratingAvg: Math.round(avg * 10) / 10, ratingCount: count });
}

exports.list = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.id }).populate('user', 'name avatar').sort('-createdAt');
  res.json({ success: true, count: reviews.length, reviews });
});

// Create or update the logged-in user's review for this product.
exports.upsert = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.id }))) throw new AppError('Product not found.', 404);
  const review = await Review.findOneAndUpdate(
    { product: req.params.id, user: req.user._id },
    { rating: req.body.rating, comment: req.body.comment || '' },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  await refreshRating(req.params.id);
  res.status(201).json({ success: true, review });
});

exports.remove = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.reviewId);
  if (!review) throw new AppError('Review not found.', 404);
  if (req.user.role !== 'admin' && !review.user.equals(req.user._id)) throw new AppError('You can only delete your own review.', 403);
  await review.deleteOne();
  await refreshRating(review.product);
  res.json({ success: true, message: 'Review deleted.' });
});
