import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getEnv } from '../config/env.js';
import { verifyAuthToken } from '../utils/jwt.js';

/**
 * Verifies the JWT stored in the HTTP-only auth cookie and attaches
 * the safe authenticated user object to req.user.
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  const { cookieName } = getEnv();
  const token = req.cookies?.[cookieName];

  if (!token || typeof token !== 'string') {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const decoded = verifyAuthToken(token);
  if (!decoded?.sub) {
    throw new AppError('Invalid authentication token. Please log in again.', 401);
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError('Account associated with this session no longer exists.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  req.user = user;
  next();
});

/**
 * Restricts route access to users possessing one of the specified roles.
 * Must always run after authenticate().
 */
export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required. Please log in.', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Access denied. This action requires role: ${allowedRoles.join(' or ')}.`,
        403
      )
    );
  }

  return next();
};
