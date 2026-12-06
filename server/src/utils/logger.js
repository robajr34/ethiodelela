import pino from "pino";
import pinoHttp from "pino-http";
import env from "../configs/env.js";

const logger = pino({
  level: env.isTest ? "silent" : env.LOG_LEVEL,

  base: {
    service: "ethiodelala-api",
    env: env.NODE_ENV,
  },

  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers.set-cookie",
      "password",
      "token",
      "refreshToken",
    ],
    censor: "[REDACTED]",
  },

  timestamp: pino.stdTimeFunctions.isoTime,
});

export const httpLogger = pinoHttp({
  logger,

  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "silent";
    return "info";
  },

  customSuccessMessage: (req, res) =>
    `${req.method} ${req.originalUrl} ${res.statusCode}`,

  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.originalUrl,
    }),

    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
});

export default logger;
