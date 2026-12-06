import userModel from "./user.model.js";

// Database operations for single-admin authentication belong here.
const userRepo = {
  async createAdmin(data) {
    return await userModel.create({
      ...data,
      role: "admin",
      isActive: true,
    });
  },

  async findAdmin() {
    return await userModel.findOne({ role: "admin" });
  },

  async findUserByEmail(email) {
    return await userModel.findOne({ email: email.toLowerCase().trim() });
  },

  // Only for login verification
  async findUserWithPassword(email) {
    return await userModel
      .findOne({ email: email.toLowerCase().trim() })
      .select("+password +refreshToken");
  },

  async findUserWithPasswordById(_id) {
    return await userModel.findById(_id).select("+password +refreshToken");
  },

  async findUserById(_id) {
    return await userModel.findById(_id);
  },

  async findUserWithRefreshTokenById(_id) {
    return await userModel.findById(_id).select("+refreshToken");
  },

  async updateLoginSession(userId, refreshTokenHash, date = new Date()) {
    return await userModel.findByIdAndUpdate(
      userId,
      {
        $set: {
          lastLoginAt: date,
          refreshToken: refreshTokenHash,
        },
      },
      { returnDocument: "after" }
    );
  },

  async setRefreshToken(userId, refreshTokenHash) {
    return await userModel.findByIdAndUpdate(
      userId,
      { $set: { refreshToken: refreshTokenHash } },
      { returnDocument: "after" }
    );
  },

  async clearRefreshToken(userId) {
    return await userModel.findByIdAndUpdate(
      userId,
      { $set: { refreshToken: null } },
      { returnDocument: "after" }
    );
  },

  async clearRefreshTokenIfMatches(userId, refreshTokenHash) {
    return await userModel.findOneAndUpdate(
      { _id: userId, refreshToken: refreshTokenHash },
      { $set: { refreshToken: null } },
      { returnDocument: "after" }
    );
  },

  async updatePasswordAndClearRefreshToken(userId, hashedPassword) {
    return await userModel.findByIdAndUpdate(
      userId,
      {
        $set: {
          password: hashedPassword,
          refreshToken: null,
        },
      },
      { returnDocument: "after", runValidators: true }
    );
  },
};

export default userRepo;
