import 'dotenv/config';

const parseOrigins = (raw) =>
  (raw || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

/**
 * Converts simple duration strings like "1d", "12h", "30m", "45s" into milliseconds
 * so cookie maxAge stays synchronized with JWT_EXPIRES_IN.
 */
export const parseDurationToMs = (duration) => {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return duration * 1000;
  }
  const match = /^(\d+)([smhd])$/i.exec(String(duration || '1d').trim());
  if (!match) {
    return 24 * 60 * 60 * 1000; // Default: 1 day
  }
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[unit];
};

const getEnv = () => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1d';
  const clientOrigins = parseOrigins(process.env.CLIENT_URL || process.env.CLIENT_ORIGIN);
  const crossSiteCookies =
    process.env.COOKIE_SAME_SITE === 'none' || (isProduction && process.env.CROSS_ORIGIN_COOKIES === 'true');

  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv,
    isProduction,
    logLevel: process.env.LOG_LEVEL || 'http',
    mongodbUri: process.env.MONGODB_URI || '',
    jwtSecret: process.env.JWT_SECRET || '',
    jwtExpiresIn,
    cookieName: process.env.AUTH_COOKIE_NAME || 'library_auth_token',
    cookieMaxAgeMs: parseDurationToMs(jwtExpiresIn),
    crossSiteCookies,
    clientOrigins,
    authRateLimitWindowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 25,
  };
};

/**
 * Validates required environment variables at startup so misconfigurations fail fast.
 */
export const validateEnv = () => {
  const config = getEnv();
  const errors = [];

  if (!config.jwtSecret) {
    errors.push('JWT_SECRET is required. Set a long random string in server/.env.');
  } else if (config.jwtSecret.length < 16) {
    errors.push('JWT_SECRET must be at least 16 characters long.');
  }

  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    errors.push('PORT must be a valid port number between 1 and 65535.');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n- ${errors.join('\n- ')}`);
  }

  return config;
};

/**
 * Environment-dependent HTTP-only cookie settings for storing the JWT session token.
 * - Development: secure=false, sameSite='lax' (works over http://localhost)
 * - Production:  secure=true, sameSite='none' when cross-origin, otherwise 'lax'
 */
export const getAuthCookieOptions = () => {
  const config = getEnv();
  const sameSite = config.crossSiteCookies ? 'none' : 'lax';
  const secure = config.isProduction || sameSite === 'none';

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: config.cookieMaxAgeMs,
  };
};

export const getClearCookieOptions = () => {
  const { maxAge: _maxAge, ...baseOptions } = getAuthCookieOptions();
  return baseOptions;
};

export { getEnv };
