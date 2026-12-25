import AppError from '../utils/AppError.js';

/**
 * Catches requests that do not match any defined route and forwards a 404 error.
 */
const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export default notFound;
