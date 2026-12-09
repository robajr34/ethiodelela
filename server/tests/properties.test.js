process.env.NODE_ENV = "test";

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

const [{ default: Property }, { default: User }, helpers] = await Promise.all([
  import("../src/features/properties/property.model.js"),
  import("../src/features/users/user.model.js"),
  import("./helpers/testHelpers.js"),
]);

const {
  apiRequest,
  buildPropertyPayload,
  clearTestDB,
  connectTestDB,
  createTestCategoryDirect,
  disconnectTestDB,
  generateCustomAccessToken,
  signupTestUser,
  startTestServer,
  stopTestServer,
} = helpers;

let server;
let baseUrl;

describe("Properties API (/api/v1/properties)", () => {
  before(async () => {
    await connectTestDB("delala_properties_test");
    ({ server, baseUrl } = await startTestServer());
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await stopTestServer(server);
    await disconnectTestDB();
  });

  const setupAdminAndCategory = async () => {
    const [{ res: authRes }, category] = await Promise.all([
      signupTestUser(baseUrl),
      createTestCategoryDirect({ category: "Apartments" }),
    ]);

    return {
      adminToken: authRes.data.data.accessToken,
      adminId: authRes.data.data.user._id,
      category,
    };
  };

  describe("POST /api/v1/properties (Create Property)", () => {
    it("creates a valid property as admin, returns 201 with discountedPrice virtual", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      const payload = buildPropertyPayload(category._id, {
        price: 10000000,
        discount: 10,
      });

      const res = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: payload,
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.name, payload.name);
      assert.equal(res.data.data.status, "available");
      assert.equal(res.data.data.discountedPrice, 9000000);
      assert.ok(res.data.data.publishedAt);
    });

    it("rejects unauthenticated requests (401) and non-admin role users (403 FORBIDDEN)", async () => {
      const { category } = await setupAdminAndCategory();
      const payload = buildPropertyPayload(category._id);

      const noAuth = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        body: payload,
      });
      assert.equal(noAuth.status, 401);

      const nonAdminId = new mongoose.Types.ObjectId();
      await User.collection.insertOne({
        _id: nonAdminId,
        email: `nonadmin_${Date.now()}@example.com`,
        firstName: "Regular",
        lastName: "Visitor",
        password: "hashed_dummy_password",
        role: "visitor",
        isActive: true,
      });
      const nonAdminToken = generateCustomAccessToken({
        sub: nonAdminId.toString(),
        role: "visitor",
      });

      const forbiddenRes = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: nonAdminToken,
        body: payload,
      });
      assert.equal(forbiddenRes.status, 403);
      assert.equal(forbiddenRes.data.code, "FORBIDDEN");
    });

    it("rejects missing property name, missing category, and invalid category ObjectId", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const missingName = buildPropertyPayload(category._id);
      delete missingName.name;
      const r1 = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: missingName,
      });
      assert.equal(r1.status, 400);

      const missingCategory = buildPropertyPayload(category._id);
      delete missingCategory.category;
      const r2 = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: missingCategory,
      });
      assert.equal(r2.status, 400);

      const badCatId = buildPropertyPayload("not-an-object-id");
      const r3 = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: badCatId,
      });
      assert.equal(r3.status, 400);
    });

    it("[BUG] Rejects nonexistent category ObjectId instead of creating dangling reference", async () => {
      const { adminToken } = await setupAdminAndCategory();
      const nonexistentCategoryId = new mongoose.Types.ObjectId().toString();
      const payload = buildPropertyPayload(nonexistentCategoryId);

      const res = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: payload,
      });

      assert.ok(res.status === 400 || res.status === 404);
    });

    it("rejects invalid price (0, negative, non-numeric) and invalid discount (<0, >100)", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      for (const price of [0, -500, "free"]) {
        const res = await apiRequest(baseUrl, "/api/v1/properties", {
          method: "POST",
          token: adminToken,
          body: buildPropertyPayload(category._id, { price }),
        });
        assert.equal(res.status, 400);
      }

      for (const discount of [-1, 101]) {
        const res = await apiRequest(baseUrl, "/api/v1/properties", {
          method: "POST",
          token: adminToken,
          body: buildPropertyPayload(category._id, { discount }),
        });
        assert.equal(res.status, 400);
      }
    });

    it("rejects > 10 images and invalid image objects", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const tooManyImages = Array.from({ length: 11 }, (_, i) => ({
        url: `https://example.com/${i}.jpg`,
        publicId: `img_${i}`,
      }));
      const r1 = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, { images: tooManyImages }),
      });
      assert.equal(r1.status, 400);

      const invalidImageObj = [{ url: "https://example.com/only-url.jpg" }];
      const r2 = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, { images: invalidImageObj }),
      });
      assert.equal(r2.status, 400);
    });

    it("[BUG] Empty images array [] should be rejected if at least 1 image is required", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const res = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, { images: [] }),
      });

      assert.equal(res.status, 400);
    });

    it("rejects invalid location (missing region/city) and invalid additionalFeatures (>30 or empty string)", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const badLocation = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          location: { subCity: "Bole" },
        }),
      });
      assert.equal(badLocation.status, 400);

      const tooManyFeatures = Array.from({ length: 31 }, (_, i) => `Feat ${i}`);
      const rFeatLen = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          additionalFeatures: tooManyFeatures,
        }),
      });
      assert.equal(rFeatLen.status, 400);

      const rEmptyFeat = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          additionalFeatures: ["Parking", "   "],
        }),
      });
      assert.equal(rEmptyFeat.status, 400);
    });

    it("[BUG] Rejects non-object specifications (e.g. string or array) instead of storing Mixed primitive", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const res = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          specifications: "not-an-object",
        }),
      });

      assert.equal(res.status, 400);
    });

    it("[BUG / SECURITY] Should not allow mass-assignment of statistics/soldAt during property creation", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const res = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          statistics: { views: 9999, favorites: 500, inquiries: 100 },
        }),
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.data.statistics.views, 0);
    });
    it("[SECURITY] Rejects unsafe javascript:/data: image URLs in property creation", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      const res = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          images: [{ url: "javascript:alert(1)", publicId: "xss_1" }],
        }),
      });
      assert.equal(res.status, 400);
      assert.equal(res.data.code, "VALIDATION_ERROR");
    });
  });

  describe("GET /api/v1/properties, /featured, and /:propertyId (Public Retrieval)", () => {
    it("GET / returns only available properties with populated category and pagination", async () => {
      const { category } = await setupAdminAndCategory();
      const cat2 = await createTestCategoryDirect({ category: "Villas" });

      await Property.create([
        buildPropertyPayload(category._id, { name: "Available 1", price: 1000, status: "available" }),
        buildPropertyPayload(cat2._id, { name: "Available 2", price: 2000, status: "available" }),
        buildPropertyPayload(category._id, { name: "Reserved 1", price: 3000, status: "reserved" }),
        buildPropertyPayload(category._id, { name: "Sold 1", price: 4000, status: "sold" }),
        buildPropertyPayload(category._id, { name: "Inactive 1", price: 5000, status: "inactive" }),
      ]);

      const res = await apiRequest(baseUrl, "/api/v1/properties?page=1&limit=1");

      assert.equal(res.status, 200);
      assert.equal(res.data.data.properties.length, 1);
      assert.equal(res.data.data.pagination.total, 2);
      assert.equal(res.data.data.pagination.totalPages, 2);
      assert.equal(res.data.data.pagination.hasNextPage, true);
      assert.equal(res.data.data.pagination.hasPrevPage, false);
      assert.equal(res.data.data.properties[0].status, "available");
      assert.ok(res.data.data.properties[0].category.slug);
    });

    it("supports filtering by category and sorting by oldest/newest", async () => {
      const { category } = await setupAdminAndCategory();
      const cat2 = await createTestCategoryDirect({ category: "Land" });

      const first = await Property.create(
        buildPropertyPayload(category._id, { name: "First Apt", price: 1000 })
      );
      await new Promise((r) => setTimeout(r, 15));
      const second = await Property.create(
        buildPropertyPayload(category._id, { name: "Second Apt", price: 2000 })
      );
      await Property.create(
        buildPropertyPayload(cat2._id, { name: "Land Plot", price: 3000 })
      );

      const catRes = await apiRequest(
        baseUrl,
        `/api/v1/properties?category=${category._id}&sort=oldest`
      );
      assert.equal(catRes.status, 200);
      assert.equal(catRes.data.data.properties.length, 2);
      assert.equal(catRes.data.data.properties[0]._id, first._id.toString());
      assert.equal(catRes.data.data.properties[1]._id, second._id.toString());

      // Exact location dot-path and price filtering
      const locRes = await apiRequest(
        baseUrl,
        "/api/v1/properties?location.city=Addis%20Ababa&price=1000"
      );
      assert.equal(locRes.status, 200);
      assert.equal(locRes.data.data.properties.length, 1);
      assert.equal(locRes.data.data.properties[0]._id, first._id.toString());
    });

    it("[SECURITY / BUG] Raw query operator injection (?price[$gt]=0 or ?status=sold) should be sanitized/ignored", async () => {
      const { category } = await setupAdminAndCategory();
      await Property.create(
        buildPropertyPayload(category._id, { name: "Sold Home", status: "sold" })
      );

      // status is forced to 'available', so ?status=sold shouldn't leak sold homes:
      const statusAttempt = await apiRequest(
        baseUrl,
        "/api/v1/properties?status=sold"
      );
      assert.equal(statusAttempt.status, 200);
      assert.equal(statusAttempt.data.data.properties.length, 0);

      // Mongo operator injection in query params (?price[$ne]=1000) should be rejected (400) instead of executed
      const opAttempt = await apiRequest(
        baseUrl,
        "/api/v1/properties?price[$ne]=1000"
      );
      assert.equal(opAttempt.status, 400);
    });

    it("[BUG] Negative page query (?page=-1) causes 500 MongoDB skip error instead of 400 or clamping", async () => {
      const res = await apiRequest(baseUrl, "/api/v1/properties?page=-1");
      assert.equal(res.status, 400);
    });

    it("GET /featured returns only featured & available properties", async () => {
      const { category } = await setupAdminAndCategory();
      await Property.create([
        buildPropertyPayload(category._id, { name: "Featured Avail", isFeatured: true, status: "available" }),
        buildPropertyPayload(category._id, { name: "Featured Sold", isFeatured: true, status: "sold" }),
        buildPropertyPayload(category._id, { name: "Normal Avail", isFeatured: false, status: "available" }),
      ]);

      const res = await apiRequest(baseUrl, "/api/v1/properties/featured");

      assert.equal(res.status, 200);
      assert.equal(res.data.data.length, 1);
      assert.equal(res.data.data[0].name, "Featured Avail");
    });

    it("supports filtering by parent category including child subcategory listings", async () => {
      const parentCat = await createTestCategoryDirect({ category: "Residential" });
      const childCat = await createTestCategoryDirect({
        category: "Townhouses",
        parent: parentCat._id,
      });

      const directProp = await Property.create(
        buildPropertyPayload(parentCat._id, { name: "Direct Residential" })
      );
      const childProp = await Property.create(
        buildPropertyPayload(childCat._id, { name: "Child Townhouse" })
      );

      const res = await apiRequest(
        baseUrl,
        `/api/v1/properties?category=${parentCat._id}`
      );
      assert.equal(res.status, 200);
      const ids = res.data.data.properties.map((p) => p._id).sort();
      assert.deepEqual(
        ids,
        [directProp._id.toString(), childProp._id.toString()].sort()
      );
    });

    it("[SECURITY] Validates query limits and pagination on /featured and /admin/all", async () => {
      const { adminToken } = await setupAdminAndCategory();

      const badFeatured = await apiRequest(
        baseUrl,
        "/api/v1/properties/featured?limit=999"
      );
      assert.equal(badFeatured.status, 400);
      assert.equal(badFeatured.data.code, "VALIDATION_ERROR");

      const badAdminPage = await apiRequest(
        baseUrl,
        "/api/v1/properties/admin/all?page=-1",
        { token: adminToken }
      );
      assert.equal(badAdminPage.status, 400);
      assert.equal(badAdminPage.data.code, "VALIDATION_ERROR");

      const badAdminLimit = await apiRequest(
        baseUrl,
        "/api/v1/properties/admin/all?limit=500",
        { token: adminToken }
      );
      assert.equal(badAdminLimit.status, 400);
      assert.equal(badAdminLimit.data.code, "VALIDATION_ERROR");
    });

    it("GET /:propertyId returns available property, hides inactive with 404, and rejects bad ObjectId with 400", async () => {
      const { category } = await setupAdminAndCategory();
      const avail = await Property.create(
        buildPropertyPayload(category._id, { name: "Open Villa" })
      );
      const inactive = await Property.create(
        buildPropertyPayload(category._id, { name: "Hidden Villa", status: "inactive" })
      );

      const okRes = await apiRequest(baseUrl, `/api/v1/properties/${avail._id}`);
      assert.equal(okRes.status, 200);
      assert.equal(okRes.data.data.name, "Open Villa");

      const hiddenRes = await apiRequest(baseUrl, `/api/v1/properties/${inactive._id}`);
      assert.equal(hiddenRes.status, 404);

      const missingRes = await apiRequest(
        baseUrl,
        `/api/v1/properties/${new mongoose.Types.ObjectId().toString()}`
      );
      assert.equal(missingRes.status, 404);

      const badIdRes = await apiRequest(baseUrl, "/api/v1/properties/bad-id");
      assert.equal(badIdRes.status, 400);
      assert.equal(badIdRes.data.code, "INVALID_ID");
    });
  });

  describe("Admin Property Routes (/admin/all, /admin/statistics, PATCH, DELETE)", () => {
    it("GET /admin/all requires auth and returns properties across all statuses with optional filters", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      await Property.create([
        buildPropertyPayload(category._id, { name: "Prop 1", status: "available" }),
        buildPropertyPayload(category._id, { name: "Prop 2", status: "inactive" }),
        buildPropertyPayload(category._id, { name: "Prop 3", status: "sold" }),
      ]);

      const unauth = await apiRequest(baseUrl, "/api/v1/properties/admin/all");
      assert.equal(unauth.status, 401);

      const allRes = await apiRequest(baseUrl, "/api/v1/properties/admin/all", {
        token: adminToken,
      });
      assert.equal(allRes.status, 200);
      assert.equal(allRes.data.data.pagination.total, 3);

      const inactiveRes = await apiRequest(
        baseUrl,
        "/api/v1/properties/admin/all?status=inactive",
        { token: adminToken }
      );
      assert.equal(inactiveRes.status, 200);
      assert.equal(inactiveRes.data.data.properties.length, 1);
      assert.equal(inactiveRes.data.data.properties[0].name, "Prop 2");
    });

    it("GET /admin/statistics requires auth and returns aggregated counts", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      await Property.create([
        buildPropertyPayload(category._id, {
          status: "available",
          statistics: { views: 10, favorites: 2, inquiries: 1 },
        }),
        buildPropertyPayload(category._id, {
          status: "sold",
          statistics: { views: 25, favorites: 5, inquiries: 3 },
        }),
      ]);

      const unauth = await apiRequest(
        baseUrl,
        "/api/v1/properties/admin/statistics"
      );
      assert.equal(unauth.status, 401);

      const res = await apiRequest(
        baseUrl,
        "/api/v1/properties/admin/statistics",
        { token: adminToken }
      );
      assert.equal(res.status, 200);
      assert.equal(res.data.data.total, 2);
      assert.equal(res.data.data.available, 1);
      assert.equal(res.data.data.sold, 1);
      assert.equal(res.data.data.totalViews, 35);
      assert.equal(res.data.data.totalFavorites, 7);
      assert.equal(res.data.data.totalInquiries, 4);
    });

    it("PATCH /:propertyId updates allowed fields, strips disallowed fields, and blocks editing sold properties", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      const prop = await Property.create(
        buildPropertyPayload(category._id, { name: "Editable Apt", price: 5000 })
      );

      const updateRes = await apiRequest(
        baseUrl,
        `/api/v1/properties/${prop._id}`,
        {
          method: "PATCH",
          token: adminToken,
          body: {
            name: "Edited Apt",
            price: 6000,
            status: "sold", // disallowed in updateProperty
          },
        }
      );
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.data.data.name, "Edited Apt");
      assert.equal(updateRes.data.data.price, 6000);
      assert.equal(updateRes.data.data.status, "available");

      const noValidFields = await apiRequest(
        baseUrl,
        `/api/v1/properties/${prop._id}`,
        {
          method: "PATCH",
          token: adminToken,
          body: { status: "sold" },
        }
      );
      assert.equal(noValidFields.status, 400);

      // Mark sold and try editing
      await Property.updateOne({ _id: prop._id }, { $set: { status: "sold" } });
      const editSold = await apiRequest(
        baseUrl,
        `/api/v1/properties/${prop._id}`,
        {
          method: "PATCH",
          token: adminToken,
          body: { name: "Cannot Edit" },
        }
      );
      assert.equal(editSold.status, 400);
    });

    it("PATCH /:propertyId/status enforces valid state transitions and sets soldAt on sold", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      const prop = await Property.create(
        buildPropertyPayload(category._id, { status: "available" })
      );

      // available -> reserved
      const r1 = await apiRequest(
        baseUrl,
        `/api/v1/properties/${prop._id}/status`,
        {
          method: "PATCH",
          token: adminToken,
          body: { status: "reserved" },
        }
      );
      assert.equal(r1.status, 200);
      assert.equal(r1.data.data.status, "reserved");

      // reserved -> sold
      const r2 = await apiRequest(
        baseUrl,
        `/api/v1/properties/${prop._id}/status`,
        {
          method: "PATCH",
          token: adminToken,
          body: { status: "sold" },
        }
      );
      assert.equal(r2.status, 200);
      assert.equal(r2.data.data.status, "sold");
      assert.ok(r2.data.data.soldAt);

      // sold -> available (disallowed)
      const r3 = await apiRequest(
        baseUrl,
        `/api/v1/properties/${prop._id}/status`,
        {
          method: "PATCH",
          token: adminToken,
          body: { status: "available" },
        }
      );
      assert.equal(r3.status, 400);
    });

    it("[BUG] Missing body on PATCH /:propertyId/status should return 400 instead of 500 TypeError", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      const prop = await Property.create(
        buildPropertyPayload(category._id, { status: "available" })
      );

      const res = await apiRequest(
        baseUrl,
        `/api/v1/properties/${prop._id}/status`,
        {
          method: "PATCH",
          token: adminToken,
        }
      );
      assert.equal(res.status, 400);
    });

    it("[BUG] Partial location update in PATCH /:propertyId should preserve existing location.region", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      const prop = await Property.create(
        buildPropertyPayload(category._id, { status: "available" })
      );

      const res = await apiRequest(
        baseUrl,
        `/api/v1/properties/${prop._id}`,
        {
          method: "PATCH",
          token: adminToken,
          body: {
            location: { city: "Adama" },
          },
        }
      );
      assert.equal(res.status, 200);
      assert.equal(res.data.data.location.city, "Adama");
      assert.equal(res.data.data.location.region, "Addis Ababa");
    });

    it("DELETE /:propertyId deletes available property and blocks deleting sold property", async () => {
      const { adminToken, category } = await setupAdminAndCategory();
      const availProp = await Property.create(
        buildPropertyPayload(category._id, { status: "available" })
      );
      const soldProp = await Property.create(
        buildPropertyPayload(category._id, { status: "sold" })
      );

      const delAvail = await apiRequest(
        baseUrl,
        `/api/v1/properties/${availProp._id}`,
        {
          method: "DELETE",
          token: adminToken,
        }
      );
      assert.equal(delAvail.status, 200);
      assert.equal(await Property.findById(availProp._id), null);

      const delSold = await apiRequest(
        baseUrl,
        `/api/v1/properties/${soldProp._id}`,
        {
          method: "DELETE",
          token: adminToken,
        }
      );
      assert.equal(delSold.status, 400);
      assert.ok(await Property.findById(soldProp._id));
    });
  });
});
