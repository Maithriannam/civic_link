const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { AppError, asyncHandler, sendSuccess } = require('../utils/apiResponse');

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    env.getJwtSecret(),
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

const signup = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'citizen', phone = '', location = '' } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }
  if (role === 'admin' || !['citizen', 'provider'].includes(role)) {
    throw new AppError('Invalid role selection. Public signup supports Citizen or Service Provider only.', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    role,
    phone: String(phone || '').trim(),
    location: String(location || '').trim(),
  });

  const token = signToken(user);
  sendSuccess(
    res,
    { token, user: user.toSafeObject() },
    'Account created successfully.',
    201
  );
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been disabled. Please contact the administrator.', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user);
  sendSuccess(res, { token, user: user.toSafeObject() }, 'Logged in successfully.');
});

const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user.toSafeObject() }, 'Current user retrieved.');
});

const logout = asyncHandler(async (req, res) => {
  sendSuccess(res, {}, 'Logged out successfully.');
});

module.exports = { signup, login, getMe, logout };
