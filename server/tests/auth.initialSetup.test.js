process.env.NODE_ENV = "test";
process.env.ADMIN_SETUP_SECRET = "test-super-secret-setup-key-2026";

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

const [
  { default: User },
  { default: Property },
  { provisionAdmin },
  helpers,
] = await Promise.all([
  import("../src/features/users/user.model.js"),
  import("../src/features/properties/property.model.js"),
  import("../scripts/create-admin.js"),
  import("./helpers/testHelpers.js"),
]);

const {
  apiRequest,
  buildPropertyPayload,
  clearTestDB,
  connectTestDB,
  createTestCategoryDirect,
  disconnectTestDB,
  loginTestUser,
  startTestServer,
  stopTestServer,
} = helpers;

const SETUP_SECRET = process.env.ADMIN_SETUP_SECRET;

let server;
let baseUrl;

describe("One-Time Admin Initial Setup (/api/v1/auth/setup-status, /initial-setup)", () => {
  before(async () => {
    await connectTestDB("delala_initial_setup_test");
    ({ server, baseUrl } = await startTestServer());
  });

  beforeEach(async () => {
    process.env.ADMIN_SETUP_SECRET = SETUP_SECRET;
    await clearTestDB();
  });

  after(async () => {
    await stopTestServer(server);
    await disconnectTestDB();
  });

  it("1. Setup status returns setupRequired: true when no admin exists", async () => {
    const res = await apiRequest(baseUrl, "/api/v1/auth/setup-status");

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.setupRequired, true);
  });

  it("2-4, 8. Successful first admin creation locks setup-status & subsequent setup with 403, and normal login works", async () => {
    const setupRes = await apiRequest(baseUrl, "/api/v1/auth/initial-setup", {
      method: "POST",
      headers: { "x-setup-secret": SETUP_SECRET },
      body: {
        firstName: "Dawit",
        lastName: "Bekele",
        email: "Dawit.Admin@EthioDelala.com",
        password: "AdminSetupPassword123!",
      },
    });

    assert.equal(setupRes.status, 201);
    assert.equal(setupRes.data.success, true);
    assert.equal(setupRes.data.data.user.email, "dawit.admin@ethiodelala.com");
    assert.equal(setupRes.data.data.user.role, "admin");
    assert.equal(setupRes.data.data.user.password, undefined);
    assert.equal(setupRes.data.data.user.refreshToken, undefined);

    const dbAdmin = await User.findOne({ role: "admin" }).select("+password");
    assert.ok(dbAdmin);
    assert.notEqual(dbAdmin.password, "AdminSetupPassword123!");
    assert.ok(dbAdmin.password.startsWith("$2"));

    // 3. Setup status now returns 403
    const statusAfter = await apiRequest(baseUrl, "/api/v1/auth/setup-status");
    assert.equal(statusAfter.status, 403);
    assert.equal(statusAfter.data.code, "ADMIN_ALREADY_EXISTS");

    // 4. Second setup attempt returns 403 even with valid secret
    const secondSetup = await apiRequest(baseUrl, "/api/v1/auth/initial-setup", {
      method: "POST",
      headers: { "x-setup-secret": SETUP_SECRET },
      body: {
        firstName: "Second",
        lastName: "Admin",
        email: "second@ethiodelala.com",
        password: "SecondPassword123!",
      },
    });
    assert.equal(secondSetup.status, 403);
    assert.equal(secondSetup.data.code, "ADMIN_ALREADY_EXISTS");

    // 8. Normal login works with created admin
    const loginRes = await loginTestUser(baseUrl, {
      email: "dawit.admin@ethiodelala.com",
      password: "AdminSetupPassword123!",
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.data.data.accessToken);
    assert.ok(loginRes.cookie);

    const meRes = await apiRequest(baseUrl, "/api/v1/auth/me", {
      token: loginRes.data.data.accessToken,
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.data.email, "dawit.admin@ethiodelala.com");
  });

  it("5. Missing or invalid setup secret is rejected with 403 and client-supplied role is rejected with 400", async () => {
    const missingSecret = await apiRequest(
      baseUrl,
      "/api/v1/auth/initial-setup",
      {
        method: "POST",
        body: {
          firstName: "No",
          lastName: "Secret",
          email: "nosecret@example.com",
          password: "StrongPassword123!",
        },
      }
    );
    assert.equal(missingSecret.status, 403);
    assert.equal(missingSecret.data.code, "INVALID_SETUP_SECRET");

    const wrongSecret = await apiRequest(
      baseUrl,
      "/api/v1/auth/initial-setup",
      {
        method: "POST",
        headers: { "x-setup-secret": "wrong-secret-value" },
        body: {
          firstName: "Wrong",
          lastName: "Secret",
          email: "wrongsecret@example.com",
          password: "StrongPassword123!",
        },
      }
    );
    assert.equal(wrongSecret.status, 403);
    assert.equal(wrongSecret.data.code, "INVALID_SETUP_SECRET");

    const clientRoleAttempt = await apiRequest(
      baseUrl,
      "/api/v1/auth/initial-setup",
      {
        method: "POST",
        headers: { "x-setup-secret": SETUP_SECRET },
        body: {
          firstName: "Role",
          lastName: "Spoof",
          email: "spoof@example.com",
          password: "StrongPassword123!",
          role: "admin",
        },
      }
    );
    assert.equal(clientRoleAttempt.status, 400);
    assert.equal(clientRoleAttempt.data.code, "VALIDATION_ERROR");

    assert.equal(await User.countDocuments(), 0);
  });

  it("6-7. Two concurrent setup requests cannot create two admins and CLI duplicate admin is rejected", async () => {
    const [res1, res2] = await Promise.all([
      apiRequest(baseUrl, "/api/v1/auth/initial-setup", {
        method: "POST",
        headers: { "x-setup-secret": SETUP_SECRET },
        body: {
          firstName: "Concurrent",
          lastName: "One",
          email: "concurrent1@example.com",
          password: "StrongPassword123!",
        },
      }),
      apiRequest(baseUrl, "/api/v1/auth/initial-setup", {
        method: "POST",
        headers: { "x-setup-secret": SETUP_SECRET },
        body: {
          firstName: "Concurrent",
          lastName: "Two",
          email: "concurrent2@example.com",
          password: "StrongPassword123!",
        },
      }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 403]);
    assert.equal(await User.countDocuments({ role: "admin" }), 1);

    await assert.rejects(
      () =>
        provisionAdmin({
          firstName: "Cli",
          lastName: "Duplicate",
          email: "clidup@example.com",
          password: "StrongPassword123!",
        }),
      (err) => err.code === "ADMIN_ALREADY_EXISTS"
    );
  });

  it("9-10. Public registration is unavailable and public property browsing + inquiry submission still work", async () => {
    for (const path of [
      "/api/v1/users/signup",
      "/api/v1/auth/signup",
      "/api/v1/auth/register",
    ]) {
      const regRes = await apiRequest(baseUrl, path, {
        method: "POST",
        body: {
          firstName: "Public",
          lastName: "User",
          email: "pub@example.com",
          password: "Password123!",
        },
      });
      assert.equal(regRes.status, 404);
    }

    const category = await createTestCategoryDirect({ category: "Homes" });
    const property = await Property.create(buildPropertyPayload(category._id));

    const propsRes = await apiRequest(baseUrl, "/api/v1/properties");
    assert.equal(propsRes.status, 200);
    assert.equal(propsRes.data.data.properties.length, 1);

    const inquiryRes = await apiRequest(baseUrl, "/api/v1/inquiries", {
      method: "POST",
      body: {
        property: property._id.toString(),
        fullName: "Visitor Name",
        phone: "0911223344",
        message: "Please contact me regarding this home.",
      },
    });
    assert.equal(inquiryRes.status, 201);
  });
});
