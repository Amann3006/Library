import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import { normalizeIsbn } from '../models/Book.js';

const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;
const ALLOWED_BOOK_FIELDS = ['title', 'author', 'isbn', 'category', 'availableCopies'];

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const validateFieldValue = (field, value, errors) => {
  if (field === 'title') {
    if (typeof value !== 'string' || !value.trim()) {
      errors.push({ field, message: 'Book title is required and must be a non-empty string.' });
    } else if (value.trim().length > 200) {
      errors.push({ field, message: 'Book title cannot exceed 200 characters.' });
    }
    return typeof value === 'string' ? value.trim() : value;
  }

  if (field === 'author') {
    if (typeof value !== 'string' || !value.trim()) {
      errors.push({ field, message: 'Author name is required and must be a non-empty string.' });
    } else if (value.trim().length > 150) {
      errors.push({ field, message: 'Author name cannot exceed 150 characters.' });
    }
    return typeof value === 'string' ? value.trim() : value;
  }

  if (field === 'isbn') {
    const normalized = normalizeIsbn(value);
    if (typeof normalized !== 'string' || !ISBN_PATTERN.test(normalized)) {
      errors.push({
        field,
        message: 'ISBN must be a valid ISBN-10 or ISBN-13 (hyphens and spaces are allowed).',
      });
    }
    return normalized;
  }

  if (field === 'category') {
    if (typeof value !== 'string' || !value.trim()) {
      errors.push({ field, message: 'Category is required and must be a non-empty string.' });
    } else if (value.trim().length > 80) {
      errors.push({ field, message: 'Category cannot exceed 80 characters.' });
    }
    return typeof value === 'string' ? value.trim() : value;
  }

  if (field === 'availableCopies') {
    const numeric = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (typeof numeric !== 'number' || Number.isNaN(numeric) || !Number.isInteger(numeric)) {
      errors.push({ field, message: 'Available copies must be a whole number.' });
    } else if (numeric < 0) {
      errors.push({ field, message: 'Available copies cannot be negative.' });
    }
    return numeric;
  }

  return value;
};

/**
 * Validates that the :id route parameter is a valid MongoDB ObjectId.
 */
export const validateObjectId = (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError(`Invalid book ID format: "${id}".`, 400));
  }
  return next();
};

/**
 * Validates POST /api/books request bodies and attaches a sanitized payload to req.body.
 */
export const validateCreateBook = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a valid JSON object.', 400));
  }

  const errors = [];
  const sanitized = {};

  for (const field of ALLOWED_BOOK_FIELDS) {
    if (req.body[field] === undefined || req.body[field] === null) {
      errors.push({ field, message: `${field} is required.` });
    } else {
      sanitized[field] = validateFieldValue(field, req.body[field], errors);
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check the provided book details.', 400, errors));
  }

  req.body = sanitized;
  return next();
};

/**
 * Validates PUT /api/books/:id request bodies (partial or full updates allowed).
 */
export const validateUpdateBook = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a valid JSON object.', 400));
  }

  const providedFields = ALLOWED_BOOK_FIELDS.filter(
    (field) => req.body[field] !== undefined
  );

  if (providedFields.length === 0) {
    return next(
      new AppError(
        `Provide at least one updatable field: ${ALLOWED_BOOK_FIELDS.join(', ')}.`,
        400
      )
    );
  }

  const errors = [];
  const sanitized = {};

  for (const field of providedFields) {
    if (req.body[field] === null) {
      errors.push({ field, message: `${field} cannot be null.` });
    } else {
      sanitized[field] = validateFieldValue(field, req.body[field], errors);
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check the updated book details.', 400, errors));
  }

  req.body = sanitized;
  return next();
};
