import Token from "./token.model.js";

const tokenRepo = {
  async findTokenById(id) {
    return Token.findById(id);
  },

  async findByTokenHash(tokenHash) {
    return Token.findOne({ tokenHash });
  },

  async createToken(data) {
    return Token.create(data);
  },

  /**
   * Atomically revokes an active, non-expired refresh token and records its replacement hash.
   * Returns null if the token does not exist, is already revoked, or is expired.
   */
  async consumeActiveToken(tokenHash, replacedByTokenHash, now = new Date()) {
    return Token.findOneAndUpdate(
      {
        tokenHash,
        revokedAt: null,
        expiresAt: { $gt: now },
      },
      {
        $set: {
          revokedAt: now,
          replacedByTokenHash,
        },
      },
      {
        returnDocument: "after",
      }
    );
  },

  async revokeTokenByHash(tokenHash, now = new Date()) {
    return Token.findOneAndUpdate(
      {
        tokenHash,
        revokedAt: null,
      },
      {
        $set: { revokedAt: now },
      },
      {
        returnDocument: "after",
      }
    );
  },

  async revokeFamily(familyId, now = new Date()) {
    return Token.updateMany(
      {
        familyId,
        revokedAt: null,
      },
      {
        $set: { revokedAt: now },
      }
    );
  },

  async revokeAllForUser(userId, now = new Date()) {
    return Token.updateMany(
      {
        user: userId,
        revokedAt: null,
      },
      {
        $set: { revokedAt: now },
      }
    );
  },

  async deleteToken(id) {
    return Token.findByIdAndDelete(id);
  },
};

export default tokenRepo;
