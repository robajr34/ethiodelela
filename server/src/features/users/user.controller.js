import userService from "./user.service.js";
import sendResponse from "../../utils/apiResponse.js";
import logger from "../../utils/logger.js";
import {
  REFRESH_COOKIE_NAME,
  clearRefreshTokenCookie,
  setRefreshTokenCookie,
} from "../../utils/cookies.js";

// HTTP request/response handlers for single-admin authentication & one-time setup.
const userController = {
  async getSetupStatus(_req, res, next) {
    try {
      const status = await userService.getSetupStatus();
      sendResponse(res, 200, "Admin setup status retrieved.", status);
    } catch (err) {
      next(err);
    }
  },

  async initialSetup(req, res, next) {
    try {
      const headerSecret = req.headers["x-setup-secret"];
      const admin = await userService.initialSetup(req.body, headerSecret);
      logger.info({ userId: admin._id }, "Initial admin account created");
      sendResponse(res, 201, "Administrator account created.", { user: admin });
    } catch (err) {
      next(err);
    }
  },

  async loginUser(req, res, next) {
    try {
      const { email, password } = req.body;
      const { user, accessToken, refreshToken } = await userService.loginAdmin({
        email,
        password,
      });
      setRefreshTokenCookie(res, refreshToken);
      logger.info({ userId: user._id }, "Admin logged in");
      sendResponse(res, 200, "Logged in.", { user, accessToken });
    } catch (err) {
      next(err);
    }
  },

  async refreshToken(req, res, next) {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
      const { accessToken, refreshToken } =
        await userService.refreshSession(rawToken);
      setRefreshTokenCookie(res, refreshToken);
      sendResponse(res, 200, "Token refreshed.", { accessToken });
    } catch (err) {
      if (err?.statusCode === 401) {
        clearRefreshTokenCookie(res);
      }
      next(err);
    }
  },

  async logoutUser(req, res, next) {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
      await userService.logoutSession(rawToken);
      clearRefreshTokenCookie(res);
      sendResponse(res, 200, "Logged out.", null);
    } catch (err) {
      next(err);
    }
  },

  async getMe(req, res, next) {
    try {
      const admin = await userService.getMe(req.user._id);
      sendResponse(res, 200, "Admin profile retrieved.", admin);
    } catch (err) {
      next(err);
    }
  },

  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      await userService.changePassword(req.user._id, {
        currentPassword,
        newPassword,
      });
      clearRefreshTokenCookie(res);
      logger.info({ userId: req.user._id }, "Admin password changed");
      sendResponse(
        res,
        200,
        "Password changed. Please log in again.",
        null
      );
    } catch (err) {
      next(err);
    }
  },
};

export default userController;
