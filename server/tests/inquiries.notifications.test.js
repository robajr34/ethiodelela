process.env.NODE_ENV = "test";

import { after, before, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

const [
  { default: Property },
  { default: User },
  { default: Inquiry },
  { default: Notification },
  helpers,
] = await Promise.all([
  import("../src/features/properties/property.model.js"),
  import("../src/features/users/user.model.js"),
  import("../src/features/inquiries/inquiry.model.js"),
  import("../src/features/notifications/notification.model.js"),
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

describe("Inquiries & Notifications API (/api/v1/inquiries, /api/v1/notifications)", () => {
  before(async () => {
    await connectTestDB("delala_inquiries_notifications_test");
    ({ server, baseUrl } = await startTestServer());
  });

  beforeEach(async () => {
    mock.restoreAll();
    await clearTestDB();
  });

  after(async () => {
    mock.restoreAll();
    await stopTestServer(server);
    await disconnectTestDB();
  });

  const setupPropertyAndUsers = async (propertyOverrides = {}) => {
    const [{ res: adminAuth }, category] = await Promise.all([
      signupTestUser(baseUrl),
      createTestCategoryDirect({ category: "Residential" }),
    ]);

    const property = await Property.create(
      buildPropertyPayload(category._id, propertyOverrides),
    );

    const ordinaryUserId = new mongoose.Types.ObjectId();
    await User.collection.insertOne({
      _id: ordinaryUserId,
      email: `visitor_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@example.com`,
      firstName: "Ordinary",
      lastName: "User",
      password: "hashed_password",
      role: "user",
      isActive: true,
    });

    const userToken = generateCustomAccessToken({
      sub: ordinaryUserId.toString(),
      role: "user",
    });

    return {
      adminToken: adminAuth.data.data.accessToken,
      userToken,
      category,
      property,
    };
  };

  describe("Public Inquiry Submission (POST /api/v1/inquiries)", () => {
    it("1-2, 10, 12. Visitor submits inquiry without auth, creates notification, and increments property inquiry counter", async () => {
      const { property } = await setupPropertyAndUsers();

      const res = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: property._id.toString(),
          fullName: "Dawit Mekonnen",
          phone: "+251911223344",
          email: "Dawit@Example.com",
          message: "I would like to schedule a visit this weekend.",
        },
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.fullName, "Dawit Mekonnen");
      assert.equal(res.data.data.phone, "+251911223344");
      assert.equal(res.data.data.email, "dawit@example.com");
      assert.equal(res.data.data.status, "new");
      assert.equal(res.data.data.contactedAt, null);
      assert.equal(res.data.data.closedAt, null);

      const notifications = await Notification.find({
        inquiry: res.data.data._id,
      }).lean();
      assert.equal(notifications.length, 1);
      assert.equal(notifications[0].type, "new_inquiry");
      assert.equal(notifications[0].isRead, false);
      assert.equal(notifications[0].readAt, null);
      assert.equal(notifications[0].fullName, undefined);
      assert.equal(notifications[0].phone, undefined);
      assert.equal(notifications[0].message, undefined);

      const freshProperty = await Property.findById(property._id);
      assert.equal(freshProperty.statistics.inquiries, 1);
    });

    it("3-4, 11. Rejects missing property, nonexistent property, and invalid property ID without creating notification or incrementing counter", async () => {
      const { property } = await setupPropertyAndUsers();

      const missingField = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          fullName: "Visitor One",
          phone: "0911223344",
          message: "Interested in this home.",
        },
      });
      assert.equal(missingField.status, 400);

      const badId = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: "not-a-valid-object-id",
          fullName: "Visitor One",
          phone: "0911223344",
          message: "Interested in this home.",
        },
      });
      assert.equal(badId.status, 400);
      assert.equal(badId.data.code, "VALIDATION_ERROR");

      const nonexistentId = new mongoose.Types.ObjectId().toString();
      const notFound = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: nonexistentId,
          fullName: "Visitor One",
          phone: "0911223344",
          message: "Interested in this home.",
        },
      });
      assert.equal(notFound.status, 404);
      assert.equal(notFound.data.code, "PROPERTY_NOT_FOUND");

      assert.equal(await Inquiry.countDocuments(), 0);
      assert.equal(await Notification.countDocuments(), 0);
      assert.equal((await Property.findById(property._id)).statistics.inquiries, 0);
    });

    it("5, 11-12. Rejects inactive, sold, and reserved properties without creating notification or incrementing counter", async () => {
      const { category } = await setupPropertyAndUsers();

      for (const status of ["inactive", "sold", "reserved"]) {
        const prop = await Property.create(
          buildPropertyPayload(category._id, {
            name: `Prop ${status}`,
            status,
          }),
        );

        const res = await apiRequest(baseUrl, "/api/v1/inquiries", {
          method: "POST",
          body: {
            property: prop._id.toString(),
            fullName: "Visitor Test",
            phone: "0911223344",
            message: "Can I buy this property?",
          },
        });

        assert.equal(res.status, 400);
        assert.equal(res.data.code, "PROPERTY_NOT_ELIGIBLE");
        assert.equal((await Property.findById(prop._id)).statistics.inquiries, 0);
      }

      assert.equal(await Inquiry.countDocuments(), 0);
      assert.equal(await Notification.countDocuments(), 0);
    });

    it("6-9. Rejects invalid phone, invalid email, empty message, and visitor-supplied status/protected fields", async () => {
      const { property } = await setupPropertyAndUsers();
      const baseBody = {
        property: property._id.toString(),
        fullName: "Sara Tadesse",
        phone: "0911223344",
        email: "sara@example.com",
        message: "Please share more details.",
      };

      const badPhone = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: { ...baseBody, phone: "123abc" },
      });
      assert.equal(badPhone.status, 400);
      assert.equal(badPhone.data.code, "VALIDATION_ERROR");

      const badEmail = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: { ...baseBody, email: "invalid-email" },
      });
      assert.equal(badEmail.status, 400);
      assert.equal(badEmail.data.code, "VALIDATION_ERROR");

      const emptyMsg = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: { ...baseBody, message: "   " },
      });
      assert.equal(emptyMsg.status, 400);
      assert.equal(emptyMsg.data.code, "VALIDATION_ERROR");

      const assignStatus = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: { ...baseBody, status: "closed" },
      });
      assert.equal(assignStatus.status, 400);
      assert.equal(assignStatus.data.code, "VALIDATION_ERROR");

      assert.equal(await Inquiry.countDocuments(), 0);
      assert.equal(await Notification.countDocuments(), 0);
      assert.equal((await Property.findById(property._id)).statistics.inquiries, 0);
    });

    it("11 (Compensation). Rolls back inquiry if notification creation fails, and rolls back both if counter update fails", async () => {
      const { property } = await setupPropertyAndUsers();

      // Case A: Notification.create fails -> inquiry is rolled back, counter remains 0
      mock.method(Notification, "create", () => {
        throw new Error("Simulated notification failure");
      });

      const resA = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: property._id.toString(),
          fullName: "Rollback Case A",
          phone: "0911223344",
          message: "Testing rollback on notification failure.",
        },
      });
      assert.equal(resA.status, 500);
      assert.equal(await Inquiry.countDocuments(), 0);
      assert.equal(await Notification.countDocuments(), 0);
      assert.equal((await Property.findById(property._id)).statistics.inquiries, 0);

      mock.restoreAll();

      // Case B: Property counter increment fails -> both inquiry and notification are rolled back
      mock.method(Property, "findByIdAndUpdate", () => {
        throw new Error("Simulated counter increment failure");
      });

      const resB = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: property._id.toString(),
          fullName: "Rollback Case B",
          phone: "0911223344",
          message: "Testing rollback on counter failure.",
        },
      });
      assert.equal(resB.status, 500);
      assert.equal(await Inquiry.countDocuments(), 0);
      assert.equal(await Notification.countDocuments(), 0);
      assert.equal((await Property.findById(property._id)).statistics.inquiries, 0);
    });
  });

  describe("Admin Inquiry Operations (/api/v1/inquiries)", () => {
    it("13-15, 24. Admin lists (with filtering & pagination) and retrieves single inquiry; unauthenticated & ordinary user rejected", async () => {
      const { adminToken, userToken, category, property } =
        await setupPropertyAndUsers();
      const prop2 = await Property.create(
        buildPropertyPayload(category._id, { name: "Second Villa" }),
      );

      const inq1 = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: property._id.toString(),
          fullName: "First Visitor",
          phone: "0911000001",
          message: "First inquiry message.",
        },
      });
      await new Promise((r) => setTimeout(r, 15));
      const inq2 = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: prop2._id.toString(),
          fullName: "Second Visitor",
          phone: "0911000002",
          message: "Second inquiry message.",
        },
      });
      await new Promise((r) => setTimeout(r, 15));
      const inq3 = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: property._id.toString(),
          fullName: "Third Visitor",
          phone: "0911000003",
          message: "Third inquiry message.",
        },
      });

      assert.equal(inq1.status, 201);
      assert.equal(inq2.status, 201);
      assert.equal(inq3.status, 201);

      // Unauthenticated and ordinary user rejected
      assert.equal((await apiRequest(baseUrl, "/api/v1/inquiries")).status, 401);
      const userList = await apiRequest(baseUrl, "/api/v1/inquiries", {
        token: userToken,
      });
      assert.equal(userList.status, 403);
      assert.equal(userList.data.code, "FORBIDDEN");

      // Pagination & newest-first order
      const page1 = await apiRequest(
        baseUrl,
        "/api/v1/inquiries?page=1&limit=2",
        { token: adminToken },
      );
      assert.equal(page1.status, 200);
      assert.equal(page1.data.data.inquiries.length, 2);
      assert.equal(page1.data.data.pagination.total, 3);
      assert.equal(page1.data.data.pagination.totalPages, 2);
      assert.equal(page1.data.data.pagination.hasNextPage, true);
      assert.equal(page1.data.data.inquiries[0]._id, inq3.data.data._id);

      // Filter by property
      const byProp = await apiRequest(
        baseUrl,
        `/api/v1/inquiries?property=${prop2._id}`,
        { token: adminToken },
      );
      assert.equal(byProp.status, 200);
      assert.equal(byProp.data.data.inquiries.length, 1);
      assert.equal(byProp.data.data.inquiries[0]._id, inq2.data.data._id);

      // Query operator injection rejected
      const injected = await apiRequest(
        baseUrl,
        "/api/v1/inquiries?status[$ne]=spam",
        { token: adminToken },
      );
      assert.equal(injected.status, 400);

      // Single inquiry retrieval
      const single = await apiRequest(
        baseUrl,
        `/api/v1/inquiries/${inq1.data.data._id}`,
        { token: adminToken },
      );
      assert.equal(single.status, 200);
      assert.equal(single.data.data._id, inq1.data.data._id);
      assert.equal(single.data.data.property._id, property._id.toString());

      // Ordinary user cannot retrieve single inquiry
      const userSingle = await apiRequest(
        baseUrl,
        `/api/v1/inquiries/${inq1.data.data._id}`,
        { token: userToken },
      );
      assert.equal(userSingle.status, 403);
    });

    it("16-17. Admin updates inquiry status with valid transitions and rejects invalid statuses/transitions", async () => {
      const { adminToken, userToken, property } = await setupPropertyAndUsers();

      const created = await apiRequest(baseUrl, "/api/v1/inquiries", {
        method: "POST",
        body: {
          property: property._id.toString(),
          fullName: "Hana Girma",
          phone: "0922334455",
          message: "Looking for financing options.",
        },
      });
      const inquiryId = created.data.data._id;

      // Ordinary user rejected
      const userUpdate = await apiRequest(
        baseUrl,
        `/api/v1/inquiries/${inquiryId}/status`,
        { method: "PATCH", token: userToken, body: { status: "contacted" } },
      );
      assert.equal(userUpdate.status, 403);

      // Invalid status value rejected
      const invalidStatus = await apiRequest(
        baseUrl,
        `/api/v1/inquiries/${inquiryId}/status`,
        { method: "PATCH", token: adminToken, body: { status: "archived" } },
      );
      assert.equal(invalidStatus.status, 400);

      // new -> contacted sets contactedAt
      const contacted = await apiRequest(
        baseUrl,
        `/api/v1/inquiries/${inquiryId}/status`,
        { method: "PATCH", token: adminToken, body: { status: "contacted" } },
      );
      assert.equal(contacted.status, 200);
      assert.equal(contacted.data.data.status, "contacted");
      assert.ok(contacted.data.data.contactedAt);

      // contacted -> closed sets closedAt
      const closed = await apiRequest(
        baseUrl,
        `/api/v1/inquiries/${inquiryId}/status`,
        { method: "PATCH", token: adminToken, body: { status: "closed" } },
      );
      assert.equal(closed.status, 200);
      assert.equal(closed.data.data.status, "closed");
      assert.ok(closed.data.data.closedAt);

      // closed -> new invalid transition rejected
      const invalidTransition = await apiRequest(
        baseUrl,
        `/api/v1/inquiries/${inquiryId}/status`,
        { method: "PATCH", token: adminToken, body: { status: "new" } },
      );
      assert.equal(invalidTransition.status, 400);
      assert.equal(invalidTransition.data.code, "INVALID_STATUS_TRANSITION");

      // Filter by status=closed returns this inquiry
      const closedList = await apiRequest(
        baseUrl,
        "/api/v1/inquiries?status=closed",
        { token: adminToken },
      );
      assert.equal(closedList.status, 200);
      assert.equal(closedList.data.data.inquiries.length, 1);

      // Delete inquiry also cleans up its notification
      const delRes = await apiRequest(
        baseUrl,
        `/api/v1/inquiries/${inquiryId}`,
        { method: "DELETE", token: adminToken },
      );
      assert.equal(delRes.status, 200);
      assert.equal(await Inquiry.findById(inquiryId), null);
      assert.equal(await Notification.countDocuments({ inquiry: inquiryId }), 0);
    });
  });

  describe("Admin Notification Operations (/api/v1/notifications)", () => {
    it("18-24. Admin lists notifications with populated inquiry & property, checks unread count, marks one and all as read without altering inquiry status", async () => {
      const { adminToken, userToken, property } = await setupPropertyAndUsers();

      // Create 3 inquiries (producing 3 unread notifications)
      const inquiryIds = [];
      for (let i = 1; i <= 3; i += 1) {
        const res = await apiRequest(baseUrl, "/api/v1/inquiries", {
          method: "POST",
          body: {
            property: property._id.toString(),
            fullName: `Visitor ${i}`,
            phone: `091100001${i}`,
            message: `Inquiry number ${i} details.`,
          },
        });
        assert.equal(res.status, 201);
        inquiryIds.push(res.data.data._id);
        await new Promise((r) => setTimeout(r, 15));
      }

      // 23. Unauthorized access rejected (401 unauthenticated, 403 ordinary user)
      assert.equal((await apiRequest(baseUrl, "/api/v1/notifications")).status, 401);
      assert.equal(
        (await apiRequest(baseUrl, "/api/v1/notifications/unread-count")).status,
        401,
      );
      assert.equal(
        (
          await apiRequest(baseUrl, "/api/v1/notifications", {
            token: userToken,
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await apiRequest(baseUrl, "/api/v1/notifications/read-all", {
            method: "PATCH",
            token: userToken,
          })
        ).status,
        403,
      );

      // 19. Unread count = 3
      const unread1 = await apiRequest(
        baseUrl,
        "/api/v1/notifications/unread-count",
        { token: adminToken },
      );
      assert.equal(unread1.status, 200);
      assert.equal(unread1.data.data.unreadCount, 3);

      // 18, 24. Paginated listing populated with inquiry and property
      const listRes = await apiRequest(
        baseUrl,
        "/api/v1/notifications?page=1&limit=2",
        { token: adminToken },
      );
      assert.equal(listRes.status, 200);
      assert.equal(listRes.data.data.notifications.length, 2);
      assert.equal(listRes.data.data.pagination.total, 3);
      assert.equal(listRes.data.data.pagination.totalPages, 2);
      assert.equal(listRes.data.data.pagination.hasNextPage, true);
      const newestNotif = listRes.data.data.notifications[0];
      assert.equal(newestNotif.type, "new_inquiry");
      assert.equal(newestNotif.inquiry._id, inquiryIds[2]);
      assert.equal(newestNotif.inquiry.fullName, "Visitor 3");
      assert.equal(newestNotif.inquiry.property._id, property._id.toString());
      assert.equal(newestNotif.inquiry.property.name, property.name);

      // 20, 22. Mark one notification as read; underlying inquiry status remains "new"
      const markOne = await apiRequest(
        baseUrl,
        `/api/v1/notifications/${newestNotif._id}/read`,
        { method: "PATCH", token: adminToken },
      );
      assert.equal(markOne.status, 200);
      assert.equal(markOne.data.data.isRead, true);
      assert.ok(markOne.data.data.readAt);
      assert.equal(markOne.data.data.inquiry.status, "new");

      const unread2 = await apiRequest(
        baseUrl,
        "/api/v1/notifications/unread-count",
        { token: adminToken },
      );
      assert.equal(unread2.data.data.unreadCount, 2);

      // 21, 22. Mark all notifications as read; inquiry statuses remain "new"
      const markAll = await apiRequest(
        baseUrl,
        "/api/v1/notifications/read-all",
        { method: "PATCH", token: adminToken },
      );
      assert.equal(markAll.status, 200);
      assert.equal(markAll.data.data.modifiedCount, 2);

      const unread3 = await apiRequest(
        baseUrl,
        "/api/v1/notifications/unread-count",
        { token: adminToken },
      );
      assert.equal(unread3.data.data.unreadCount, 0);

      const inquiriesInDb = await Inquiry.find({ _id: { $in: inquiryIds } }).lean();
      for (const inq of inquiriesInDb) {
        assert.equal(inq.status, "new");
      }
    });
  });
});
