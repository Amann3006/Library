import { validateEnv } from './config/env.js';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import Book from './models/Book.js';
import Member from './models/Member.js';
import User from './models/User.js';
import BorrowRecord from './models/BorrowRecord.js';
import logger from './utils/logger.js';

let config;
try {
  config = validateEnv();
} catch (error) {
  logger.error('Startup configuration error', error);
  process.exit(1);
}

const PORT = config.port;
const MONGODB_URI = config.mongodbUri;

let server;

// Guard against synchronous uncaught exceptions crashing silently.
process.on('uncaughtException', (error) => {
  logger.error('Fatal uncaught exception', error);
  process.exit(1);
});

// Log unhandled promise rejections without leaving the server in a broken state.
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', reason);
});

const shutdown = async (signal) => {
  logger.info(`Received ${signal}. Closing server gracefully...`);
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    logger.info('Shutdown complete.');
    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

const startServer = async () => {
  const connected = await connectDB(MONGODB_URI);

  if (connected) {
    try {
      // Ensure unique and search indexes (isbn, email, membershipId, active borrows) are built before serving requests.
      await Promise.all([Book.init(), Member.init(), User.init(), BorrowRecord.init()]);
      logger.info('Book, Member, User, and BorrowRecord indexes verified.');
    } catch (error) {
      logger.error('Failed to verify model indexes', error);
    }
  }

  server = app.listen(PORT, () => {
    logger.info('Library Management API listening', {
      url: `http://localhost:${PORT}`,
      environment: process.env.NODE_ENV || 'development',
    });
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      logger.error(`Port ${PORT} is already in use. Update PORT in server/.env or stop the conflicting process.`, error);
    } else {
      logger.error('HTTP server error', error);
    }
    process.exit(1);
  });
};

startServer();
