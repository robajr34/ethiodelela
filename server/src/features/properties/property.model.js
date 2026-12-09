import mongoose from "mongoose";

const propertySchema = new mongoose.Schema(
  {
    // Basic information
    name: {
      type: String,
      required: [true, "Property name is required."],
      trim: true,
      minlength: 3,
      maxlength: 150,
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required."],
      index: true,
    },

    // Pricing
    price: {
      type: Number,
      required: [true, "Price is required."],
      min: [1, "Price must be greater than zero."],
    },

    isNegotiable: {
      type: Boolean,
      default: false,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    // Private brokerage commission (admin-only, excluded from public queries)
    commissionAmount: {
      type: Number,
      default: 0,
      min: [0, "Commission amount cannot be negative."],
      select: false,
    },

    // Media
    images: {
      type: [
        {
          url: {
            type: String,
            required: true,
          },
          publicId: {
            type: String,
            required: true,
          },
        },
      ],
      default: [],
      validate: {
        validator: (images) => images.length <= 10,
        message: "Maximum 10 images are allowed.",
      },
    },

    // Description
    description: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: null,
    },

    // Dynamic category-specific attributes
    specifications: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Location
    location: {
      region: {
        type: String,
        required: true,
        trim: true,
      },
      city: {
        type: String,
        required: true,
        trim: true,
      },
      subCity: {
        type: String,
        trim: true,
        default: null,
      },
      area: {
        type: String,
        trim: true,
        default: null,
      },
      specificLocation: {
        type: String,
        trim: true,
        default: null,
      },
    },

    // Additional features and amenities
    additionalFeatures: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 100,
        },
      ],
      default: [],
      validate: [
        {
          validator: (features) => features.length <= 30,
          message: "Maximum 30 additional features are allowed.",
        },
        {
          validator: (features) =>
            features.every((feature) => feature.length > 0),
          message: "Additional features cannot be empty.",
        },
      ],
    },

    // Listing status
    status: {
      type: String,
      enum: ["available", "reserved", "sold", "inactive"],
      default: "available",
      index: true,
    },

    // Featured property
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Engagement statistics
    statistics: {
      views: {
        type: Number,
        default: 0,
        min: 0,
      },
      favorites: {
        type: Number,
        default: 0,
        min: 0,
      },
      inquiries: {
        type: Number,
        default: 0,
        min: 0,
      },
    },

    // Listing dates
    publishedAt: {
      type: Date,
      default: Date.now,
    },

    soldAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Indexes for property filtering and search
propertySchema.index({
  category: 1,
  status: 1,
  createdAt: -1,
});

propertySchema.index({
  price: 1,
  status: 1,
});

propertySchema.index({
  "location.region": 1,
  "location.city": 1,
  "location.subCity": 1,
  status: 1,
});

propertySchema.index({
  isFeatured: 1,
  status: 1,
  createdAt: -1,
});

propertySchema.index({
  status: 1,
  createdAt: -1,
});

propertySchema.index({
  status: 1,
  soldAt: -1,
});

// Discounted price virtual
propertySchema.virtual("discountedPrice").get(function () {
  return this.price - (this.price * this.discount) / 100;
});

propertySchema.set("toJSON", { virtuals: true });
propertySchema.set("toObject", { virtuals: true });

const Property = mongoose.model("Property", propertySchema);

export default Property;
