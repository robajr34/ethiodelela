import express from 'express';
import cookieParser from 'cookie-parser';
import env from './configs/env.js';
import { getDatabaseStatus } from './configs/db.js';
import featureRoutes from './features/index.js';
import {
  apiRateLimiter,
  corsMiddleware,
  helmetMiddleware,
} from './middlewares/security.middleware.js';
import notFoundMiddleware from './middlewares/notFound.middleware.js';
import errorMiddleware from './middlewares/error.middleware.js';
import sendResponse from './utils/apiResponse.js';
import { httpLogger } from './utils/logger.js';

const app = express();

if (env.isProduction) {
  app.set('trust proxy', 1);
}

// Security & request logging
app.use(corsMiddleware);
app.use(helmetMiddleware);
app.use(httpLogger);

// Body & cookie parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Health check
const healthHandler = (_req, res) => {
  return sendResponse(res, 200, 'EthioDelala API is healthy', {
    status: 'ok',
    environment: env.NODE_ENV,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: getDatabaseStatus(),
  });
};

app.get('/health', healthHandler);
app.get('/api/v1/health', healthHandler);

// Rate limiting & feature routes
app.use('/api', apiRateLimiter);
app.use('/api/v1', featureRoutes);

// 404 & centralized error handling
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
