import AppError from "../utils/appError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/token.js";
import userRepo from "../features/users/user.repository.js";

/**
 * Authenticates incoming requests using a Bearer JWT access token.
 * Attaches the active user record and decoded token payload to the request.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required.", 401, {
      code: "UNAUTHORIZED",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError("Authentication required.", 401, {
      code: "UNAUTHORIZED",
    });
  }

  const decoded = verifyAccessToken(token);
  const userId = decoded?.sub;
  if (!userId) {
    throw new AppError("Invalid authentication token.", 401, {
      code: "INVALID_TOKEN",
    });
  }

  const user = await userRepo.findUserById(userId);
  if (!user || user.isActive === false) {
    throw new AppError("User account is inactive or unauthorized.", 401, {
      code: "USER_INACTIVE",
    });
  }

  req.user = user;
  req.auth = decoded;
  next();
});

/**
 * Restricts route access to users whose current role is in `allowedRoles`.
 *
 * @param {...string} allowedRoles
 */

export const authorize = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError("Authentication required.", 401, {
          code: "UNAUTHORIZED",
        })
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError("Forbidden: insufficient permissions.", 403, {
          code: "FORBIDDEN",
        })
      );
    }

    return next();
  };
};
