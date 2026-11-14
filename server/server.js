require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const logger = require('./utils/logger');

if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
  logger.error('Missing JWT_SECRET or MONGO_URI in .env');
  process.exit(1);
}

// [VIVA: NODE] Entry point: loads .env, connects to MongoDB, then starts listening.
const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(PORT, () => logger.info(`Server running on http://localhost:${PORT}`)))
  .catch((err) => { logger.error(`DB connection failed: ${err.message}`); process.exit(1); });

process.on('unhandledRejection', (err) => { logger.error(`Unhandled rejection: ${err}`); process.exit(1); });
