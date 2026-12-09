import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load root server/.env first, then fallback to server/src/.env without overriding.
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed <= 0 ? fallback : parsed;
};

const parseSameSite = (value, fallback = 'strict') => {
  const normalized = value?.trim().toLowerCase();
  return ['strict', 'lax', 'none'].includes(normalized) ? normalized : fallback;
};

const NODE_ENV = process.env.NODE_ENV || 'development';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';
const CORS_ORIGINS = CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (NODE_ENV === 'production') {
  const requiredInProd = ['MONGODB_URI', 'JWT_SECRET_ACC'];
  const missing = requiredInProd.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required production environment variable(s): ${missing.join(', ')}`
    );
  }
  if (CORS_ORIGINS.includes('*')) {
    throw new Error(
      'CORS_ORIGIN cannot include wildcard "*" in production when credentials are enabled.'
    );
  }
}

const env = {
  NODE_ENV,
  isProduction: NODE_ENV === 'production',
  isTest: NODE_ENV === 'test',
  isDevelopment: NODE_ENV === 'development',
  PORT: parsePositiveInt(process.env.PORT, 5000),
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET_ACC: process.env.JWT_SECRET_ACC,
  JWT_SECRET_REF: process.env.JWT_SECRET_REF,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '30d',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  REFRESH_TOKEN_TTL_DAYS: parsePositiveInt(
    process.env.REFRESH_TOKEN_TTL_DAYS,
    30
  ),
  REFRESH_COOKIE_NAME: process.env.REFRESH_COOKIE_NAME || 'refreshToken',
  COOKIE_SAME_SITE: parseSameSite(process.env.COOKIE_SAME_SITE, 'strict'),
  CORS_ORIGIN,
  CORS_ORIGINS,
  RATE_LIMIT_WINDOW_MS: parsePositiveInt(
    process.env.RATE_LIMIT_WINDOW_MS,
    900000
  ),
  RATE_LIMIT_MAX: parsePositiveInt(process.env.RATE_LIMIT_MAX, 100),
  AUTH_RATE_LIMIT_WINDOW_MS: parsePositiveInt(
    process.env.AUTH_RATE_LIMIT_WINDOW_MS,
    900000
  ),
  AUTH_RATE_LIMIT_MAX: parsePositiveInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  INQUIRY_RATE_LIMIT_WINDOW_MS: parsePositiveInt(
    process.env.INQUIRY_RATE_LIMIT_WINDOW_MS,
    900000
  ),
  INQUIRY_RATE_LIMIT_MAX: parsePositiveInt(
    process.env.INQUIRY_RATE_LIMIT_MAX,
    10
  ),
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  ADMIN_SETUP_SECRET: process.env.ADMIN_SETUP_SECRET,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  CLOUDINARY_PROPERTY_FOLDER:
    process.env.CLOUDINARY_PROPERTY_FOLDER?.trim() || 'ethiodelala/properties',
};

export default env;