import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import env from "../configs/env.js";
import AppError from "./appError.js";

/**
 * Generates a short-lived JWT access token containing the user ID and role.
 *
 * @param {{ userId: string, role: string }} payload
 * @returns {string}
 */
export const generateAccessToken = ({ userId, role }) => {
  if (!env.JWT_SECRET_ACC) {
    throw new AppError("Access token secret is not configured", 500, {
      code: "JWT_CONFIG_ERROR",
    });
  }

  return jwt.sign({ sub: String(userId), role }, env.JWT_SECRET_ACC, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
};

/**
 * Verifies a JWT access token and returns its decoded payload.
 *
 * @param {string} token
 * @returns {import("jsonwebtoken").JwtPayload}
 */
export const verifyAccessToken = (token) => {
  if (!env.JWT_SECRET_ACC) {
    throw new AppError("Access token secret is not configured", 500, {
      code: "JWT_CONFIG_ERROR",
    });
  }

  return jwt.verify(token, env.JWT_SECRET_ACC);
};

/**
 * Generates a cryptographically secure opaque refresh token (512 bits).
 *
 * @returns {string}
 */
export const generateOpaqueRefreshToken = () => {
  return crypto.randomBytes(64).toString("hex");
};

/**
 * Hashes an opaque refresh token using SHA-256 before database lookup/storage.
 *
 * @param {string} rawToken
 * @returns {string}
 */
export const hashRefreshToken = (rawToken) => {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
};
