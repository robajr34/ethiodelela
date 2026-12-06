process.env.NODE_ENV = "test";

import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const [
  { default: env },
  { default: app },
  { default: User },
  { default: Token },
  { default: Category },
  { default: Property },
  { default: Inquiry },
  { default: Notification },
  { hashPassword },
  { REFRESH_COOKIE_NAME },
] = await Promise.all([
  import("../../src/configs/env.js"),
  import("../../src/app.js"),
  import("../../src/features/users/user.model.js"),
  import("../../src/features/users/refToken/token.model.js"),
  import("../../src/features/categories/category.model.js"),
  import("../../src/features/properties/property.model.js"),
  import("../../src/features/inquiries/inquiry.model.js"),
  import("../../src/features/notifications/notification.model.js"),
  import("../../src/utils/password.js"),
  import("../../src/utils/cookies.js"),
]);

export const buildTestDbUri = (dbName) => {
  const baseUri = env.MONGODB_URI || "mongodb://localhost:27017/delala";
  const url = new URL(baseUri);
  url.pathname = `/${dbName}`;
  return url.toString();
};

export const connectTestDB = async (dbName) => {
  const uri = buildTestDbUri(dbName);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([
    User.syncIndexes(),
    Token.syncIndexes(),
    Category.syncIndexes(),
    Property.syncIndexes(),
    Inquiry.syncIndexes(),
    Notification.syncIndexes(),
  ]);
};

export const clearTestDB = async () => {
  await Promise.all([
    Token.deleteMany({}),
    User.deleteMany({}),
    Category.deleteMany({}),
    Property.deleteMany({}),
    Inquiry.deleteMany({}),
    Notification.deleteMany({}),
  ]);
};

export const disconnectTestDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
};

export const startTestServer = async () => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${address.port}`,
  };
};

export const stopTestServer = async (server) => {
  if (!server) return;
  await new Promise((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve()))
  );
};

export const parseRefreshCookie = (res) => {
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

export const apiRequest = async (baseUrl, path, options = {}) => {
  const headers = {
    ...(options.body !== undefined || options.rawBody !== undefined
      ? { "Content-Type": "application/json" }
      : {}),
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || "GET",
    headers,
    body:
      options.rawBody !== undefined
        ? options.rawBody
        : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  const data = await res.json().catch(() => null);
  const cookie = parseRefreshCookie(res);
  return { status: res.status, data, cookie, headers: res.headers };
};

let userCounter = 0;

export const buildUserPayload = (overrides = {}) => {
  userCounter += 1;
  const suffix = `${Date.now()}_${userCounter}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const phoneSuffix = String(10000000 + ((userCounter * 7919) % 89999999));

  return {
    email: `user_${suffix}@example.com`,
    firstName: "Test",
    lastName: "User",
    password: "StrongPass123!",
    phone: `09${phoneSuffix}`,
    ...overrides,
  };
};

export const createAndLoginAdmin = async (baseUrl, overrides = {}) => {
  const payload = buildUserPayload(overrides);
  let admin = await User.findOne({ role: "admin" });

  if (!admin) {
    const hashedPassword = await hashPassword(payload.password);
    admin = await User.create({
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      password: hashedPassword,
      role: "admin",
      isActive: overrides.isActive ?? true,
    });
  }

  const res = await apiRequest(baseUrl, "/api/v1/auth/login", {
    method: "POST",
    body: {
      email: admin.email,
      password: payload.password,
    },
  });

  return { payload: { ...payload, email: admin.email }, admin, res };
};

export const signupTestUser = createAndLoginAdmin;

export const loginTestUser = async (baseUrl, credentials) => {
  return apiRequest(baseUrl, "/api/v1/auth/login", {
    method: "POST",
    body: credentials,
  });
};

export const generateCustomAccessToken = (
  payload,
  { secret = env.JWT_SECRET_ACC, expiresIn = "15m" } = {}
) => {
  return jwt.sign(payload, secret, { expiresIn });
};

export const createTestCategoryDirect = async (overrides = {}) => {
  const name =
    overrides.category ||
    `Category ${Date.now()} ${Math.random().toString(36).slice(2, 6)}`;
  const slug =
    overrides.slug ??
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  return Category.create({
    category: name,
    slug,
    description: overrides.description ?? null,
    parent: overrides.parent ?? null,
    isActive: overrides.isActive ?? true,
  });
};

export const buildPropertyPayload = (categoryId, overrides = {}) => {
  return {
    name: "Modern 3BR Apartment in Bole",
    category: String(categoryId),
    price: 12500000,
    isNegotiable: true,
    discount: 5,
    images: [
      {
        url: "https://res.cloudinary.com/demo/image/upload/v1/sample1.jpg",
        publicId: "ethiodelala/sample1",
      },
    ],
    description: "Spacious apartment near Bole Medhanialem.",
    specifications: {
      bedrooms: 3,
      bathrooms: 2,
      areaSqm: 145,
    },
    location: {
      region: "Addis Ababa",
      city: "Addis Ababa",
      subCity: "Bole",
      area: "Medhanialem",
      specificLocation: "Behind Edna Mall",
    },
    additionalFeatures: ["Parking", "Backup Generator", "24/7 Security"],
    isFeatured: false,
    ...overrides,
  };
};
