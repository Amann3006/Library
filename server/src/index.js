import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import Book from './models/Book.js';

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

let server;

// Guard against synchronous uncaught exceptions crashing silently.
process.on('uncaughtException', (error) => {
  console.error(`[fatal] Uncaught exception: ${error.message}`);
  console.error(error.stack);
  process.exit(1);
});

// Log unhandled promise rejections without leaving the server in a broken state.
process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error(`[error] Unhandled promise rejection: ${message}`);
});

const shutdown = async (signal) => {
  console.log(`\n[server] Received ${signal}. Closing server gracefully...`);
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    console.log('[server] Shutdown complete.');
    process.exit(0);
  } catch (error) {
    console.error(`[server] Error during shutdown: ${error.message}`);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

const startServer = async () => {
  const connected = await connectDB(MONGODB_URI);

  if (connected) {
    try {
      // Ensure unique indexes (such as isbn) are built before serving requests.
      await Book.init();
      console.log('[db] Book indexes verified.');
    } catch (error) {
      console.error(`[db] Failed to verify Book indexes: ${error.message}`);
    }
  }

  server = app.listen(PORT, () => {
    console.log(
      `[server] Library Management API listening on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`
    );
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[server] Port ${PORT} is already in use. Update PORT in server/.env or stop the conflicting process.`);
    } else {
      console.error(`[server] HTTP server error: ${error.message}`);
    }
    process.exit(1);
  });
};

startServer();
