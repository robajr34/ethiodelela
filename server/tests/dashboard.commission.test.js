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
  createAndLoginAdmin,
  createTestCategoryDirect,
  disconnectTestDB,
  generateCustomAccessToken,
  startTestServer,
  stopTestServer,
} = helpers;

let server;
let baseUrl;

describe("Dashboard Analytics & Private Commission Tracking", () => {
  before(async () => {
    await connectTestDB("delala_dashboard_commission_test");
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
      createAndLoginAdmin(baseUrl),
      createTestCategoryDirect({ category: "Residential" }),
    ]);

    return {
      adminToken: authRes.data.data.accessToken,
      category,
    };
  };

  describe("Authorization & Security", () => {
    it("requires authentication (401) and admin role (403) on all dashboard endpoints", async () => {
      const nonAdminId = new mongoose.Types.ObjectId();
      await User.collection.insertOne({
        _id: nonAdminId,
        email: `visitor_${Date.now()}@example.com`,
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

      const endpoints = [
        "/api/v1/dashboard",
        "/api/v1/dashboard/overview",
        "/api/v1/dashboard/sales-overview",
        "/api/v1/dashboard/monthly-revenue",
        "/api/v1/dashboard/yearly-revenue",
      ];

      for (const endpoint of endpoints) {
        const unauthRes = await apiRequest(baseUrl, endpoint);
        assert.equal(unauthRes.status, 401, `Expected 401 for ${endpoint}`);

        const forbiddenRes = await apiRequest(baseUrl, endpoint, {
          token: nonAdminToken,
        });
        assert.equal(forbiddenRes.status, 403, `Expected 403 for ${endpoint}`);
        assert.equal(forbiddenRes.data.code, "FORBIDDEN");
      }
    });

    it("never exposes commissionAmount in public property endpoints or search filters", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const createRes = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          name: "Commission Secret Villa",
          price: 9000000,
          commissionAmount: 225000,
          isFeatured: true,
        }),
      });
      assert.equal(createRes.status, 201);
      assert.equal(createRes.data.data.commissionAmount, 225000);
      const propertyId = createRes.data.data._id;

      // Public list
      const publicList = await apiRequest(baseUrl, "/api/v1/properties");
      assert.equal(publicList.status, 200);
      assert.equal(publicList.data.data.properties.length, 1);
      assert.equal(
        Object.hasOwn(publicList.data.data.properties[0], "commissionAmount"),
        false,
      );

      // Public featured
      const featuredList = await apiRequest(
        baseUrl,
        "/api/v1/properties/featured",
      );
      assert.equal(featuredList.status, 200);
      assert.equal(featuredList.data.data.length, 1);
      assert.equal(
        Object.hasOwn(featuredList.data.data[0], "commissionAmount"),
        false,
      );

      // Public detail
      const publicDetail = await apiRequest(
        baseUrl,
        `/api/v1/properties/${propertyId}`,
      );
      assert.equal(publicDetail.status, 200);
      assert.equal(
        Object.hasOwn(publicDetail.data.data, "commissionAmount"),
        false,
      );

      // Public search with commissionAmount param rejected by strict query validator
      const filterAttempt = await apiRequest(
        baseUrl,
        "/api/v1/properties?commissionAmount=225000",
      );
      assert.equal(filterAttempt.status, 400);

      // Admin endpoints DO include commissionAmount
      const adminList = await apiRequest(
        baseUrl,
        "/api/v1/properties/admin/all",
        { token: adminToken },
      );
      assert.equal(adminList.status, 200);
      assert.equal(adminList.data.data.properties[0].commissionAmount, 225000);

      const adminDetail = await apiRequest(
        baseUrl,
        `/api/v1/properties/admin/${propertyId}`,
        { token: adminToken },
      );
      assert.equal(adminDetail.status, 200);
      assert.equal(adminDetail.data.data.commissionAmount, 225000);
    });
  });

  describe("Commission Validation & Sale State Integrity", () => {
    it("rejects negative or non-numeric commissionAmount on create and update", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      for (const badCommission of [-1, -5000, "10000", null]) {
        const res = await apiRequest(baseUrl, "/api/v1/properties", {
          method: "POST",
          token: adminToken,
          body: buildPropertyPayload(category._id, {
            commissionAmount: badCommission,
          }),
        });
        assert.equal(res.status, 400);
      }

      const validCreate = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          commissionAmount: 150000,
        }),
      });
      assert.equal(validCreate.status, 201);
      const propId = validCreate.data.data._id;

      const badPatch = await apiRequest(
        baseUrl,
        `/api/v1/properties/${propId}`,
        {
          method: "PATCH",
          token: adminToken,
          body: { commissionAmount: -100 },
        },
      );
      assert.equal(badPatch.status, 400);

      const goodPatch = await apiRequest(
        baseUrl,
        `/api/v1/properties/${propId}`,
        {
          method: "PATCH",
          token: adminToken,
          body: { commissionAmount: 180000 },
        },
      );
      assert.equal(goodPatch.status, 200);
      assert.equal(goodPatch.data.data.commissionAmount, 180000);
    });

    it("prevents duplicate sale counting and blocks editing sold properties", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const created = await apiRequest(baseUrl, "/api/v1/properties", {
        method: "POST",
        token: adminToken,
        body: buildPropertyPayload(category._id, {
          price: 6000000,
          commissionAmount: 120000,
        }),
      });
      const propId = created.data.data._id;

      // Concurrent attempts to mark sold: only one succeeds
      const [s1, s2] = await Promise.all([
        apiRequest(baseUrl, `/api/v1/properties/${propId}/status`, {
          method: "PATCH",
          token: adminToken,
          body: { status: "sold" },
        }),
        apiRequest(baseUrl, `/api/v1/properties/${propId}/status`, {
          method: "PATCH",
          token: adminToken,
          body: { status: "sold" },
        }),
      ]);

      const statuses = [s1.status, s2.status].sort((a, b) => a - b);
      assert.deepEqual(statuses, [200, 400]);

      // Subsequent ordinary property update (e.g. changing commissionAmount or price) is rejected
      const editSold = await apiRequest(
        baseUrl,
        `/api/v1/properties/${propId}`,
        {
          method: "PATCH",
          token: adminToken,
          body: { commissionAmount: 999999, price: 1 },
        },
      );
      assert.equal(editSold.status, 400);

      const dashRes = await apiRequest(baseUrl, "/api/v1/dashboard", {
        token: adminToken,
      });
      assert.equal(dashRes.status, 200);
      assert.equal(dashRes.data.data.overview.totalPropertiesSold, 1);
      assert.equal(dashRes.data.data.overview.totalSalesRevenue, 6000000);
      assert.equal(dashRes.data.data.overview.totalCommissionRevenue, 120000);
    });
  });

  describe("Financial Aggregations & Filtering", () => {
    it("excludes unsold properties, aggregates by soldAt (not createdAt), and handles missing commission safely", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      // Sold Property A: created in 2024, sold in Jan 2025
      await Property.create(
        buildPropertyPayload(category._id, {
          name: "Property A",
          price: 5000000,
          commissionAmount: 100000,
          status: "sold",
          createdAt: new Date("2024-01-10T10:00:00.000Z"),
          soldAt: new Date("2025-01-15T12:00:00.000Z"),
        }),
      );

      // Sold Property B: sold in Mar 2026
      await Property.create(
        buildPropertyPayload(category._id, {
          name: "Property B",
          price: 3000000,
          commissionAmount: 75000,
          status: "sold",
          createdAt: new Date("2025-05-01T10:00:00.000Z"),
          soldAt: new Date("2026-03-20T12:00:00.000Z"),
        }),
      );

      // Sold Property Legacy (missing commissionAmount, sold in Mar 2026)
      await Property.collection.insertOne({
        name: "Legacy Sold Property",
        category: category._id,
        price: 1000000,
        status: "sold",
        location: { region: "Addis Ababa", city: "Addis Ababa" },
        soldAt: new Date("2026-03-25T12:00:00.000Z"),
        createdAt: new Date("2026-01-01T10:00:00.000Z"),
        updatedAt: new Date("2026-03-25T12:00:00.000Z"),
      });

      // Unsold Property C (available) - must NOT contribute to sales or commission revenue
      await Property.create(
        buildPropertyPayload(category._id, {
          name: "Property C Available",
          price: 4000000,
          commissionAmount: 50000,
          status: "available",
        }),
      );

      // Unsold Property D (reserved) - must NOT contribute
      await Property.create(
        buildPropertyPayload(category._id, {
          name: "Property D Reserved",
          price: 2500000,
          commissionAmount: 40000,
          status: "reserved",
        }),
      );

      // Unpublished Property E (inactive) - must NOT contribute
      await Property.create(
        buildPropertyPayload(category._id, {
          name: "Property E Inactive",
          price: 7000000,
          commissionAmount: 140000,
          status: "inactive",
        }),
      );

      const allTimeRes = await apiRequest(
        baseUrl,
        "/api/v1/dashboard?period=all_time",
        { token: adminToken },
      );
      assert.equal(allTimeRes.status, 200);
      const { overview, monthlySales, yearlySales } = allTimeRes.data.data;

      assert.equal(overview.totalProperties, 6);
      assert.equal(overview.availableProperties, 1);
      assert.equal(overview.reservedProperties, 1);
      assert.equal(overview.inactiveProperties, 1);
      assert.equal(overview.publishedProperties, 5); // all except inactive
      assert.equal(overview.soldProperties, 3);
      assert.equal(overview.totalPropertiesSold, 3);
      assert.equal(overview.totalSalesRevenue, 9000000);
      assert.equal(overview.totalCommissionRevenue, 175000);

      // Monthly aggregations grouped by soldAt
      assert.equal(monthlySales.length, 2);
      assert.deepEqual(
        {
          monthKey: monthlySales[0].monthKey,
          propertiesSold: monthlySales[0].propertiesSold,
          totalSalesRevenue: monthlySales[0].totalSalesRevenue,
          totalCommissionRevenue: monthlySales[0].totalCommissionRevenue,
        },
        {
          monthKey: "2025-01",
          propertiesSold: 1,
          totalSalesRevenue: 5000000,
          totalCommissionRevenue: 100000,
        },
      );
      assert.deepEqual(
        {
          monthKey: monthlySales[1].monthKey,
          propertiesSold: monthlySales[1].propertiesSold,
          totalSalesRevenue: monthlySales[1].totalSalesRevenue,
          totalCommissionRevenue: monthlySales[1].totalCommissionRevenue,
        },
        {
          monthKey: "2026-03",
          propertiesSold: 2,
          totalSalesRevenue: 4000000,
          totalCommissionRevenue: 75000,
        },
      );

      // Yearly aggregations
      assert.equal(yearlySales.length, 2);
      assert.equal(yearlySales[0].year, 2025);
      assert.equal(yearlySales[0].totalSalesRevenue, 5000000);
      assert.equal(yearlySales[0].totalCommissionRevenue, 100000);
      assert.equal(yearlySales[1].year, 2026);
      assert.equal(yearlySales[1].propertiesSold, 2);
      assert.equal(yearlySales[1].totalSalesRevenue, 4000000);
      assert.equal(yearlySales[1].totalCommissionRevenue, 75000);

      // Custom date range filter (only March 2026)
      const customRes = await apiRequest(
        baseUrl,
        "/api/v1/dashboard?period=custom&startDate=2026-03-01&endDate=2026-03-31",
        { token: adminToken },
      );
      assert.equal(customRes.status, 200);
      assert.equal(customRes.data.data.overview.totalPropertiesSold, 2);
      assert.equal(customRes.data.data.overview.totalSalesRevenue, 4000000);
      assert.equal(customRes.data.data.overview.totalCommissionRevenue, 75000);
      assert.equal(customRes.data.data.monthlySales.length, 1);
      assert.equal(customRes.data.data.yearlySales.length, 1);
    });

    it("supports this_month, last_month, this_year, and last_year presets accurately", async () => {
      const { adminToken, category } = await setupAdminAndCategory();

      const now = new Date();
      const thisYear = now.getUTCFullYear();
      const thisMonth = now.getUTCMonth();

      const thisMonthSaleDate = new Date(
        Date.UTC(thisYear, thisMonth, 10, 12, 0, 0),
      );
      const lastMonthYear = thisMonth === 0 ? thisYear - 1 : thisYear;
      const lastMonthIdx = thisMonth === 0 ? 11 : thisMonth - 1;
      const lastMonthSaleDate = new Date(
        Date.UTC(lastMonthYear, lastMonthIdx, 10, 12, 0, 0),
      );
      const lastYearSaleDate = new Date(Date.UTC(thisYear - 1, 5, 15, 12, 0, 0));

      await Property.create([
        buildPropertyPayload(category._id, {
          name: "This Month Sale",
          price: 2000000,
          commissionAmount: 50000,
          status: "sold",
          soldAt: thisMonthSaleDate,
        }),
        buildPropertyPayload(category._id, {
          name: "Last Month Sale",
          price: 3000000,
          commissionAmount: 60000,
          status: "sold",
          soldAt: lastMonthSaleDate,
        }),
        buildPropertyPayload(category._id, {
          name: "Last Year Mid-Year Sale",
          price: 4000000,
          commissionAmount: 80000,
          status: "sold",
          soldAt: lastYearSaleDate,
        }),
      ]);

      const thisMonthRes = await apiRequest(
        baseUrl,
        "/api/v1/dashboard?period=this_month",
        { token: adminToken },
      );
      assert.equal(thisMonthRes.status, 200);
      assert.equal(thisMonthRes.data.data.overview.totalPropertiesSold, 1);
      assert.equal(thisMonthRes.data.data.overview.totalSalesRevenue, 2000000);
      assert.equal(
        thisMonthRes.data.data.overview.totalCommissionRevenue,
        50000,
      );

      const lastMonthRes = await apiRequest(
        baseUrl,
        "/api/v1/dashboard?period=last_month",
        { token: adminToken },
      );
      assert.equal(lastMonthRes.status, 200);
      assert.equal(lastMonthRes.data.data.overview.totalPropertiesSold, 1);
      assert.equal(lastMonthRes.data.data.overview.totalSalesRevenue, 3000000);
      assert.equal(
        lastMonthRes.data.data.overview.totalCommissionRevenue,
        60000,
      );

      const lastYearRes = await apiRequest(
        baseUrl,
        "/api/v1/dashboard?period=last_year",
        { token: adminToken },
      );
      assert.equal(lastYearRes.status, 200);
      const expectedLastYearCount = lastMonthYear === thisYear - 1 ? 2 : 1;
      assert.equal(
        lastYearRes.data.data.overview.totalPropertiesSold,
        expectedLastYearCount,
      );

      const thisYearRes = await apiRequest(
        baseUrl,
        "/api/v1/dashboard?period=this_year",
        { token: adminToken },
      );
      assert.equal(thisYearRes.status, 200);
      const expectedThisYearCount = lastMonthYear === thisYear ? 2 : 1;
      assert.equal(
        thisYearRes.data.data.overview.totalPropertiesSold,
        expectedThisYearCount,
      );
    });

    it("rejects invalid periods and invalid custom date ranges with 400", async () => {
      const { adminToken } = await setupAdminAndCategory();

      const badQueries = [
        "/api/v1/dashboard?period=invalid_period",
        "/api/v1/dashboard?period=custom",
        "/api/v1/dashboard?period=custom&startDate=2026-01-01",
        "/api/v1/dashboard?period=custom&startDate=not-a-date&endDate=2026-01-31",
        "/api/v1/dashboard?period=custom&startDate=2026-02-30&endDate=2026-03-01",
        "/api/v1/dashboard?period=custom&startDate=2026-05-10&endDate=2026-05-01",
      ];

      for (const query of badQueries) {
        const res = await apiRequest(baseUrl, query, { token: adminToken });
        assert.equal(res.status, 400, `Expected 400 for ${query}`);
        assert.equal(res.data.code, "VALIDATION_ERROR");
      }
    });
  });
});
