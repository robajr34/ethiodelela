import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import env from "../configs/env.js";
import AppError from "../utils/appError.js";

export const helmetMiddleware = helmet();

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Allow non-browser clients (curl, server-to-server, Postman) without Origin header
    if (!origin) {
      return callback(null, true);
    }

    if (
      (!env.isProduction && env.CORS_ORIGINS.includes("*")) ||
      env.CORS_ORIGINS.includes(origin)
    ) {
      return callback(null, true);
    }

    return callback(
      new AppError("Origin not allowed by CORS policy", 403, {
        code: "CORS_FORBIDDEN",
      }),
    );
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-setup-secret"],
});

export const apiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => env.isTest && !process.env.ENABLE_TEST_RATE_LIMIT,
  handler: (_req, _res, next) => {
    next(
      new AppError("Too many requests, please try again later.", 429, {
        code: "RATE_LIMIT_EXCEEDED",
      }),
    );
  },
});

export const authRateLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => env.isTest && !process.env.ENABLE_TEST_RATE_LIMIT,
  handler: (_req, _res, next) => {
    next(
      new AppError(
        "Too many authentication attempts, please try again later.",
        429,
        {
          code: "AUTH_RATE_LIMIT_EXCEEDED",
        },
      ),
    );
  },
});

export const inquiryRateLimiter = rateLimit({
  windowMs: env.INQUIRY_RATE_LIMIT_WINDOW_MS,
  limit: env.INQUIRY_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => env.isTest && !process.env.ENABLE_TEST_RATE_LIMIT,
  handler: (_req, _res, next) => {
    next(
      new AppError(
        "Too many inquiries submitted, please try again later.",
        429,
        {
          code: "INQUIRY_RATE_LIMIT_EXCEEDED",
        },
      ),
    );
  },
});

/**
 * Defense-in-depth CSRF check for cookie-authenticated endpoints.
 * Rejects cross-site browser requests when SameSite is not 'none' and validates Origin if present.
 */

export const verifyCookieCsrf = (req, _res, next) => {
  const sameSite = env.COOKIE_SAME_SITE.trim().toLowerCase();
  const fetchSite = req.get("sec-fetch-site");
  const origin = req.get("origin");

  if (fetchSite === "cross-site" && sameSite !== "none") {
    return next(
      new AppError("Cross-site cookie request rejected.", 403, {
        code: "CSRF_FORBIDDEN",
        details: {
          reason: "SAMESITE_CONFIGURATION_MISMATCH",
          fetchSite,
          sameSite,
        },
      }),
    );
  }

  if (origin && !env.CORS_ORIGINS.includes(origin)) {
    return next(
      new AppError("Origin not allowed for cookie request.", 403, {
        code: "CSRF_FORBIDDEN",
        details: {
          reason: "ORIGIN_NOT_ALLOWED",
          origin,
        },
      }),
    );
  }

  return next();
};
