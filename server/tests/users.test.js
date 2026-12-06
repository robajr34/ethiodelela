process.env.NODE_ENV = "test";

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

const [
  { default: env },
  { default: User },
  { default: Token },
  { default: Property },
  { provisionAdmin },
  { hashRefreshToken },
  { REFRESH_COOKIE_NAME },
  helpers,
] = await Promise.all([
  import("../src/configs/env.js"),
  import("../src/features/users/user.model.js"),
  import("../src/features/users/refToken/token.model.js"),
  import("../src/features/properties/property.model.js"),
  import("../scripts/create-admin.js"),
  import("../src/utils/token.js"),
  import("../src/utils/cookies.js"),
  import("./helpers/testHelpers.js"),
]);

const {
  apiRequest,
  buildPropertyPayload,
  clearTestDB,
  connectTestDB,
  createAndLoginAdmin,
  createTestCategoryDirect,
  disconnectTestDB,
  generateCustomAccessToken,
  loginTestUser,
  startTestServer,
  stopTestServer,
} = helpers;

let server;
let baseUrl;

describe("Single Permanent Admin Authentication (/api/v1/auth)", () => {
  before(async () => {
    await connectTestDB("delala_single_admin_test");
    ({ server, baseUrl } = await startTestServer());
  });

  beforeEach(async () => {
    delete process.env.ENABLE_TEST_RATE_LIMIT;
    await clearTestDB();
  });

  after(async () => {
    delete process.env.ENABLE_TEST_RATE_LIMIT;
    await stopTestServer(server);
    await disconnectTestDB();
  });

  it("1. Successful admin login returns accessToken, HttpOnly cookie, and hides sensitive fields", async () => {
    const admin = await provisionAdmin({
      firstName: "Main",
      lastName: "Broker",
      email: "Broker@EthioDelala.com",
      password: "AdminPassword123!",
    });

    const loginRes = await loginTestUser(baseUrl, {
      email: "  BROKER@ethiodelala.com ",
      password: "AdminPassword123!",
    });

    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.success, true);
    assert.ok(loginRes.data.data.accessToken);
    assert.equal(loginRes.data.data.refreshToken, undefined);
    assert.equal(loginRes.data.data.user._id, admin._id.toString());
    assert.equal(loginRes.data.data.user.email, "broker@ethiodelala.com");
    assert.equal(loginRes.data.data.user.role, "admin");
    assert.equal(loginRes.data.data.user.password, undefined);
    assert.equal(loginRes.data.data.user.refreshToken, undefined);
    assert.ok(loginRes.data.data.user.lastLoginAt);
    assert.ok(loginRes.cookie);
    assert.equal(loginRes.cookie.attrs.httponly, true);

    const dbAdmin = await User.findById(admin._id).select("+refreshToken");
    assert.equal(dbAdmin.refreshToken, hashRefreshToken(loginRes.cookie.value));
  });

  it("2-3. Invalid password and unknown email return generic 401 INVALID_CREDENTIALS", async () => {
    await provisionAdmin({
      firstName: "Main",
      lastName: "Broker",
      email: "admin@example.com",
      password: "AdminPassword123!",
    });

    const wrongPass = await loginTestUser(baseUrl, {
      email: "admin@example.com",
      password: "WrongPassword999!",
    });
    const unknownEmail = await loginTestUser(baseUrl, {
      email: "unknown@example.com",
      password: "AdminPassword123!",
    });

    assert.equal(wrongPass.status, 401);
    assert.equal(wrongPass.data.code, "INVALID_CREDENTIALS");
    assert.equal(wrongPass.data.message, "Invalid credentials.");

    assert.equal(unknownEmail.status, 401);
    assert.equal(unknownEmail.data.code, "INVALID_CREDENTIALS");
    assert.equal(unknownEmail.data.message, wrongPass.data.message);
  });

  it("4, 18. Inactive admin rejected on login (403) and /me (401); expired access token rejected (401 TOKEN_EXPIRED)", async () => {
    const { admin, res: loginRes } = await createAndLoginAdmin(baseUrl);
    const token = loginRes.data.data.accessToken;

    const meRes = await apiRequest(baseUrl, "/api/v1/auth/me", { token });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.data._id, admin._id.toString());

    const expiredToken = generateCustomAccessToken(
      { sub: admin._id.toString(), role: "admin" },
      { expiresIn: "-10s" }
    );
    const expiredRes = await apiRequest(baseUrl, "/api/v1/auth/me", {
      token: expiredToken,
    });
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.data.code, "TOKEN_EXPIRED");

    await User.updateOne({ _id: admin._id }, { $set: { isActive: false } });
    const inactiveMe = await apiRequest(baseUrl, "/api/v1/auth/me", { token });
    assert.equal(inactiveMe.status, 401);
    assert.equal(inactiveMe.data.code, "USER_INACTIVE");

    const inactiveLogin = await loginTestUser(baseUrl, {
      email: admin.email,
      password: "StrongPass123!",
    });
    assert.equal(inactiveLogin.status, 403);
    assert.equal(inactiveLogin.data.code, "USER_DISABLED");
  });

  it("5-6. Public registration and admin creation HTTP endpoints are completely unavailable (404)", async () => {
    const body = {
      firstName: "Attacker",
      lastName: "User",
      email: "attacker@example.com",
      password: "Password123!",
      phone: "0911223344",
    };

    const blockedEndpoints = [
      { method: "POST", path: "/api/v1/users/signup" },
      { method: "POST", path: "/api/v1/users/register" },
      { method: "POST", path: "/api/v1/users" },
      { method: "POST", path: "/api/v1/auth/signup" },
      { method: "POST", path: "/api/v1/auth/register" },
      { method: "POST", path: "/api/v1/auth/create-admin" },
      { method: "GET", path: "/api/v1/users/123" },
      { method: "PATCH", path: "/api/v1/users/user/123" },
      { method: "DELETE", path: "/api/v1/users/user/123" },
    ];

    for (const ep of blockedEndpoints) {
      const res = await apiRequest(baseUrl, ep.path, {
        method: ep.method,
        body: ep.method === "GET" || ep.method === "DELETE" ? undefined : body,
      });
      assert.equal(res.status, 404, `Expected 404 for ${ep.method} ${ep.path}`);
      assert.equal(res.data.code, "ROUTE_NOT_FOUND");
    }
  });

  it("7-8. Second admin creation rejected sequentially/concurrently and enforced by MongoDB unique partial index", async () => {
    const indexes = await User.collection.indexes();
    const uniqueAdminIndex = indexes.find(
      (idx) =>
        idx.key?.role === 1 &&
        idx.unique === true &&
        idx.partialFilterExpression?.role === "admin"
    );
    assert.ok(uniqueAdminIndex, "Unique partial index on role: 'admin' must exist");

    // Concurrent provisioning attempts: at most one succeeds
    const concurrentResults = await Promise.allSettled([
      provisionAdmin({
        firstName: "First",
        lastName: "Admin",
        email: "first@example.com",
        password: "Password123!",
      }),
      provisionAdmin({
        firstName: "Second",
        lastName: "Admin",
        email: "second@example.com",
        password: "Password123!",
      }),
    ]);

    const fulfilled = concurrentResults.filter((r) => r.status === "fulfilled");
    const rejected = concurrentResults.filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(rejected[0].reason.code, "ADMIN_ALREADY_EXISTS");

    // Sequential attempt also rejected
    await assert.rejects(
      () =>
        provisionAdmin({
          firstName: "Third",
          lastName: "Admin",
          email: "third@example.com",
          password: "Password123!",
        }),
      (err) => err.code === "ADMIN_ALREADY_EXISTS"
    );

    // Direct MongoDB insert bypassing application code must also fail with 11000
    await assert.rejects(
      () =>
        User.collection.insertOne({
          email: "raw@example.com",
          firstName: "Raw",
          lastName: "Admin",
          password: "hashed_password",
          role: "admin",
          isActive: true,
        }),
      (err) => err.code === 11000
    );

    assert.equal(await User.countDocuments({ role: "admin" }), 1);
  });

  it("9-11. Unauthorized requests to property, category, inquiry, and notification management are rejected (401 / 403)", async () => {
    const category = await createTestCategoryDirect({ category: "Villas" });
    const property = await Property.create(buildPropertyPayload(category._id));

    const nonAdminId = new mongoose.Types.ObjectId();
    await User.collection.insertOne({
      _id: nonAdminId,
      email: "nonadmin@example.com",
      firstName: "Non",
      lastName: "Admin",
      password: "hashed_password",
      role: "visitor",
      isActive: true,
    });
    const nonAdminToken = generateCustomAccessToken({
      sub: nonAdminId.toString(),
      role: "visitor",
    });

    const protectedAdminRoutes = [
      { method: "GET", path: "/api/v1/properties/admin/all" },
      { method: "GET", path: "/api/v1/properties/admin/statistics" },
      { method: "POST", path: "/api/v1/properties", body: buildPropertyPayload(category._id) },
      { method: "PATCH", path: `/api/v1/properties/${property._id}`, body: { name: "Hijack" } },
      { method: "DELETE", path: `/api/v1/properties/${property._id}` },
      { method: "POST", path: "/api/v1/categories/new", body: { category: "HackCat" } },
      { method: "PATCH", path: `/api/v1/categories/${category._id}`, body: { category: "HackCat" } },
      { method: "DELETE", path: `/api/v1/categories/${category._id}` },
      { method: "GET", path: "/api/v1/inquiries" },
      { method: "GET", path: "/api/v1/notifications" },
      { method: "GET", path: "/api/v1/auth/me" },
      { method: "PATCH", path: "/api/v1/auth/change-password", body: { currentPassword: "a", newPassword: "b" } },
    ];

    for (const route of protectedAdminRoutes) {
      const unauth = await apiRequest(baseUrl, route.path, {
        method: route.method,
        body: route.body,
      });
      assert.equal(unauth.status, 401, `Expected 401 for ${route.method} ${route.path}`);

      const forbidden = await apiRequest(baseUrl, route.path, {
        method: route.method,
        token: nonAdminToken,
        body: route.body,
      });
      assert.equal(forbidden.status, 403, `Expected 403 for ${route.method} ${route.path}`);
      assert.equal(forbidden.data.code, "FORBIDDEN");
    }
  });

  it("12-13. Public property browsing, category listing, and inquiry submission still work without auth", async () => {
    const category = await createTestCategoryDirect({ category: "Condos" });
    const property = await Property.create(
      buildPropertyPayload(category._id, { isFeatured: true })
    );

    const propsRes = await apiRequest(baseUrl, "/api/v1/properties");
    assert.equal(propsRes.status, 200);
    assert.equal(propsRes.data.data.properties.length, 1);

    const featuredRes = await apiRequest(baseUrl, "/api/v1/properties/featured");
    assert.equal(featuredRes.status, 200);
    assert.equal(featuredRes.data.data.length, 1);

    const catsRes = await apiRequest(baseUrl, "/api/v1/categories");
    assert.equal(catsRes.status, 200);
    assert.equal(catsRes.data.data.length, 1);

    const inquiryRes = await apiRequest(baseUrl, "/api/v1/inquiries", {
      method: "POST",
      body: {
        property: property._id.toString(),
        fullName: "Public Visitor",
        phone: "0911223344",
        message: "Interested in viewing this property.",
      },
    });
    assert.equal(inquiryRes.status, 201);
  });

  it("14-16, 19. Refresh-token rotation, reuse detection, logout invalidation, and invalid refresh token", async () => {
    const { res: loginRes } = await createAndLoginAdmin(baseUrl);
    const token1 = loginRes.cookie.value;

    // Invalid refresh token
    const invalidRefresh = await apiRequest(baseUrl, "/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=invalid-token` },
    });
    assert.equal(invalidRefresh.status, 401);
    assert.equal(invalidRefresh.data.code, "INVALID_REFRESH_TOKEN");

    // Rotation: token1 -> token2
    const refresh1 = await apiRequest(baseUrl, "/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${token1}` },
    });
    assert.equal(refresh1.status, 200);
    const token2 = refresh1.cookie.value;
    assert.notEqual(token2, token1);

    // Reuse detection: replaying token1 revokes family & clears User.refreshToken
    const reuseRes = await apiRequest(baseUrl, "/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${token1}` },
    });
    assert.equal(reuseRes.status, 401);
    assert.equal(reuseRes.data.code, "TOKEN_REUSE_DETECTED");

    const token2AfterReuse = await apiRequest(baseUrl, "/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${token2}` },
    });
    assert.equal(token2AfterReuse.status, 401);

    // Fresh login then logout invalidates token and prevents reuse
    const freshLogin = await loginTestUser(baseUrl, {
      email: loginRes.data.data.user.email,
      password: "StrongPass123!",
    });
    const activeToken = freshLogin.cookie.value;

    const logoutRes = await apiRequest(baseUrl, "/api/v1/auth/logout", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${activeToken}` },
    });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.cookie.value, "");

    const afterLogout = await apiRequest(baseUrl, "/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${activeToken}` },
    });
    assert.equal(afterLogout.status, 401);
  });

  it("17. Password change requires current password, hashes new password, invalidates refresh sessions, and requires fresh login", async () => {
    const { payload, admin, res: loginRes } = await createAndLoginAdmin(baseUrl);
    const accessToken = loginRes.data.data.accessToken;
    const oldRefreshToken = loginRes.cookie.value;

    // Wrong current password rejected
    const wrongCurrent = await apiRequest(
      baseUrl,
      "/api/v1/auth/change-password",
      {
        method: "PATCH",
        token: accessToken,
        body: {
          currentPassword: "WrongCurrentPassword!",
          newPassword: "NewAdminPassword999!",
        },
      }
    );
    assert.equal(wrongCurrent.status, 401);

    // Same password rejected
    const samePass = await apiRequest(baseUrl, "/api/v1/auth/change-password", {
      method: "PATCH",
      token: accessToken,
      body: {
        currentPassword: payload.password,
        newPassword: payload.password,
      },
    });
    assert.equal(samePass.status, 400);

    // Valid password change
    const changeRes = await apiRequest(
      baseUrl,
      "/api/v1/auth/change-password",
      {
        method: "PATCH",
        token: accessToken,
        body: {
          currentPassword: payload.password,
          newPassword: "NewAdminPassword999!",
        },
      }
    );
    assert.equal(changeRes.status, 200);
    assert.equal(changeRes.cookie.value, "");

    const dbAdmin = await User.findById(admin._id).select("+refreshToken");
    assert.equal(dbAdmin.refreshToken, null);
    assert.equal(await Token.countDocuments({ user: admin._id, revokedAt: null }), 0);

    // Old refresh token rejected
    const refreshAfterChange = await apiRequest(baseUrl, "/api/v1/auth/refresh", {
      method: "POST",
      headers: { Cookie: `${REFRESH_COOKIE_NAME}=${oldRefreshToken}` },
    });
    assert.equal(refreshAfterChange.status, 401);

    // Old password rejected, new password succeeds
    const oldPassLogin = await loginTestUser(baseUrl, {
      email: payload.email,
      password: payload.password,
    });
    assert.equal(oldPassLogin.status, 401);

    const newPassLogin = await loginTestUser(baseUrl, {
      email: payload.email,
      password: "NewAdminPassword999!",
    });
    assert.equal(newPassLogin.status, 200);
    assert.ok(newPassLogin.data.data.accessToken);
  });

  it("20. Login rate limiting blocks excessive login attempts with 429 AUTH_RATE_LIMIT_EXCEEDED", async () => {
    await provisionAdmin({
      firstName: "Rate",
      lastName: "Limited",
      email: "ratelimit@example.com",
      password: "StrongPass123!",
    });

    process.env.ENABLE_TEST_RATE_LIMIT = "true";
    try {
      let rateLimitedRes = null;
      for (let i = 0; i <= env.AUTH_RATE_LIMIT_MAX + 1; i += 1) {
        const res = await loginTestUser(baseUrl, {
          email: "ratelimit@example.com",
          password: "WrongPassword!",
        });
        if (res.status === 429) {
          rateLimitedRes = res;
          break;
        }
      }

      assert.ok(rateLimitedRes, "Expected login rate limiter to return 429");
      assert.equal(rateLimitedRes.status, 429);
      assert.equal(rateLimitedRes.data.code, "AUTH_RATE_LIMIT_EXCEEDED");
    } finally {
      delete process.env.ENABLE_TEST_RATE_LIMIT;
    }
  });
});
