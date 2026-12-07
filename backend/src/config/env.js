const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

const getJwtSecret = () => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return process.env.JWT_SECRET.trim();
  }
  if (isProduction) {
    throw new Error('JWT_SECRET environment variable is required in production.');
  }
  return 'gramaconnect_dev_only_secret_change_in_prod';
};

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  isProduction,
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URL: process.env.MONGODB_URL || process.env.MONGO_URI || '',
  MONGO_URI: process.env.MONGODB_URL || process.env.MONGO_URI || '',
  DATABASE_NAME: process.env.DATABASE_NAME || process.env.MONGO_DB || 'CivicLink',
  MONGO_DB: process.env.DATABASE_NAME || process.env.MONGO_DB || 'CivicLink',
  MONGO_HOST: process.env.MONGO_HOST || '127.0.0.1',
  MONGO_PORT: Number(process.env.MONGO_PORT) || 27017,
  MONGO_USER: process.env.MONGO_USER || '',
  MONGO_PASSWORD: process.env.MONGO_PASSWORD || '',
  MONGO_AUTH_SOURCE: process.env.MONGO_AUTH_SOURCE || 'admin',
  getJwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  JOB_ARCHIVE_AFTER_DAYS: Math.max(1, Number(process.env.JOB_ARCHIVE_AFTER_DAYS) || 30),
};
