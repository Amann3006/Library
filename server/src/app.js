import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/healthRoutes.js';
import bookRoutes from './routes/bookRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import logger from './utils/logger.js';

const app = express();

// Parse allowed CORS origins from environment variable (comma-separated).
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (Postman, curl, Vite proxy) with no Origin header.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);

// Basic security response headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Body parsers with sensible size limit
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Lightweight HTTP request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.http(req.method, req.originalUrl, res.statusCode, duration);
  });
  next();
});

// Root API info endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    name: 'Library Management System API',
    endpoints: {
      health: '/api/health',
      books: '/api/books',
      members: '/api/members',
    },
  });
});

// Feature routes
app.use('/api/health', healthRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/members', memberRoutes);

// 404 handler for undefined routes
app.use(notFound);

// Centralized error-handling middleware (must be registered last)
app.use(errorHandler);

export default app;
