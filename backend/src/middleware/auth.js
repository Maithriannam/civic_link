const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { AppError, asyncHandler } = require('../utils/apiResponse');

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
};

const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.getJwtSecret());
  } catch (err) {
    throw new AppError('Invalid or expired session. Please log in again.', 401);
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError('Account no longer exists.', 401);
  }
  if (!user.isActive) {
    throw new AppError('Your account has been disabled by an administrator.', 403);
  }

  req.user = user;
  next();
});

const optionalAuth = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, env.getJwtSecret());
    const user = await User.findById(decoded.id);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch (_) {
    // Ignore invalid optional token on public routes
  }
  return next();
};

module.exports = { protect, optionalAuth };
