import AppError from '../utils/AppError.js';
import { getDbStatus } from '../config/db.js';

/**
 * Fails fast with 503 Service Unavailable when MongoDB is disconnected,
 * preventing database-backed endpoints from hanging.
 */
const requireDatabase = (req, res, next) => {
  const { connected, state } = getDbStatus();

  if (!connected) {
    return next(
      new AppError(
        `Database is currently ${state}. Verify MONGODB_URI and ensure MongoDB is running.`,
        503
      )
    );
  }

  return next();
};

export default requireDatabase;
