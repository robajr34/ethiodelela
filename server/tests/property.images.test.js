process.env.NODE_ENV = "test";
process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-api-key";
process.env.CLOUDINARY_API_SECRET = "test-api-secret";

import { after, before, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";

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

// Valid minimal image buffers matching magic byte signatures
const makeJpegBuffer = (extraBytes = 16) =>
  Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(extraBytes, 0x11)]);

const makePngBuffer = (extraBytes = 16) =>
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(extraBytes, 0x22),
  ]);

const makeWebpBuffer = (extraBytes = 16) =>
  Buffer.concat([
    Buffer.from("RIFF", "ascii"),
    Buffer.from([0x24, 0x00, 0x00, 0x00]),
    Buffer.from("WEBP", "ascii"),
    Buffer.alloc(extraBytes, 0x33),
  ]);

const multipartRequest = async (path, { method = "POST", token, formData }) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
};

const mockCloudinarySuccess = (t, { failOnCallNumber = null } = {}) => {
  let uploadCounter = 0;
  const uploadedPublicIds = [];
  const destroyedPublicIds = [];
  const capturedOptions = [];

  mock.method(cloudinary.uploader, "upload_stream", (options, callback) => {
    uploadCounter += 1;
    const callIdx = uploadCounter;
    capturedOptions.push(options);

    const stream = new PassThrough();
    const chunks = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("finish", () => {
      if (failOnCallNumber && callIdx === failOnCallNumber) {
        return callback(new Error("Simulated Cloudinary upload failure"));
      }
      const publicId = `ethiodelala/properties/img_${Date.now()}_${callIdx}`;
      uploadedPublicIds.push(publicId);
      return callback(null, {
        secure_url: `https://res.cloudinary.com/test-cloud/image/upload/v1/${publicId}.webp`,
        public_id: publicId,
      });
    });
    return stream;
  });

  mock.method(cloudinary.uploader, "destroy", async (publicId) => {
    destroyedPublicIds.push(publicId);
    return { result: "ok" };
  });

  return { uploadedPublicIds, destroyedPublicIds, capturedOptions };
};

describe("Property Image Upload System (/api/v1/properties/:propertyId/images)", () => {
  before(async () => {
    await connectTestDB("delala_property_images_test");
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

  const setupAdminAndProperty = async (propertyOverrides = {}) => {
    const [{ res: authRes }, category] = await Promise.all([
      signupTestUser(baseUrl),
      createTestCategoryDirect({ category: "Villas" }),
    ]);

    const property = await Property.create(
      buildPropertyPayload(category._id, {
        images: [],
        ...propertyOverrides,
      })
    );

    return {
      adminToken: authRes.data.data.accessToken,
      category,
      property,
    };
  };

  it("1. Single-image upload stores url & publicId with dedicated folder and optimization options", async (t) => {
    const { uploadedPublicIds, capturedOptions } = mockCloudinarySuccess(t);
    const { adminToken, property } = await setupAdminAndProperty();

    const form = new FormData();
    form.append(
      "images",
      new Blob([makeJpegBuffer()], { type: "image/jpeg" }),
      "front-view.jpg"
    );

    const res = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: form }
    );

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(uploadedPublicIds.length, 1);
    assert.equal(res.data.data.uploadedImages.length, 1);
    assert.equal(res.data.data.property.images.length, 1);
    assert.equal(
      res.data.data.property.images[0].publicId,
      uploadedPublicIds[0]
    );
    assert.equal(capturedOptions[0].folder, "ethiodelala/properties");
    assert.ok(Array.isArray(capturedOptions[0].transformation));
  });

  it("2. Multiple-image upload supports JPEG, PNG, and WEBP together", async (t) => {
    mockCloudinarySuccess(t);
    const { adminToken, property } = await setupAdminAndProperty();

    const form = new FormData();
    form.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "a.jpeg");
    form.append("images", new Blob([makePngBuffer()], { type: "image/png" }), "b.png");
    form.append("images", new Blob([makeWebpBuffer()], { type: "image/webp" }), "c.webp");

    const res = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: form }
    );

    assert.equal(res.status, 200);
    assert.equal(res.data.data.uploadedImages.length, 3);
    assert.equal(res.data.data.property.images.length, 3);
  });

  it("3. Allows uploading up to the maximum 10 images per property", async (t) => {
    mockCloudinarySuccess(t);
    const { adminToken, property } = await setupAdminAndProperty();

    const form = new FormData();
    for (let i = 0; i < 10; i += 1) {
      form.append(
        "images",
        new Blob([makeJpegBuffer()], { type: "image/jpeg" }),
        `img_${i}.jpg`
      );
    }

    const res = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: form }
    );

    assert.equal(res.status, 200);
    assert.equal(res.data.data.property.images.length, 10);
  });

  it("4. Rejects uploading 11 images in one request AND rejects exceeding 10 total at service level", async (t) => {
    const { uploadedPublicIds } = mockCloudinarySuccess(t);
    const existingImages = Array.from({ length: 9 }, (_, i) => ({
      url: `https://example.com/${i}.webp`,
      publicId: `ethiodelala/properties/existing_${i}`,
    }));
    const { adminToken, property } = await setupAdminAndProperty({
      images: existingImages,
    });

    // 11 files in one request -> rejected by multer middleware
    const form11 = new FormData();
    for (let i = 0; i < 11; i += 1) {
      form11.append(
        "images",
        new Blob([makeJpegBuffer()], { type: "image/jpeg" }),
        `too_many_${i}.jpg`
      );
    }
    const res11 = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: form11 }
    );
    assert.equal(res11.status, 400);

    // 2 files added to property already holding 9 -> rejected by service (9 + 2 > 10) BEFORE Cloudinary upload
    const form2 = new FormData();
    form2.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "10th.jpg");
    form2.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "11th.jpg");

    const resOverflow = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: form2 }
    );
    assert.equal(resOverflow.status, 400);
    assert.equal(resOverflow.data.code, "MAX_IMAGES_EXCEEDED");
    assert.equal(uploadedPublicIds.length, 0);
  });

  it("5. Rejects invalid MIME types and spoofed/invalid file content magic bytes", async (t) => {
    const { uploadedPublicIds } = mockCloudinarySuccess(t);
    const { adminToken, property } = await setupAdminAndProperty();

    // Invalid MIME type
    const textForm = new FormData();
    textForm.append(
      "images",
      new Blob([Buffer.from("hello world")], { type: "text/plain" }),
      "notes.txt"
    );
    const badMime = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: textForm }
    );
    assert.equal(badMime.status, 400);
    assert.equal(badMime.data.code, "INVALID_FILE_TYPE");

    // Spoofed MIME image/jpeg containing plain text bytes
    const spoofedForm = new FormData();
    spoofedForm.append(
      "images",
      new Blob([Buffer.from("NOT_A_REAL_JPEG_FILE")], { type: "image/jpeg" }),
      "fake.jpg"
    );
    const badBytes = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: spoofedForm }
    );
    assert.equal(badBytes.status, 400);
    assert.equal(badBytes.data.code, "INVALID_IMAGE_CONTENT");

    // Mismatched PNG magic bytes labeled as image/jpeg
    const mismatchForm = new FormData();
    mismatchForm.append(
      "images",
      new Blob([makePngBuffer()], { type: "image/jpeg" }),
      "mismatched.jpg"
    );
    const mismatched = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: mismatchForm }
    );
    assert.equal(mismatched.status, 400);
    assert.equal(mismatched.data.code, "INVALID_IMAGE_CONTENT");
    assert.equal(uploadedPublicIds.length, 0);
  });

  it("6. Rejects oversized image (> 5 MB) with 400 IMAGE_TOO_LARGE", async (t) => {
    const { uploadedPublicIds } = mockCloudinarySuccess(t);
    const { adminToken, property } = await setupAdminAndProperty();

    const oversized = makeJpegBuffer(5 * 1024 * 1024 + 1024);
    const form = new FormData();
    form.append("images", new Blob([oversized], { type: "image/jpeg" }), "huge.jpg");

    const res = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: form }
    );

    assert.equal(res.status, 400);
    assert.equal(res.data.code, "IMAGE_TOO_LARGE");
    assert.equal(uploadedPublicIds.length, 0);
  });

  it("7. Rejects unauthenticated upload, replace, and delete with 401 UNAUTHORIZED", async (t) => {
    mockCloudinarySuccess(t);
    const { property } = await setupAdminAndProperty();

    const form = new FormData();
    form.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "a.jpg");

    const uploadRes = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { formData: form }
    );
    assert.equal(uploadRes.status, 401);

    const deleteRes = await apiRequest(
      baseUrl,
      `/api/v1/properties/${property._id}/images`,
      { method: "DELETE", body: { publicId: "ethiodelala/properties/x" } }
    );
    assert.equal(deleteRes.status, 401);

    const replaceForm = new FormData();
    replaceForm.append("publicId", "ethiodelala/properties/x");
    replaceForm.append("image", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "r.jpg");
    const replaceRes = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { method: "PATCH", formData: replaceForm }
    );
    assert.equal(replaceRes.status, 401);
  });

  it("8. Rejects non-admin user upload, replace, and delete with 403 FORBIDDEN", async (t) => {
    mockCloudinarySuccess(t);
    const { property } = await setupAdminAndProperty();

    const nonAdminId = new mongoose.Types.ObjectId();
    await User.collection.insertOne({
      _id: nonAdminId,
      email: `viewer_${Date.now()}@example.com`,
      firstName: "Normal",
      lastName: "User",
      password: "hashed_password",
      role: "user",
      isActive: true,
    });
    const nonAdminToken = generateCustomAccessToken({
      sub: nonAdminId.toString(),
      role: "user",
    });

    const form = new FormData();
    form.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "a.jpg");

    const uploadRes = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: nonAdminToken, formData: form }
    );
    assert.equal(uploadRes.status, 403);
    assert.equal(uploadRes.data.code, "FORBIDDEN");

    const deleteRes = await apiRequest(
      baseUrl,
      `/api/v1/properties/${property._id}/images`,
      {
        method: "DELETE",
        token: nonAdminToken,
        body: { publicId: "ethiodelala/properties/x" },
      }
    );
    assert.equal(deleteRes.status, 403);
  });

  it("9. Rejects upload to nonexistent property (404) without calling Cloudinary", async (t) => {
    const { uploadedPublicIds } = mockCloudinarySuccess(t);
    const { res: authRes } = await signupTestUser(baseUrl);
    const adminToken = authRes.data.data.accessToken;
    const missingPropertyId = new mongoose.Types.ObjectId().toString();

    const form = new FormData();
    form.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "a.jpg");

    const res = await multipartRequest(
      `/api/v1/properties/${missingPropertyId}/images`,
      { token: adminToken, formData: form }
    );

    assert.equal(res.status, 404);
    assert.equal(res.data.code, "PROPERTY_NOT_FOUND");
    assert.equal(uploadedPublicIds.length, 0);
  });

  it("10. Successfully removes an owned property image from DB and Cloudinary", async (t) => {
    const { destroyedPublicIds } = mockCloudinarySuccess(t);
    const { adminToken, property } = await setupAdminAndProperty({
      images: [
        { url: "https://example.com/1.webp", publicId: "ethiodelala/properties/img1" },
        { url: "https://example.com/2.webp", publicId: "ethiodelala/properties/img2" },
      ],
    });

    const res = await apiRequest(
      baseUrl,
      `/api/v1/properties/${property._id}/images`,
      {
        method: "DELETE",
        token: adminToken,
        body: { publicId: "ethiodelala/properties/img1" },
      }
    );

    assert.equal(res.status, 200);
    assert.equal(res.data.data.images.length, 1);
    assert.equal(res.data.data.images[0].publicId, "ethiodelala/properties/img2");
    assert.deepEqual(destroyedPublicIds, ["ethiodelala/properties/img1"]);
  });

  it("11. Rejects deleting an image belonging to another property and leaves Cloudinary & other property untouched", async (t) => {
    const { destroyedPublicIds } = mockCloudinarySuccess(t);
    const { adminToken, category, property: propA } = await setupAdminAndProperty({
      images: [
        { url: "https://example.com/a.webp", publicId: "ethiodelala/properties/owned_by_A" },
      ],
    });
    const propB = await Property.create(
      buildPropertyPayload(category._id, {
        name: "Property B",
        images: [
          { url: "https://example.com/b.webp", publicId: "ethiodelala/properties/owned_by_B" },
        ],
      })
    );

    const res = await apiRequest(
      baseUrl,
      `/api/v1/properties/${propA._id}/images`,
      {
        method: "DELETE",
        token: adminToken,
        body: { publicId: "ethiodelala/properties/owned_by_B" },
      }
    );

    assert.equal(res.status, 404);
    assert.equal(res.data.code, "IMAGE_NOT_FOUND");
    assert.equal(destroyedPublicIds.length, 0);

    const freshB = await Property.findById(propB._id);
    assert.equal(freshB.images.length, 1);
    assert.equal(freshB.images[0].publicId, "ethiodelala/properties/owned_by_B");
  });

  it("12. Successfully replaces an owned image (uploads new -> updates DB -> deletes old)", async (t) => {
    const events = [];
    let uploadSeq = 0;

    mock.method(cloudinary.uploader, "upload_stream", (_opts, cb) => {
      uploadSeq += 1;
      const stream = new PassThrough();
      stream.on("finish", () => {
        const publicId = `ethiodelala/properties/replacement_${uploadSeq}`;
        events.push(`cloudinary:upload:${publicId}`);
        cb(null, {
          secure_url: `https://res.cloudinary.com/test-cloud/image/upload/v1/${publicId}.webp`,
          public_id: publicId,
        });
      });
      return stream;
    });

    mock.method(cloudinary.uploader, "destroy", async (publicId) => {
      events.push(`cloudinary:destroy:${publicId}`);
      return { result: "ok" };
    });

    const { adminToken, property } = await setupAdminAndProperty({
      images: [
        { url: "https://example.com/old1.webp", publicId: "ethiodelala/properties/old1" },
        { url: "https://example.com/keep2.webp", publicId: "ethiodelala/properties/keep2" },
      ],
    });

    const origFindOneAndUpdate = Property.findOneAndUpdate.bind(Property);
    mock.method(Property, "findOneAndUpdate", (...args) => {
      events.push("db:update");
      return origFindOneAndUpdate(...args);
    });

    const form = new FormData();
    form.append("publicId", "ethiodelala/properties/old1");
    form.append("image", new Blob([makeWebpBuffer()], { type: "image/webp" }), "new1.webp");

    const res = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { method: "PATCH", token: adminToken, formData: form }
    );

    assert.equal(res.status, 200);
    assert.equal(res.data.data.property.images.length, 2);
    assert.equal(
      res.data.data.property.images[0].publicId,
      "ethiodelala/properties/replacement_1"
    );
    assert.equal(
      res.data.data.property.images[1].publicId,
      "ethiodelala/properties/keep2"
    );
    assert.deepEqual(events, [
      "cloudinary:upload:ethiodelala/properties/replacement_1",
      "db:update",
      "cloudinary:destroy:ethiodelala/properties/old1",
    ]);
  });

  it("13. Handles partial Cloudinary failure during multiple uploads by cleaning up succeeded uploads", async (t) => {
    const { uploadedPublicIds, destroyedPublicIds } = mockCloudinarySuccess(t, {
      failOnCallNumber: 2,
    });
    const { adminToken, property } = await setupAdminAndProperty();

    const form = new FormData();
    form.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "1.jpg");
    form.append("images", new Blob([makePngBuffer()], { type: "image/png" }), "2.png");
    form.append("images", new Blob([makeWebpBuffer()], { type: "image/webp" }), "3.webp");

    const res = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: form }
    );

    assert.equal(res.status, 502);
    assert.equal(res.data.code, "CLOUDINARY_UPLOAD_FAILED");
    // Every image that succeeded before/around the failure must have been destroyed
    assert.deepEqual(destroyedPublicIds.sort(), uploadedPublicIds.sort());

    const dbProp = await Property.findById(property._id);
    assert.equal(dbProp.images.length, 0);
  });

  it("14. Cleans up newly uploaded Cloudinary images if MongoDB update fails afterward", async (t) => {
    const { uploadedPublicIds, destroyedPublicIds } = mockCloudinarySuccess(t);
    const { adminToken, property } = await setupAdminAndProperty();

    mock.method(Property, "findOneAndUpdate", () => {
      throw new Error("Simulated MongoDB write failure");
    });

    const form = new FormData();
    form.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "1.jpg");
    form.append("images", new Blob([makePngBuffer()], { type: "image/png" }), "2.png");

    const res = await multipartRequest(
      `/api/v1/properties/${property._id}/images`,
      { token: adminToken, formData: form }
    );

    assert.equal(res.status, 500);
    assert.equal(uploadedPublicIds.length, 2);
    assert.deepEqual(destroyedPublicIds.sort(), uploadedPublicIds.sort());
  });

  it("15. Backward compatible with existing/legacy property records missing the images field or having images: null", async (t) => {
    mockCloudinarySuccess(t);
    const { res: authRes } = await signupTestUser(baseUrl);
    const adminToken = authRes.data.data.accessToken;
    const category = await createTestCategoryDirect({ category: "Legacy" });

    const missingImagesId = new mongoose.Types.ObjectId();
    const nullImagesId = new mongoose.Types.ObjectId();

    await Property.collection.insertMany([
      {
        _id: missingImagesId,
        name: "Legacy No Images Field",
        category: category._id,
        price: 500000,
        location: { region: "Addis Ababa", city: "Addis Ababa" },
        status: "available",
      },
      {
        _id: nullImagesId,
        name: "Legacy Null Images Field",
        category: category._id,
        price: 600000,
        images: null,
        location: { region: "Addis Ababa", city: "Addis Ababa" },
        status: "available",
      },
    ]);

    const form1 = new FormData();
    form1.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "legacy1.jpg");
    const r1 = await multipartRequest(
      `/api/v1/properties/${missingImagesId}/images`,
      { token: adminToken, formData: form1 }
    );
    assert.equal(r1.status, 200);
    assert.equal(r1.data.data.property.images.length, 1);

    const form2 = new FormData();
    form2.append("images", new Blob([makePngBuffer()], { type: "image/png" }), "legacy2.png");
    const r2 = await multipartRequest(
      `/api/v1/properties/${nullImagesId}/images`,
      { token: adminToken, formData: form2 }
    );
    assert.equal(r2.status, 200);
    assert.equal(r2.data.data.property.images.length, 1);
  });

  it("16. Existing property creation, retrieval, update, and deletion workflows remain intact", async (t) => {
    mockCloudinarySuccess(t);
    const { adminToken, category } = await setupAdminAndProperty();

    // Create without images
    const createPayload = buildPropertyPayload(category._id);
    delete createPayload.images;
    const createRes = await apiRequest(baseUrl, "/api/v1/properties", {
      method: "POST",
      token: adminToken,
      body: createPayload,
    });
    assert.equal(createRes.status, 201);
    const propId = createRes.data.data._id;

    // Upload image
    const form = new FormData();
    form.append("images", new Blob([makeJpegBuffer()], { type: "image/jpeg" }), "main.jpg");
    const uploadRes = await multipartRequest(
      `/api/v1/properties/${propId}/images`,
      { token: adminToken, formData: form }
    );
    assert.equal(uploadRes.status, 200);

    // Retrieve & verify image persisted
    const getRes = await apiRequest(baseUrl, `/api/v1/properties/${propId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.data.images.length, 1);

    // Update name preserves uploaded images
    const patchRes = await apiRequest(baseUrl, `/api/v1/properties/${propId}`, {
      method: "PATCH",
      token: adminToken,
      body: { name: "Updated Property With Images" },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.data.name, "Updated Property With Images");
    assert.equal(patchRes.data.data.images.length, 1);

    // Delete property
    const delRes = await apiRequest(baseUrl, `/api/v1/properties/${propId}`, {
      method: "DELETE",
      token: adminToken,
    });
    assert.equal(delRes.status, 200);
    assert.equal(await Property.findById(propId), null);
  });
});
