import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';

/**
 * Signs a minimal JWT payload containing only the user ID (sub) and role.
 * Never embeds passwords or sensitive data inside JWTs.
 */
export const signAuthToken = (user, overrides = {}) => {
  const { jwtSecret, jwtExpiresIn } = getEnv();
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: overrides.expiresIn || jwtExpiresIn,
    }
  );
};

/**
 * Verifies a JWT signature and expiration using JWT_SECRET from environment variables.
 */
export const verifyAuthToken = (token) => {
  const { jwtSecret } = getEnv();
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.verify(token, jwtSecret);
};
