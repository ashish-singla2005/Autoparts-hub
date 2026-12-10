const mongoose = require('mongoose');
const logger = require('../utils/logger');

// [VIVA: MONGODB] Connects Node to MongoDB Atlas using Mongoose and MONGO_URI from .env.
module.exports = async function connectDB(uri = process.env.MONGO_URI) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
};
