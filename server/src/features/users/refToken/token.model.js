import mongoose from "mongoose";

const stripSensitiveTokenFields = (_doc, ret) => {
  delete ret.tokenHash;
  delete ret.replacedByTokenHash;
  return ret;
};

const refTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    familyId: {
      type: String,
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    replacedByTokenHash: {
      type: String,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: stripSensitiveTokenFields },
    toObject: { transform: stripSensitiveTokenFields },
  }
);

// MongoDB TTL cleanup for expired tokens (validation still checks expiresAt explicitly).
refTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refTokenSchema.index({ familyId: 1, revokedAt: 1 });
refTokenSchema.index({ user: 1, revokedAt: 1 });

export default mongoose.model("Token", refTokenSchema);
