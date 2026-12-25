import { getDbStatus } from '../config/db.js';

/**
 * Health-check endpoint handler.
 * Reports API server health and live MongoDB connection state.
 */
export const getHealth = (req, res) => {
  const db = getDbStatus();

  res.status(200).json({
    success: true,
    status: db.connected ? 'ok' : 'degraded',
    message: db.connected
      ? 'Library Management API and database are operational.'
      : 'Library Management API is running, but MongoDB is currently disconnected.',
    database: {
      state: db.state,
      connected: db.connected,
    },
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
};
