const path = require('path');
const { createLogger, format, transports } = require('winston');

const logger = createLogger({
  level: process.env.NODE_ENV === 'test' ? 'error' : 'info',
  format: format.combine(format.timestamp(), format.errors({ stack: true }), format.json()),
  transports: [
    new transports.File({ filename: path.join(__dirname, '../logs/error.log'), level: 'error' }),
    new transports.File({ filename: path.join(__dirname, '../logs/combined.log') }),
    new transports.Console({
      format: format.combine(format.colorize(), format.printf(({ level, message, timestamp }) => `${timestamp} ${level}: ${message}`)),
    }),
  ],
});

module.exports = logger;
