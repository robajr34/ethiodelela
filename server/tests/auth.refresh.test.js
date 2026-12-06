process.env.NODE_ENV = "test";

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const { default: env } = await import("../src/configs/env.js");
const { default: app } = await import("../src/app.js");
const { default: User } = await import("../src/features/users/user.model.js");
const { default: Token } = await import(
  "../src/features/users/refToken/token.model.js"
);
const { hashPassword } = await import("../src/utils/password.js");
const { hashRefreshToken } = await import("../src/utils/token.js");
const { REFRESH_COOKIE_NAME, REFRESH_COOKIE_PATH } = await import(
  "../src/utils/cookies.js"
);

const TEST_DB_URI = (() => {
  const baseUri = env.MONGODB_URI || "mongodb://localhost:27017/delala";
  const url = new URL(baseUri);
  url.pathname = "/delala_auth_test";
  return url.toString();
})();

let server;
let baseUrl;

const parseSetCookie = (res) => {
  const rawHeaders =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];
  const header = rawHeaders.find((item) =>
    item.startsWith(`${REFRESH_COOKIE_NAME}=`)
  );
  if (!header) return null;

  const parts = header.split(";").map((part) => part.trim());
  const [nameValue, ...attrParts] = parts;
  const eqIndex = nameValue.indexOf("=");
  const value = decodeURIComponent(nameValue.slice(eqIndex + 1));

  const attrs = {};
  for (const attr of attrParts) {
    const [k, ...v] = attr.split("=");
    attrs[k.toLowerCase()] = v.length > 0 ? v.join("=") : true;
  }

  return { raw: header, value, attrs };
};

const apiRequest = async (path, options = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => null);
  const cookie = parseSetCookie(res);
  return { status: res.status, data, cookie, headers: res.headers };
};

const createAndLoginAdmin = async (overrides = {}) => {
  const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const adminPayload = {
    email: overrides.email || `admin_${unique}@example.com`,
    firstName: "Test",
    lastName: "Admin",
    password: overrides.password || "StrongPass123!",
  };

  const hashedPassword = await hashPassword(adminPayload.password);
  await User.create({
    email: adminPayload.email,
    firstName: adminPayload.firstName,
    lastName: adminPayload.lastName,
    password: hashedPassword,
    role: "admin",
    isActive: overrides.isActive ?? true,
  });

  const loginRes = await apiRequest("/api/v1/auth/login", {
    method: "POST",
    body: {
      email: adminPayload.email,
      password: adminPayload.password,
    },
  });

  return { adminPayload, loginRes };
};

describe("Refresh Token Authentication", () => {
  before(async () => {
    await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 5000 });
    await Token.syncIndexes();
    await User.syncIndexes();

    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  beforeEach(async () => {
    await Token.deleteMany({});
    await User.deleteMany({});
  });

  after(async () => {
    if (server) {
      await new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it("1-3. Successful login creates HttpOnly refresh cookie and stores only SHA-256 hash in MongoDB", async () => {
    const { loginRes } = await createAndLoginAdmin();

    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.success, true);
    assert.ok(loginRes.data.data.accessToken);
    assert.equal(loginRes.data.data.refreshToken, undefined);
    assert.equal(loginRes.data.data.user.password, undefined);
    assert.equal(loginRes.data.data.user.refreshToken, undefined);

    // Verify access token payload and 15m TTL
    const decoded = jwt.verify(
      loginRes.data.data.accessToken,
      env.JWT_SECRET_ACC
    );
    assert.equal(decoded.sub, loginRes.data.data.user._id);
    assert.equal(decoded.role, "admin");
    assert.equal(decoded.exp - decoded.iat, 15 * 60);

    // Verify refresh cookie attributes
    assert.ok(loginRes.cookie);
    assert.equal(loginRes.cookie.attrs.httponly, true);
    assert.equal(loginRes.cookie.attrs.samesite, "Strict");
    assert.equal(loginRes.cookie.attrs.path, REFRESH_COOKIE_PATH);
    assert.equal(
      loginRes.cookie.attrs["max-age"],
      String(30 * 24 * 60 * 60)
    );
    assert.equal(loginRes.cookie.value.length, 128); // 64 bytes hex

    // Verify DB persistence: raw token never stored, hash hidden from default query
    const expectedHash = hashRefreshToken(loginRes.cookie.value);
    const defaultAdmin = await User.findById(loginRes.data.data.user._id);
    assert.equal(defaultAdmin.refreshToken, undefined);
    const adminWithRefresh = await User.findById(
      loginRes.data.data.user._id
    ).select("+refreshToken");
    assert.equal(adminWithRefresh.refreshToken, expectedHash);

    const defaultTokens = await Token.find({
      user: loginRes.data.data.user._id,
    });
    assert.equal(defaultTokens.length, 1);
    for (const doc of defaultTokens) {
      assert.equal(doc.tokenHash, undefined);
      assert.equal(doc.replacedByTokenHash, undefined);
      assert.equal(doc.toJSON().tokenHash, undefined);
    }

    const storedLoginToken = await Token.findOne({
      tokenHash: expectedHash,
    }).select("+tokenHash");
    assert.ok(storedLoginToken);
    assert.equal(storedLoginToken.tokenHash, expectedHash);
    assert.notEqual(storedLoginToken.tokenHash, loginRes.cookie.value);
    assert.equal(storedLoginToken.revokedAt, null);
    assert.ok(storedLoginToken.familyId);

    // Verify TTL index on expiresAt exists
    const indexes = await Token.collection.indexes();
    const ttlIndex = indexes.find(
      (idx) => idx.key?.expiresAt === 1 && idx.expireAfterSeconds === 0
    );
    assert.ok(ttlIndex);
  });

  it("4-6. Successful refresh revokes old token, records replacement hash, and issues new token in same family", async () => {
    const { loginRes } = await createAndLoginAdmin();
    const oldRawToken = loginRes.cookie.value;
    const oldHash = hashRefreshToken(oldRawToken);

    const oldDocBefore = await Token.findOne({ tokenHash: oldHash });
    assert.ok(oldDocBefore);

    const refreshRes = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: {
        Cookie: `${REFRESH_COOKIE_NAME}=${oldRawToken}`,
      },
    });

    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.data.data.accessToken);
    assert.equal(refreshRes.data.data.refreshToken, undefined);
    assert.ok(refreshRes.cookie);
    assert.notEqual(refreshRes.cookie.value, oldRawToken);

    const newHash = hashRefreshToken(refreshRes.cookie.value);

    const oldDocAfter = await Token.findOne({ tokenHash: oldHash }).select(
      "+replacedByTokenHash"
    );
    assert.ok(oldDocAfter.revokedAt instanceof Date);
    assert.equal(oldDocAfter.replacedByTokenHash, newHash);

    const newDoc = await Token.findOne({ tokenHash: newHash });
    assert.ok(newDoc);
    assert.equal(newDoc.revokedAt, null);
    assert.equal(newDoc.familyId, oldDocBefore.familyId);

    const adminWithRefresh = await User.findById(
      loginRes.data.data.user._id
    ).select("+refreshToken");
    assert.equal(adminWithRefresh.refreshToken, newHash);

    // Verify new access token works on protected /auth/me endpoint
    const protectedRes = await apiRequest("/api/v1/auth/me", {
      headers: {
        Authorization: `Bearer ${refreshRes.data.data.accessToken}`,
      },
    });
    assert.equal(protectedRes.status, 200);
  });

  it("7. Invalid refresh token returns 401", async () => {
    const res = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: {
        Cookie: `${REFRESH_COOKIE_NAME}=not-a-valid-token-at-all`,
      },
    });

    assert.equal(res.status, 401);
    assert.equal(res.data.success, false);
    assert.equal(res.data.code, "INVALID_REFRESH_TOKEN");
  });

  it("8. Expired refresh token is rejected explicitly with 401 even if still in MongoDB", async () => {
    const { loginRes } = await createAndLoginAdmin();
    const rawToken = loginRes.cookie.value;
    const tokenHash = hashRefreshToken(rawToken);

    await Token.updateOne(
      { tokenHash },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } }
    );

    const res = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: {
        Cookie: `${REFRESH_COOKIE_NAME}=${rawToken}`,
      },
    });

    assert.equal(res.status, 401);
    assert.equal(res.data.code, "REFRESH_TOKEN_EXPIRED");
  });

  it("9-10. Reuse detection revokes the entire token family", async () => {
    const { loginRes } = await createAndLoginAdmin();
    const token1 = loginRes.cookie.value;
    const token1Hash = hashRefreshToken(token1);
    const token1Doc = await Token.findOne({ tokenHash: token1Hash });

    // Legitimate rotation: token1 -> token2
    const refresh1 = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${token1}` },
    });
    assert.equal(refresh1.status, 200);
    const token2 = refresh1.cookie.value;

    // Attacker replays revoked token1 -> reuse detected!
    const reuseRes = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${token1}` },
    });
    assert.equal(reuseRes.status, 401);
    assert.equal(reuseRes.data.code, "TOKEN_REUSE_DETECTED");

    // Entire family (including token2) must now be revoked
    const activeInFamily = await Token.countDocuments({
      familyId: token1Doc.familyId,
      revokedAt: null,
    });
    assert.equal(activeInFamily, 0);

    // Legitimate admin trying token2 after reuse must also be rejected
    const afterReuseRes = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${token2}` },
    });
    assert.equal(afterReuseRes.status, 401);
  });

  it("11. Logout revokes active token and clears cookie; change-password revokes all sessions", async () => {
    const { adminPayload, loginRes: login1 } = await createAndLoginAdmin();
    const login2 = await apiRequest("/api/v1/auth/login", {
      method: "POST",
      body: { email: adminPayload.email, password: adminPayload.password },
    });
    assert.equal(login2.status, 200);

    // Logout with missing cookie succeeds gracefully
    const missingLogout = await apiRequest("/api/v1/auth/logout", {
      method: "POST",
    });
    assert.equal(missingLogout.status, 200);
    assert.equal(missingLogout.data.success, true);

    // Logout session 1
    const logout1 = await apiRequest("/api/v1/auth/logout", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${login1.cookie.value}` },
    });
    assert.equal(logout1.status, 200);
    assert.ok(logout1.cookie);
    assert.equal(logout1.cookie.value, "");
    assert.equal(logout1.cookie.attrs.path, REFRESH_COOKIE_PATH);
    assert.equal(logout1.cookie.attrs.httponly, true);

    // Session 1 token can no longer refresh
    const refreshAfterLogout = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${login1.cookie.value}` },
    });
    assert.equal(refreshAfterLogout.status, 401);

    // Password change revokes all sessions (including session 2)
    const changePass = await apiRequest("/api/v1/auth/change-password", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${login2.data.data.accessToken}`,
      },
      body: {
        currentPassword: adminPayload.password,
        newPassword: "NewStrongPassword456!",
      },
    });
    assert.equal(changePass.status, 200);

    const activeUserTokens = await Token.countDocuments({
      user: login2.data.data.user._id,
      revokedAt: null,
    });
    assert.equal(activeUserTokens, 0);
  });

  it("12. Concurrent refresh requests with same token allow at most one success and never mint duplicate active tokens", async () => {
    const { loginRes } = await createAndLoginAdmin();
    const rawToken = loginRes.cookie.value;
    const tokenDoc = await Token.findOne({
      tokenHash: hashRefreshToken(rawToken),
    });

    const results = await Promise.all([
      apiRequest("/api/v1/auth/refresh", {
        method: "POST",
        headers: { Cookie: `${REFRESH_COOKIE_NAME}=${rawToken}` },
      }),
      apiRequest("/api/v1/auth/refresh", {
        method: "POST",
        headers: { Cookie: `${REFRESH_COOKIE_NAME}=${rawToken}` },
      }),
      apiRequest("/api/v1/auth/refresh", {
        method: "POST",
        headers: { Cookie: `${REFRESH_COOKIE_NAME}=${rawToken}` },
      }),
    ]);

    const successes = results.filter((r) => r.status === 200);
    const failures = results.filter((r) => r.status === 401);

    assert.equal(successes.length, 1);
    assert.equal(failures.length, 2);

    // Total replacement tokens minted for this family must be at most 1
    const familyDocs = await Token.find({ familyId: tokenDoc.familyId });
    assert.equal(familyDocs.length, 2); // initial + 1 rotation
  });

  it("13. Disabled admin attempting refresh is rejected with 401 and token family is revoked", async () => {
    const { loginRes } = await createAndLoginAdmin();
    const rawToken = loginRes.cookie.value;
    const userId = loginRes.data.data.user._id;
    const tokenDoc = await Token.findOne({
      tokenHash: hashRefreshToken(rawToken),
    });

    await User.updateOne({ _id: userId }, { $set: { isActive: false } });

    const refreshRes = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${rawToken}` },
    });

    assert.equal(refreshRes.status, 401);
    assert.equal(refreshRes.data.code, "USER_INACTIVE");

    const activeInFamily = await Token.countDocuments({
      familyId: tokenDoc.familyId,
      revokedAt: null,
    });
    assert.equal(activeInFamily, 0);
  });

  it("14. Missing refresh cookie returns 401 on refresh endpoint", async () => {
    const res = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
    });

    assert.equal(res.status, 401);
    assert.equal(res.data.code, "MISSING_REFRESH_TOKEN");
  });

  it("Protected routes reject missing/invalid access tokens and CSRF guard blocks cross-site browser requests", async () => {
    const { loginRes } = await createAndLoginAdmin();

    const noAuth = await apiRequest("/api/v1/auth/me");
    assert.equal(noAuth.status, 401);

    const crossSiteRefresh = await apiRequest("/api/v1/auth/refresh", {
      method: "POST",
      headers: {
        Cookie: `${REFRESH_COOKIE_NAME}=${loginRes.cookie.value}`,
        "Sec-Fetch-Site": "cross-site",
      },
    });
    assert.equal(crossSiteRefresh.status, 403);
    assert.equal(crossSiteRefresh.data.code, "CSRF_FORBIDDEN");
  });
});
