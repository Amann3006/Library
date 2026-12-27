import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * Translates well-known Mongoose / Express errors into clean AppError instances
 * with accurate HTTP status codes and beginner-friendly messages.
 */
const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  // Malformed JSON request body from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return new AppError('Invalid JSON payload. Please check your request body syntax.', 400);
  }

  // Request body exceeds configured size limit
  if (err.type === 'entity.too.large') {
    return new AppError('Request payload is too large.', 413);
  }

  // Mongoose invalid ObjectId or type cast failure
  if (err.name === 'CastError') {
    return new AppError(`Invalid ${err.path}: "${err.value}".`, 400);
  }

  // Mongoose schema validation failure
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new AppError('Validation failed. Please check the provided fields.', 400, details);
  }

  // JWT authentication errors
  if (err.name === 'TokenExpiredError') {
    return new AppError('Your session has expired. Please log in again.', 401);
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    return new AppError('Invalid authentication token. Please log in again.', 401);
  }

  // MongoDB duplicate key error (e.g. duplicate ISBN or email)
  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyValue || err.keyPattern || {});
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'field';
    let message = `Duplicate value for ${fieldLabel}. Please use a unique value.`;

    if (fieldLabel === 'isbn') {
      message = `A book with ISBN "${err.keyValue?.isbn}" already exists.`;
    } else if (fieldLabel === 'email') {
      message = `A member with email "${err.keyValue?.email}" already exists.`;
    }

    return new AppError(message, 409, [
      { field: fieldLabel, message },
    ]);
  }

  // Unexpected/server connectivity errors from Mongoose
  if (
    err.name === 'MongooseServerSelectionError' ||
    err.name === 'MongoNetworkError' ||
    err.name === 'MongoNotConnectedError'
  ) {
    return new AppError(
      'Database connection is unavailable. Please try again once MongoDB is reachable.',
      503
    );
  }

  // CORS origin rejection
  if (err.message === 'CORS origin not allowed') {
    return new AppError('Request origin is not allowed by CORS policy.', 403);
  }

  const unexpectedError = new AppError(
    err.message || 'Internal server error.',
    err.statusCode || 500
  );
  unexpectedError.isOperational = false;
  return unexpectedError;
};

/**
 * Centralized Express error-handling middleware (must have 4 parameters).
 * Logs meaningful details on the server and hides stack traces in production.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Delegate to Express default handler if headers were already sent.
  if (res.headersSent) {
    return next(err);
  }

  const normalized = normalizeError(err);
  const statusCode = normalized.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  // Log meaningful error context using the centralized logger.
  const requestMeta = {
    method: req.method,
    url: req.originalUrl,
    statusCode,
  };
  if (statusCode >= 500) {
    logger.error('Server error handled', err, requestMeta);
  } else {
    logger.warn(normalized.message, requestMeta);
  }

  const responseBody = {
    success: false,
    message:
      isProduction && !normalized.isOperational && statusCode >= 500
        ? 'An unexpected internal server error occurred.'
        : normalized.message,
  };

  if (normalized.details && normalized.details.length > 0) {
    responseBody.details = normalized.details;
  }

  // Never expose stack traces or raw error internals in production.
  if (!isProduction && err.stack) {
    responseBody.stack = err.stack;
  }

  return res.status(statusCode).json(responseBody);
};

export default errorHandler;
