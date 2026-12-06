import { z } from 'zod';
import AppError from '../utils/appError.js';

const buildRequestSchema = (schema) => {
  if (schema instanceof z.ZodType) {
    return schema;
  }

  return z.object({
    body: schema.body ?? z.unknown(),
    query: schema.query ?? z.unknown(),
    params: schema.params ?? z.unknown(),
  });
};

/**
 * Validates req.body, req.query, and req.params against a Zod schema.
 *
 * Accepts either a ZodType validating `{ body, query, params }` or an object
 * containing any subset of `{ body, query, params }` Zod schemas.
 *
 * @param {import('zod').ZodType | { body?: import('zod').ZodType, query?: import('zod').ZodType, params?: import('zod').ZodType }} schema
 */
const validate = (schema) => {
  const requestSchema = buildRequestSchema(schema);

  return async (req, _res, next) => {
    const result = await requestSchema.safeParseAsync({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
        code: issue.code,
      }));

      return next(
        new AppError('Request validation failed', 400, {
          code: 'VALIDATION_ERROR',
          details,
        })
      );
    }

    req.validated = result.data;

    if (result.data.body !== undefined) {
      req.body = result.data.body;
    }

    // Express 5 defines req.params as an object on req; mutate in place rather than reassigning.
    if (result.data.params && typeof result.data.params === 'object') {
      Object.assign(req.params, result.data.params);
    }

    return next();
  };
};

export default validate;
