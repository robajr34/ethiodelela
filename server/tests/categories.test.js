process.env.NODE_ENV = "test";

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

const [{ default: Category }, { default: Property }, helpers] = await Promise.all([
  import("../src/features/categories/category.model.js"),
  import("../src/features/properties/property.model.js"),
  import("./helpers/testHelpers.js"),
]);

const {
  apiRequest,
  buildPropertyPayload,
  clearTestDB,
  connectTestDB,
  createTestCategoryDirect,
  disconnectTestDB,
  signupTestUser,
  startTestServer,
  stopTestServer,
} = helpers;

let server;
let baseUrl;

describe("Categories API (/api/v1/categories)", () => {
  before(async () => {
    await connectTestDB("delala_categories_test");
    ({ server, baseUrl } = await startTestServer());
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await stopTestServer(server);
    await disconnectTestDB();
  });

  describe("GET /api/v1/categories", () => {
    it("returns 200 and empty array when no categories exist", async () => {
      const res = await apiRequest(baseUrl, "/api/v1/categories");

      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.deepEqual(res.data.data, []);
    });

    it("returns 200 with all stored categories", async () => {
      await createTestCategoryDirect({
        category: "Apartments",
        description: "Modern apartments",
      });
      await createTestCategoryDirect({
        category: "Villas",
        description: "Luxury villas",
      });

      const res = await apiRequest(baseUrl, "/api/v1/categories");

      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.length, 2);
      const names = res.data.data.map((c) => c.category).sort();
      assert.deepEqual(names, ["Apartments", "Villas"]);
    });
    it("returns 200 with availableCount when includeCounts=true", async () => {
      const apt = await createTestCategoryDirect({ category: "Apartments" });
      const land = await createTestCategoryDirect({ category: "Land" });

      await Property.create([
        buildPropertyPayload(apt._id, { status: "available" }),
        buildPropertyPayload(apt._id, { status: "available" }),
        buildPropertyPayload(apt._id, { status: "sold" }),
      ]);

      const res = await apiRequest(
        baseUrl,
        "/api/v1/categories?includeCounts=true",
      );

      assert.equal(res.status, 200);
      const byId = new Map(res.data.data.map((c) => [c._id, c]));
      assert.equal(byId.get(apt._id.toString()).availableCount, 2);
      assert.equal(byId.get(land._id.toString()).availableCount, 0);
    });
  });

  describe("POST /api/v1/categories/new", () => {
    it("creates category with generated slug when authenticated as admin", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;

      const res = await apiRequest(baseUrl, "/api/v1/categories/new", {
        method: "POST",
        token,
        body: {
          category: "Residential Homes",
          description: "Single family homes",
        },
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.equal(res.data.message, "Category created.");
      assert.equal(res.data.data.category, "Residential Homes");
      assert.equal(res.data.data.slug, "residential-homes");
      assert.equal(res.data.data.isActive, true);
    });

    it("creates subcategory with valid parent ObjectId", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;
      const parentCat = await createTestCategoryDirect({ category: "Real Estate" });

      const res = await apiRequest(baseUrl, "/api/v1/categories/new", {
        method: "POST",
        token,
        body: {
          category: "Condominiums",
          parent: parentCat._id.toString(),
        },
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.data.parent, parentCat._id.toString());
    });

    it("rejects invalid category fields with 400 VALIDATION_ERROR", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;

      const invalidPayloads = [
        {},
        { category: "A" },
        { category: "X".repeat(51) },
        { category: "Valid Name", parent: "not-an-object-id" },
        { category: "Valid Name", description: "D".repeat(301) },
      ];

      for (const body of invalidPayloads) {
        const res = await apiRequest(baseUrl, "/api/v1/categories/new", {
          method: "POST",
          token,
          body,
        });
        assert.equal(res.status, 400);
        assert.equal(res.data.code, "VALIDATION_ERROR");
      }
    });

    it("[BUG] Special-character-only category name '!!!' produces empty slug and triggers 400 MONGOOSE_VALIDATION_ERROR instead of clean validation", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;

      const res = await apiRequest(baseUrl, "/api/v1/categories/new", {
        method: "POST",
        token,
        body: { category: "!!!" },
      });

      assert.equal(res.status, 400);
      assert.equal(res.data.code, "VALIDATION_ERROR");
    });

    it("[BUG] Duplicate category returns 409 with error code CATEGORY_EXISTS (currently missing code due to uppercase CODE key)", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;
      await createTestCategoryDirect({ category: "Commercial" });

      const res = await apiRequest(baseUrl, "/api/v1/categories/new", {
        method: "POST",
        token,
        body: { category: "Commercial" },
      });

      assert.equal(res.status, 409);
      assert.equal(res.data.code, "CATEGORY_EXISTS");
    });

    it("[SECURITY] Unauthenticated POST /api/v1/categories/new should be rejected with 401", async () => {
      const res = await apiRequest(baseUrl, "/api/v1/categories/new", {
        method: "POST",
        body: { category: "Unauthorized Category" },
      });

      assert.equal(res.status, 401);
    });
  });

  describe("PATCH /api/v1/categories/:id", () => {
    it("updates category name, regenerates slug, and updates description", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;
      const cat = await createTestCategoryDirect({ category: "Old Name" });

      const res = await apiRequest(baseUrl, `/api/v1/categories/${cat._id}`, {
        method: "PATCH",
        token,
        body: {
          category: "New Updated Name",
          description: "Updated desc",
        },
      });

      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.category, "New Updated Name");
      assert.equal(res.data.data.slug, "new-updated-name");
      assert.equal(res.data.data.description, "Updated desc");
    });

    it("rejects empty body {} with 400 VALIDATION_ERROR and invalid ObjectId with 400 INVALID_ID", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;
      const cat = await createTestCategoryDirect({ category: "Land" });

      const emptyRes = await apiRequest(
        baseUrl,
        `/api/v1/categories/${cat._id}`,
        {
          method: "PATCH",
          token,
          body: {},
        }
      );
      assert.equal(emptyRes.status, 400);
      assert.equal(emptyRes.data.code, "VALIDATION_ERROR");

      const badIdRes = await apiRequest(
        baseUrl,
        "/api/v1/categories/not-a-valid-id",
        {
          method: "PATCH",
          token,
          body: { category: "Still Bad" },
        }
      );
      assert.equal(badIdRes.status, 400);
      assert.equal(badIdRes.data.code, "INVALID_ID");
    });

    it("[BUG] Updating nonexistent category returns 404 with code CATEGORY_NOT_FOUND", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;
      const missingId = new mongoose.Types.ObjectId().toString();
      const res = await apiRequest(baseUrl, `/api/v1/categories/${missingId}`, {
        method: "PATCH",
        token,
        body: { category: "Ghost" },
      });

      assert.equal(res.status, 404);
      assert.equal(res.data.code, "CATEGORY_NOT_FOUND");
    });

    it("updates parent category and rejects self-parenting or nonexistent parent", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;
      const parentCat = await createTestCategoryDirect({ category: "Residential" });
      const childCat = await createTestCategoryDirect({ category: "Villas" });

      const selfRes = await apiRequest(
        baseUrl,
        `/api/v1/categories/${childCat._id}`,
        {
          method: "PATCH",
          token,
          body: { parent: childCat._id.toString() },
        },
      );
      assert.equal(selfRes.status, 400);

      const missingParentRes = await apiRequest(
        baseUrl,
        `/api/v1/categories/${childCat._id}`,
        {
          method: "PATCH",
          token,
          body: { parent: new mongoose.Types.ObjectId().toString() },
        },
      );
      assert.equal(missingParentRes.status, 404);

      const okRes = await apiRequest(
        baseUrl,
        `/api/v1/categories/${childCat._id}`,
        {
          method: "PATCH",
          token,
          body: { parent: parentCat._id.toString() },
        },
      );
      assert.equal(okRes.status, 200);
      assert.equal(okRes.data.data.parent, parentCat._id.toString());
    });

    it("[SECURITY] Unauthenticated PATCH /api/v1/categories/:id should be rejected with 401", async () => {
      const cat = await createTestCategoryDirect({ category: "Protected" });

      const res = await apiRequest(baseUrl, `/api/v1/categories/${cat._id}`, {
        method: "PATCH",
        body: { category: "Hijacked" },
      });

      assert.equal(res.status, 401);
    });
  });

  describe("DELETE /api/v1/categories/:id", () => {
    it("[BUG] Deletes an existing category and removes it from MongoDB", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;
      const cat = await createTestCategoryDirect({ category: "To Delete" });

      const res = await apiRequest(baseUrl, `/api/v1/categories/${cat._id}`, {
        method: "DELETE",
        token,
      });

      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);

      const inDb = await Category.findById(cat._id);
      assert.equal(inDb, null);
    });

    it("[BUG] Nonexistent category returns 404 with code CATEGORY_NOT_FOUND", async () => {
      const { res: authRes } = await signupTestUser(baseUrl);
      const token = authRes.data.data.accessToken;
      const missingId = new mongoose.Types.ObjectId().toString();
      const res = await apiRequest(baseUrl, `/api/v1/categories/${missingId}`, {
        method: "DELETE",
        token,
      });

      assert.equal(res.status, 404);
      assert.equal(res.data.code, "CATEGORY_NOT_FOUND");
    });

    it("[SECURITY] Unauthenticated DELETE /api/v1/categories/:id should be rejected with 401", async () => {
      const cat = await createTestCategoryDirect({ category: "NoAuthDelete" });

      const res = await apiRequest(baseUrl, `/api/v1/categories/${cat._id}`, {
        method: "DELETE",
      });

      assert.equal(res.status, 401);
    });
  });
});
