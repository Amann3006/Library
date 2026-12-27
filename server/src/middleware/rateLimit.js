import { rateLimit } from 'express-rate-limit';
import { getEnv } from '../config/env.js';

const { authRateLimitWindowMs, authRateLimitMax } = getEnv();

/**
 * Limits repeated login and signup attempts from the same IP to reduce brute-force risk.
 * Skipped automatically in automated tests (NODE_ENV === 'test').
 */
export const authRateLimiter = rateLimit({
  windowMs: authRateLimitWindowMs,
  max: authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});
