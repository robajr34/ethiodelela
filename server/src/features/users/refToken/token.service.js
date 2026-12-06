import crypto from "node:crypto";
import tokenRepo from "./token.repository.js";
import userRepo from "../user.repository.js";
import AppError from "../../../utils/appError.js";
import logger from "../../../utils/logger.js";
import { REFRESH_TOKEN_MAX_AGE_MS } from "../../../utils/cookies.js";
import {
  generateOpaqueRefreshToken,
  hashRefreshToken,
} from "../../../utils/token.js";

const tokenService = {
  /**
   * Creates a new refresh token session for an admin login event.
   * Returns the raw token only to the caller (controller) for cookie delivery.
   *
   * @param {string | import("mongoose").Types.ObjectId} userId
   * @returns {Promise<{ rawToken: string, tokenHash: string, expiresAt: Date, familyId: string }>}
   */
  async createRefreshToken(userId) {
    const rawToken = generateOpaqueRefreshToken();
    const tokenHash = hashRefreshToken(rawToken);
    const familyId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_MS);

    await tokenRepo.createToken({
      user: userId,
      tokenHash,
      familyId,
      expiresAt,
    });

    return { rawToken, tokenHash, expiresAt, familyId };
  },

  /**
   * Validates and rotates an opaque refresh token using atomic single-document updates.
   *
   * Failure strategy (standalone MongoDB without multi-document transactions):
   * 1. Atomically revoke the active token first via `consumeActiveToken`. Only one
   *    concurrent request can succeed; any simultaneous request gets `null` and
   *    triggers reuse detection.
   * 2. If `createToken` fails after revocation, the system fails closed: the old
   *    token stays revoked and no dangling active token exists, requiring re-login.
   *
   * @param {string} rawToken
   * @returns {Promise<{ rawToken: string, tokenHash: string, user: object, expiresAt: Date, familyId: string }>}
   */
  async rotateRefreshToken(rawToken) {
    if (!rawToken || typeof rawToken !== "string") {
      throw new AppError("Refresh token is required.", 401, {
        code: "MISSING_REFRESH_TOKEN",
      });
    }

    const tokenHash = hashRefreshToken(rawToken);
    const now = new Date();
    const newRawToken = generateOpaqueRefreshToken();
    const newTokenHash = hashRefreshToken(newRawToken);
    const newExpiresAt = new Date(now.getTime() + REFRESH_TOKEN_MAX_AGE_MS);

    const consumed = await tokenRepo.consumeActiveToken(
      tokenHash,
      newTokenHash,
      now
    );

    if (!consumed) {
      const existing = await tokenRepo.findByTokenHash(tokenHash);

      if (!existing) {
        throw new AppError("Invalid refresh token.", 401, {
          code: "INVALID_REFRESH_TOKEN",
        });
      }

      if (existing.revokedAt !== null) {
        await tokenRepo.revokeFamily(existing.familyId, now);
        await userRepo.clearRefreshToken(existing.user);
        logger.warn(
          { userId: existing.user, familyId: existing.familyId },
          "Refresh token reuse detected; token family revoked"
        );
        throw new AppError("Refresh token reuse detected.", 401, {
          code: "TOKEN_REUSE_DETECTED",
        });
      }

      throw new AppError("Refresh token has expired.", 401, {
        code: "REFRESH_TOKEN_EXPIRED",
      });
    }

    const user = await userRepo.findUserWithRefreshTokenById(consumed.user);
    if (!user || user.isActive === false || user.role !== "admin") {
      await tokenRepo.revokeFamily(consumed.familyId, now);
      if (user) {
        await userRepo.clearRefreshToken(user._id);
      }
      throw new AppError("User account is inactive or unauthorized.", 401, {
        code: "USER_INACTIVE",
      });
    }

    if (!user.refreshToken) {
      await tokenRepo.revokeFamily(consumed.familyId, now);
      throw new AppError("Invalid refresh token.", 401, {
        code: "INVALID_REFRESH_TOKEN",
      });
    }

    await tokenRepo.createToken({
      user: user._id,
      tokenHash: newTokenHash,
      familyId: consumed.familyId,
      expiresAt: newExpiresAt,
    });

    await userRepo.setRefreshToken(user._id, newTokenHash);

    return {
      rawToken: newRawToken,
      tokenHash: newTokenHash,
      user,
      expiresAt: newExpiresAt,
      familyId: consumed.familyId,
    };
  },

  /**
   * Revokes a single refresh token if present. Missing tokens are ignored gracefully.
   *
   * @param {string | undefined} rawToken
   * @returns {Promise<{ revoked: boolean }>}
   */
  async revokeRefreshToken(rawToken) {
    if (!rawToken || typeof rawToken !== "string") {
      return { revoked: false };
    }

    const tokenHash = hashRefreshToken(rawToken);
    const revokedToken = await tokenRepo.revokeTokenByHash(tokenHash);
    if (revokedToken?.user) {
      await userRepo.clearRefreshTokenIfMatches(revokedToken.user, tokenHash);
    }
    return { revoked: Boolean(revokedToken) };
  },

  /**
   * Revokes all active refresh tokens belonging to a user.
   *
   * @param {string | import("mongoose").Types.ObjectId} userId
   * @returns {Promise<void>}
   */
  async revokeAllUserTokens(userId) {
    await tokenRepo.revokeAllForUser(userId);
    await userRepo.clearRefreshToken(userId);
  },
};

export default tokenService;
