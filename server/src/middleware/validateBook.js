import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import { MAX_COPIES, MIN_PUBLISHED_YEAR, normalizeIsbn } from '../models/Book.js';

const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;
const REQUIRED_BOOK_FIELDS = ['title', 'author', 'isbn', 'category', 'totalCopies', 'availableCopies'];
const ALLOWED_BOOK_FIELDS = [...REQUIRED_BOOK_FIELDS, 'publishedYear'];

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
    if (typeof value !== 'string') {
      errors.push({ field, message: 'ISBN must be a string.' });
      return value;
    }
    const normalized = normalizeIsbn(value);
    if (!normalized || normalized.length > 13 || !ISBN_PATTERN.test(normalized)) {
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

  if (field === 'totalCopies') {
    if (typeof value !== 'number' || Number.isNaN(value) || !Number.isInteger(value)) {
      errors.push({ field, message: 'Total copies must be a whole number.' });
    } else if (value < 1) {
      errors.push({ field, message: 'Total copies must be at least 1.' });
    } else if (value > MAX_COPIES) {
      errors.push({ field, message: `Total copies cannot exceed ${MAX_COPIES}.` });
    }
    return value;
  }

  if (field === 'availableCopies') {
    if (typeof value !== 'number' || Number.isNaN(value) || !Number.isInteger(value)) {
      errors.push({ field, message: 'Available copies must be a whole number.' });
    } else if (value < 0) {
      errors.push({ field, message: 'Available copies cannot be negative.' });
    } else if (value > MAX_COPIES) {
      errors.push({ field, message: `Available copies cannot exceed ${MAX_COPIES}.` });
    }
    return value;
  }

  if (field === 'publishedYear') {
    if (value === null || value === undefined) {
      return undefined;
    }
    const maxYear = new Date().getFullYear() + 1;
    if (typeof value !== 'number' || Number.isNaN(value) || !Number.isInteger(value)) {
      errors.push({ field, message: 'Published year must be a whole number.' });
    } else if (value < MIN_PUBLISHED_YEAR || value > maxYear) {
      errors.push({
        field,
        message: `Published year must be between ${MIN_PUBLISHED_YEAR} and ${maxYear}.`,
      });
    }
    return value;
  }

  return value;
};

/**
 * Validates that the :id route parameter is a valid MongoDB ObjectId.
 */
export const validateObjectId = (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError(`Invalid ID format: "${id}".`, 400));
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

  for (const field of REQUIRED_BOOK_FIELDS) {
    if (req.body[field] === undefined || req.body[field] === null) {
      errors.push({ field, message: `${field} is required.` });
    } else {
      sanitized[field] = validateFieldValue(field, req.body[field], errors);
    }
  }

  if (req.body.publishedYear !== undefined) {
    const year = validateFieldValue('publishedYear', req.body.publishedYear, errors);
    if (year !== undefined) {
      sanitized.publishedYear = year;
    }
  }

  if (
    typeof sanitized.availableCopies === 'number' &&
    typeof sanitized.totalCopies === 'number' &&
    sanitized.availableCopies > sanitized.totalCopies
  ) {
    errors.push({
      field: 'availableCopies',
      message: 'Available copies cannot exceed total copies.',
    });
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
    if (req.body[field] === null && field !== 'publishedYear') {
      errors.push({ field, message: `${field} cannot be null.` });
    } else {
      sanitized[field] = validateFieldValue(field, req.body[field], errors);
    }
  }

  if (
    typeof sanitized.availableCopies === 'number' &&
    typeof sanitized.totalCopies === 'number' &&
    sanitized.availableCopies > sanitized.totalCopies
  ) {
    errors.push({
      field: 'availableCopies',
      message: 'Available copies cannot exceed total copies.',
    });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check the updated book details.', 400, errors));
  }

  req.body = sanitized;
  return next();
};
