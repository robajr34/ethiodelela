import crypto from "node:crypto";
import env from "../../configs/env.js";
import User from "./user.model.js";
import userRepo from "./user.repository.js";
import AppError from "../../utils/appError.js";
import { comparePassword, hashPassword } from "../../utils/password.js";
import { generateAccessToken } from "../../utils/token.js";
import tokenService from "./refToken/token.service.js";

const sanitizeAdmin = (user) => {
  const userObject =
    typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete userObject.password;
  delete userObject.refreshToken;
  return userObject;
};

const verifySetupSecret = (providedSecret) => {
  const configuredSecret =
    env.ADMIN_SETUP_SECRET || process.env.ADMIN_SETUP_SECRET;

  if (!configuredSecret) {
    throw new AppError("Initial admin setup is not configured.", 503, {
      code: "SETUP_NOT_CONFIGURED",
    });
  }

  if (typeof providedSecret !== "string" || providedSecret.length === 0) {
    throw new AppError("Invalid or missing setup secret.", 403, {
      code: "INVALID_SETUP_SECRET",
    });
  }

  const providedBuf = Buffer.from(providedSecret, "utf8");
  const configuredBuf = Buffer.from(configuredSecret, "utf8");

  if (
    providedBuf.length !== configuredBuf.length ||
    !crypto.timingSafeEqual(providedBuf, configuredBuf)
  ) {
    throw new AppError("Invalid or missing setup secret.", 403, {
      code: "INVALID_SETUP_SECRET",
    });
  }
};

const userService = {
  async getSetupStatus() {
    const existingAdmin = await userRepo.findAdmin();
    if (existingAdmin) {
      throw new AppError(
        "Administrator account has already been configured.",
        403,
        { code: "ADMIN_ALREADY_EXISTS" }
      );
    }

    return { setupRequired: true };
  },

  async initialSetup(data, headerSecret) {
    await User.createIndexes();

    const existingAdmin = await userRepo.findAdmin();
    if (existingAdmin) {
      throw new AppError(
        "Administrator account has already been configured.",
        403,
        { code: "ADMIN_ALREADY_EXISTS" }
      );
    }

    const providedSecret =
      typeof headerSecret === "string" && headerSecret.length > 0
        ? headerSecret
        : data.setupSecret;
    verifySetupSecret(providedSecret);

    const hashedPassword = await hashPassword(data.password);

    try {
      const admin = await userRepo.createAdmin({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: hashedPassword,
      });

      return sanitizeAdmin(admin);
    } catch (err) {
      if (err?.code === 11000) {
        throw new AppError(
          "Administrator account has already been configured.",
          403,
          { code: "ADMIN_ALREADY_EXISTS" }
        );
      }
      throw err;
    }
  },

  async loginAdmin(data) {
    const user = await userRepo.findUserWithPassword(data.email);
    if (!user || user.role !== "admin") {
      throw new AppError("Invalid credentials.", 401, {
        code: "INVALID_CREDENTIALS",
      });
    }

    const passwordIsMatch = await comparePassword(data.password, user.password);
    if (!passwordIsMatch) {
      throw new AppError("Invalid credentials.", 401, {
        code: "INVALID_CREDENTIALS",
      });
    }

    if (user.isActive === false) {
      throw new AppError("Account is disabled.", 403, {
        code: "USER_DISABLED",
      });
    }

    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      role: user.role,
    });
    const { rawToken: refreshToken, tokenHash } =
      await tokenService.createRefreshToken(user._id);

    const updatedUser =
      (await userRepo.updateLoginSession(user._id, tokenHash)) || user;

    return {
      user: sanitizeAdmin(updatedUser),
      accessToken,
      refreshToken,
    };
  },

  async refreshSession(rawRefreshToken) {
    const { rawToken: refreshToken, user } =
      await tokenService.rotateRefreshToken(rawRefreshToken);

    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      role: user.role,
    });

    return {
      accessToken,
      refreshToken,
      user: sanitizeAdmin(user),
    };
  },

  async logoutSession(rawRefreshToken) {
    return tokenService.revokeRefreshToken(rawRefreshToken);
  },

  async getMe(userId) {
    const user = await userRepo.findUserById(userId);
    if (!user || user.role !== "admin") {
      throw new AppError("Admin account not found.", 404, {
        code: "USER_NOT_FOUND",
      });
    }
    return sanitizeAdmin(user);
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    const user = await userRepo.findUserWithPasswordById(userId);
    if (!user || user.role !== "admin") {
      throw new AppError("Admin account not found.", 404, {
        code: "USER_NOT_FOUND",
      });
    }

    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch) {
      throw new AppError("Current password is incorrect.", 401, {
        code: "INVALID_CREDENTIALS",
      });
    }

    const hashedPassword = await hashPassword(newPassword);
    await userRepo.updatePasswordAndClearRefreshToken(user._id, hashedPassword);
    await tokenService.revokeAllUserTokens(user._id);
  },
};

export default userService;
