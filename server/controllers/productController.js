const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/products?search=&category=&minPrice=&maxPrice=&sort=&page=&limit=
exports.getProducts = asyncHandler(async (req, res) => {
  const { search, category, minPrice, maxPrice, sort = '-createdAt' } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, 50);

  const filter = {};
  if (category) filter.category = category;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { description: rx }, { partNumber: rx }];
  }
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const allowedSort = ['price', '-price', 'name', '-createdAt'];
  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(allowedSort.includes(sort) ? sort : '-createdAt')
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, total, page, pages: Math.ceil(total / limit), count: products.length, products });
});

exports.getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);
  res.json({ success: true, product });
});

// Body arrives as multipart/form-data (multer), so numbers are strings -> Mongoose casts them.
exports.createProduct = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if (req.file) data.image = `/uploads/${req.file.filename}`;
  const product = await Product.create(data);
  logger.info(`Product created: ${product.partNumber} by ${req.user.email}`);
  res.status(201).json({ success: true, product });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);
  const data = { ...req.body };
  if (req.file) {
    if (product.image.startsWith('/uploads/')) fs.unlink(path.join(__dirname, '..', product.image), () => {});
    data.image = `/uploads/${req.file.filename}`;
  }
  product.set(data);
  await product.save();
  res.json({ success: true, product });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);
  if (product.image.startsWith('/uploads/')) fs.unlink(path.join(__dirname, '..', product.image), () => {});
  logger.info(`Product deleted: ${product.partNumber} by ${req.user.email}`);
  res.json({ success: true, message: 'Product deleted.' });
});
