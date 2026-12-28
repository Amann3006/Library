import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { getEnv } from './config/env.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import bookRoutes from './routes/bookRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import borrowRoutes from './routes/borrowRoutes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import logger from './utils/logger.js';

const app = express();

// Security headers via Helmet
app.use(helmet());

// Credentialed CORS configured strictly from environment origins
app.use(
  cors({
    origin: (origin, callback) => {
      const { clientOrigins } = getEnv();
      // Allow non-browser clients (Postman, curl, Vite proxy) with no Origin header.
      if (!origin || clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);

// Parse HTTP-only cookies and JSON request bodies
app.use(cookieParser());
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
      auth: '/api/auth',
      books: '/api/books',
      members: '/api/members',
      borrows: '/api/borrows',
    },
  });
});

// Feature routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/borrows', borrowRoutes);

// 404 handler for undefined routes
app.use(notFound);

// Centralized error-handling middleware (must be registered last)
app.use(errorHandler);

export default app;
