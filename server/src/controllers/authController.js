import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getAuthCookieOptions, getClearCookieOptions, getEnv } from '../config/env.js';
import { signAuthToken } from '../utils/jwt.js';

/**
 * POST /api/auth/signup
 * Registers a new user (always defaults to role: "member") and sets an HTTP-only JWT cookie.
 */
export const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(`An account with email "${email}" already exists.`, 409, [
      { field: 'email', message: 'An account with this email already exists.' },
    ]);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'member', // Public signup can never self-assign elevated roles.
  });

  const token = signAuthToken(user);
  const { cookieName } = getEnv();
  res.cookie(cookieName, token, getAuthCookieOptions());

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      user: user.toJSON(),
    },
  });
});

/**
 * POST /api/auth/login
 * Authenticates user credentials with bcrypt and sets an HTTP-only JWT cookie.
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Explicitly select password since it is hidden by default on the schema.
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user);
  const { cookieName } = getEnv();
  res.cookie(cookieName, token, getAuthCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      user: user.toJSON(),
    },
  });
});

/**
 * POST /api/auth/logout
 * Clears the HTTP-only authentication cookie.
 */
export const logout = (req, res) => {
  const { cookieName } = getEnv();
  res.clearCookie(cookieName, getClearCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile (attached by authenticate middleware).
 */
export const getMe = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
    },
  });
};
