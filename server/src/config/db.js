import mongoose from 'mongoose';
import logger from '../utils/logger.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    logger.info('MongoDB connected', { database: mongoose.connection.name });
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });

  mongoose.connection.on('error', (error) => {
    logger.error('MongoDB runtime error', error);
  });
};

/**
 * Returns the current MongoDB connection status for health checks and guards.
 */
export const getDbStatus = () => {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    state: READY_STATES[readyState] || 'unknown',
    readyState,
  };
};

/**
 * Connects to MongoDB using the provided URI.
 * Returns true when connected and false when the connection fails,
 * allowing the server to handle DB outages gracefully instead of crashing.
 */
export const connectDB = async (uri) => {
  registerConnectionListeners();

  if (!uri || !uri.trim()) {
    logger.error(
      'MONGODB_URI is not configured. Create server/.env from server/.env.example and set MONGODB_URI.'
    );
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (error) {
    logger.error('Initial MongoDB connection failed', error);
    logger.warn(
      'Server will keep running so /api/health reports the outage. Database routes will return 503 until MongoDB is available.'
    );
    return false;
  }
};

/**
 * Closes the active MongoDB connection cleanly during shutdown.
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};
