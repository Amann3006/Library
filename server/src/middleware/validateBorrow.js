import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';

const DEFAULT_LOAN_DAYS = 14;

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Validates POST /api/borrows payload (bookId, memberId, optional dueDate).
 */
export const validateIssueBook = (req, res, next) => {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a valid JSON object.', 400));
  }

  const errors = [];
  const { bookId, memberId, dueDate } = req.body;

  if (typeof bookId !== 'string' || !mongoose.Types.ObjectId.isValid(bookId)) {
    errors.push({ field: 'bookId', message: 'A valid bookId ObjectId is required.' });
  }

  if (typeof memberId !== 'string' || !mongoose.Types.ObjectId.isValid(memberId)) {
    errors.push({ field: 'memberId', message: 'A valid memberId ObjectId is required.' });
  }

  let parsedDueDate;
  if (dueDate === undefined || dueDate === null || dueDate === '') {
    parsedDueDate = new Date(Date.now() + DEFAULT_LOAN_DAYS * 24 * 60 * 60 * 1000);
  } else {
    parsedDueDate = new Date(dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
      errors.push({ field: 'dueDate', message: 'Due date must be a valid date.' });
    } else if (parsedDueDate.getTime() <= Date.now()) {
      errors.push({ field: 'dueDate', message: 'Due date must be in the future.' });
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check borrowing details.', 400, errors));
  }

  req.body = {
    bookId,
    memberId,
    dueDate: parsedDueDate,
  };
  return next();
};
