process.env.NODE_ENV = "test";

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

const {
  apiRequest,
  connectTestDB,
  disconnectTestDB,
  startTestServer,
  stopTestServer,
} = await import("./helpers/testHelpers.js");

let server;
let baseUrl;

describe("Health, Routing, Security & Error Middleware", () => {
  before(async () => {
    await connectTestDB("delala_health_test");
    ({ server, baseUrl } = await startTestServer());
  });

  after(async () => {
    await stopTestServer(server);
    await disconnectTestDB();
  });

  it("GET /health returns 200 with healthy API and database status", async () => {
    const res = await apiRequest(baseUrl, "/health");

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.statusCode, 200);
    assert.equal(res.data.message, "EthioDelala API is healthy");
    assert.equal(res.data.data.status, "ok");
    assert.equal(res.data.data.environment, "test");
    assert.equal(res.data.data.database, "connected");
    assert.equal(typeof res.data.data.uptime, "number");
    assert.ok(Date.parse(res.data.data.timestamp));
  });

  it("GET /api/v1/health returns 200 with healthy API status", async () => {
    const res = await apiRequest(baseUrl, "/api/v1/health");

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.database, "connected");
  });

  it("Unknown route returns 404 with ROUTE_NOT_FOUND", async () => {
    const res = await apiRequest(baseUrl, "/api/v1/does-not-exist");

    assert.equal(res.status, 404);
    assert.equal(res.data.success, false);
    assert.equal(res.data.code, "ROUTE_NOT_FOUND");
    assert.match(res.data.message, /Route not found: GET \/api\/v1\/does-not-exist/);
  });

  it("Unimplemented feature mount (/uploads) currently returns 404", async () => {
    const uploadRes = await apiRequest(baseUrl, "/api/v1/uploads");

    assert.equal(uploadRes.status, 404);
    assert.equal(uploadRes.data.success, false);
    assert.equal(uploadRes.data.code, "ROUTE_NOT_FOUND");
  });

  it("Malformed JSON request body returns 400 INVALID_JSON", async () => {
    const res = await apiRequest(baseUrl, "/api/v1/auth/login", {
      method: "POST",
      rawBody: '{"email": "broken@example.com"',
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.success, false);
    assert.equal(res.data.code, "INVALID_JSON");
    assert.equal(res.data.message, "Malformed JSON payload");
  });

  it("Disallowed Origin header is rejected with 403 CORS_FORBIDDEN", async () => {
    const res = await apiRequest(baseUrl, "/health", {
      headers: { Origin: "https://evil.example.com" },
    });

    assert.equal(res.status, 403);
    assert.equal(res.data.success, false);
    assert.equal(res.data.code, "CORS_FORBIDDEN");
  });

  it("Allowed Origin header receives Access-Control-Allow-Origin and credentials header", async () => {
    const res = await apiRequest(baseUrl, "/health", {
      headers: { Origin: "http://localhost:3000" },
    });

    assert.equal(res.status, 200);
    assert.equal(
      res.headers.get("access-control-allow-origin"),
      "http://localhost:3000"
    );
    assert.equal(res.headers.get("access-control-allow-credentials"), "true");
  });
});
