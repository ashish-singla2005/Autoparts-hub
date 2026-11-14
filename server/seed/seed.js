require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const User = require('../models/User');
const products = require('./products.json');

(async () => {
  await connectDB();
  await Product.deleteMany();
  await Product.insertMany(products);
  if (!(await User.findOne({ email: 'admin@autopartshub.com' }))) {
    await User.create({ name: 'Admin', email: 'admin@autopartshub.com', password: 'Admin@123', role: 'admin' });
  }
  console.log(`Seeded ${products.length} products. Admin: admin@autopartshub.com / Admin@123`);
  await mongoose.disconnect();
})();
