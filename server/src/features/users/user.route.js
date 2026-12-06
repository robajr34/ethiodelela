import { Router } from "express";
import userController from "./user.controller.js";
import validate from "../../middlewares/validate.middleware.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import {
  authRateLimiter,
  verifyCookieCsrf,
} from "../../middlewares/security.middleware.js";
import {
  changePasswordValidator,
  initialSetupValidator,
  loginValidator,
} from "./user.validation.js";

const router = Router();

router.get(
  "/setup-status",
  authRateLimiter,
  userController.getSetupStatus
);

router.post(
  "/initial-setup",
  authRateLimiter,
  validate({ body: initialSetupValidator }),
  userController.initialSetup
);

router.post(
  "/login",
  authRateLimiter,
  validate({ body: loginValidator }),
  userController.loginUser
);

router.post(
  "/refresh",
  authRateLimiter,
  verifyCookieCsrf,
  userController.refreshToken
);

router.post("/logout", verifyCookieCsrf, userController.logoutUser);

router.get(
  "/me",
  authenticate,
  authorize("admin"),
  userController.getMe
);

router.patch(
  "/change-password",
  authenticate,
  authorize("admin"),
  validate({ body: changePasswordValidator }),
  userController.changePassword
);

export default router;
