import env from '../configs/env.js';
import AppError from '../utils/appError.js';
import logger from '../utils/logger.js';

const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return new AppError('Malformed JSON payload', 400, {
      code: 'INVALID_JSON',
    });
  }

  if (err.name === 'ZodError' && Array.isArray(err.issues)) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
      code: issue.code,
    }));
    return new AppError('Request validation failed', 400, {
      code: 'VALIDATION_ERROR',
      details,
    });
  }

  if (err.name === 'CastError') {
    return new AppError(`Invalid ${err.path}: ${err.value}`, 400, {
      code: 'INVALID_ID',
    });
  }

  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new AppError('Database validation failed', 400, {
      code: 'MONGOOSE_VALIDATION_ERROR',
      details,
    });
  }

  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyValue ?? {});
    const fieldList = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'field';
    return new AppError(`Duplicate value for ${fieldList}`, 409, {
      code: 'DUPLICATE_KEY',
      details: err.keyValue ?? null,
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return new AppError('Invalid authentication token', 401, {
      code: 'INVALID_TOKEN',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return new AppError('Authentication token has expired', 401, {
      code: 'TOKEN_EXPIRED',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode >= 500 && env.isProduction
      ? 'Internal server error'
      : err.message || 'Internal server error';

  return new AppError(message, statusCode, {
    code: err.code ?? 'INTERNAL_ERROR',
  });
};

const errorMiddleware = (err, req, res, _next) => {
  const normalizedError = normalizeError(err);
  const statusCode = normalizedError.statusCode || 500;

  const logContext = {
    err: statusCode >= 500 ? err : undefined,
    statusCode,
    code: normalizedError.code,
    method: req.method,
    url: req.originalUrl,
  };

  if (statusCode >= 500) {
    logger.error(logContext, normalizedError.message);
  } else {
    logger.warn(logContext, normalizedError.message);
  }

  const responseBody = {
    success: false,
    message: normalizedError.message,
  };

  if (normalizedError.code) {
    responseBody.code = normalizedError.code;
  }

  if (normalizedError.details) {
    responseBody.details = normalizedError.details;
  }

  if (!env.isProduction && err.stack) {
    responseBody.stack = err.stack;
  }

  return res.status(statusCode).json(responseBody);
};

export default errorMiddleware;
