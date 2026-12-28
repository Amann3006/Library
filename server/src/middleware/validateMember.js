import AppError from '../utils/AppError.js';
import { MEMBERSHIP_TYPES } from '../models/Member.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;
const REQUIRED_MEMBER_FIELDS = ['name', 'email'];
const MEMBERSHIP_ID_PATTERN = /^[A-Z0-9-]{4,30}$/;
const ALLOWED_MEMBER_FIELDS = ['name', 'email', 'phone', 'membershipType', 'membershipId', 'isActive'];

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const validateFieldValue = (field, value, errors) => {
  if (field === 'name') {
    if (typeof value !== 'string' || !value.trim()) {
      errors.push({ field, message: 'Member name is required and must be a non-empty string.' });
    } else if (value.trim().length < 2) {
      errors.push({ field, message: 'Member name must be at least 2 characters.' });
    } else if (value.trim().length > 120) {
      errors.push({ field, message: 'Member name cannot exceed 120 characters.' });
    }
    return typeof value === 'string' ? value.trim() : value;
  }

  if (field === 'email') {
    if (typeof value !== 'string' || !value.trim()) {
      errors.push({ field, message: 'Email address is required and must be a string.' });
      return value;
    }
    const normalized = value.trim().toLowerCase();
    if (normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
      errors.push({ field, message: 'Please provide a valid email address.' });
    }
    return normalized;
  }

  if (field === 'phone') {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    if (typeof value !== 'string') {
      errors.push({ field, message: 'Phone number must be a string.' });
      return value;
    }
    const trimmed = value.trim();
    if (trimmed && !PHONE_PATTERN.test(trimmed)) {
      errors.push({
        field,
        message: 'Phone number must be 7-20 characters and contain only digits, spaces, +, -, or parentheses.',
      });
    }
    return trimmed || undefined;
  }

  if (field === 'membershipType') {
    if (typeof value !== 'string') {
      errors.push({ field, message: 'Membership type must be a string.' });
      return value;
    }
    const normalized = value.trim().toLowerCase();
    if (!MEMBERSHIP_TYPES.includes(normalized)) {
      errors.push({
        field,
        message: `Membership type must be one of: ${MEMBERSHIP_TYPES.join(', ')}.`,
      });
    }
    return normalized;
  }

  if (field === 'membershipId') {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    if (typeof value !== 'string') {
      errors.push({ field, message: 'Membership ID must be a string.' });
      return value;
    }
    const normalized = value.trim().toUpperCase();
    if (!MEMBERSHIP_ID_PATTERN.test(normalized)) {
      errors.push({
        field,
        message: 'Membership ID must be 4-30 alphanumeric characters or hyphens.',
      });
    }
    return normalized;
  }

  if (field === 'isActive') {
    if (typeof value !== 'boolean') {
      errors.push({ field, message: 'isActive must be a boolean (true or false).' });
    }
    return value;
  }

  return value;
};

/**
 * Validates POST /api/members request bodies and sanitizes req.body.
 */
export const validateCreateMember = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a valid JSON object.', 400));
  }

  const errors = [];
  const sanitized = {};

  for (const field of REQUIRED_MEMBER_FIELDS) {
    if (req.body[field] === undefined || req.body[field] === null) {
      errors.push({ field, message: `${field} is required.` });
    } else {
      sanitized[field] = validateFieldValue(field, req.body[field], errors);
    }
  }

  for (const field of ['phone', 'membershipType', 'membershipId', 'isActive']) {
    if (req.body[field] !== undefined) {
      const value = validateFieldValue(field, req.body[field], errors);
      if (value !== undefined) {
        sanitized[field] = value;
      }
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check the provided member details.', 400, errors));
  }

  req.body = sanitized;
  return next();
};

/**
 * Validates PUT /api/members/:id request bodies (partial or full updates allowed).
 */
export const validateUpdateMember = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a valid JSON object.', 400));
  }

  const providedFields = ALLOWED_MEMBER_FIELDS.filter(
    (field) => req.body[field] !== undefined
  );

  if (providedFields.length === 0) {
    return next(
      new AppError(
        `Provide at least one updatable field: ${ALLOWED_MEMBER_FIELDS.join(', ')}.`,
        400
      )
    );
  }

  const errors = [];
  const sanitized = {};

  for (const field of providedFields) {
    if (req.body[field] === null && field !== 'phone') {
      errors.push({ field, message: `${field} cannot be null.` });
    } else {
      sanitized[field] = validateFieldValue(field, req.body[field], errors);
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check the updated member details.', 400, errors));
  }

  req.body = sanitized;
  return next();
};
