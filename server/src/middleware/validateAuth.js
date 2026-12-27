import AppError from '../utils/AppError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Validates POST /api/auth/signup request bodies.
 * Always strips any client-supplied role to prevent privilege escalation.
 */
export const validateSignup = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a valid JSON object.', 400));
  }

  const errors = [];
  const { name, email, password } = req.body;

  let cleanName = '';
  if (typeof name !== 'string' || !name.trim()) {
    errors.push({ field: 'name', message: 'Name is required and must be a non-empty string.' });
  } else if (name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Name must be at least 2 characters.' });
  } else if (name.trim().length > 120) {
    errors.push({ field: 'name', message: 'Name cannot exceed 120 characters.' });
  } else {
    cleanName = name.trim();
  }

  let cleanEmail = '';
  if (typeof email !== 'string' || !email.trim()) {
    errors.push({ field: 'email', message: 'Email address is required and must be a string.' });
  } else {
    cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 254 || !EMAIL_PATTERN.test(cleanEmail)) {
      errors.push({ field: 'email', message: 'Please provide a valid email address.' });
    }
  }

  if (typeof password !== 'string' || !password) {
    errors.push({ field: 'password', message: 'Password is required and must be a string.' });
  } else if (password.length > 128) {
    errors.push({ field: 'password', message: 'Password cannot exceed 128 characters.' });
  } else if (!STRONG_PASSWORD_PATTERN.test(password)) {
    errors.push({
      field: 'password',
      message: 'Password must be at least 8 characters and include both a letter and a number.',
    });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check your signup details.', 400, errors));
  }

  req.body = {
    name: cleanName,
    email: cleanEmail,
    password,
  };
  return next();
};

/**
 * Validates POST /api/auth/login request bodies.
 */
export const validateLogin = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a valid JSON object.', 400));
  }

  const errors = [];
  const { email, password } = req.body;

  let cleanEmail = '';
  if (typeof email !== 'string' || !email.trim()) {
    errors.push({ field: 'email', message: 'Email address is required.' });
  } else {
    cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 254 || !EMAIL_PATTERN.test(cleanEmail)) {
      errors.push({ field: 'email', message: 'Please provide a valid email address.' });
    }
  }

  if (typeof password !== 'string' || !password) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }

  if (errors.length > 0) {
    return next(new AppError('Please provide a valid email and password.', 400, errors));
  }

  req.body = {
    email: cleanEmail,
    password,
  };
  return next();
};
