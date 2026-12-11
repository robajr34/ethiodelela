import env from "../configs/env.js";

export const REFRESH_COOKIE_NAME = env.REFRESH_COOKIE_NAME;
export const REFRESH_COOKIE_PATH = "/api/v1/auth/refresh";
export const REFRESH_TOKEN_MAX_AGE_MS =
  env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

/**
 * Shared cookie options for setting the HttpOnly refresh token cookie.
 *
 * @returns {import("express").CookieOptions}
 */
export const getRefreshCookieOptions = () => {
  const sameSite = env.COOKIE_SAME_SITE;
  const secure = env.isProduction || sameSite === "none";

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: REFRESH_COOKIE_PATH,
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  };
};

/**
 * Matching cookie options (without maxAge) for clearing the refresh token cookie.
 *
 * @returns {import("express").CookieOptions}
 */
export const getClearRefreshCookieOptions = () => {
  const { maxAge: _maxAge, ...clearOptions } = getRefreshCookieOptions();
  return clearOptions;
};

export const sendCookies = (res, name, token, options = {}) => {
  return res.cookie(name, token, options);
};

export const setRefreshTokenCookie = (res, rawToken) => {
  return sendCookies(
    res,
    REFRESH_COOKIE_NAME,
    rawToken,
    getRefreshCookieOptions()
  );
};

export const clearRefreshTokenCookie = (res) => {
  return res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
};
