import mongoose from "mongoose";

const mediaVariantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    publicId: {
      type: String,
      required: true,
    },

    url: {
      type: String,
      required: true,
    },

    width: Number,
    height: Number,
    format: String,
    bytes: Number,
  },
  { _id: false }
);

const mediaGroupSchema = new mongoose.Schema(
  {
    // Logical ownership
    ownerType: {
      type: String,
      enum: [
        "Product",
        "ProductVariant",
        "Banner",
        "Category",
        "Promotion",
        "Seller",
        "User",
      ],
      required: true,
      index: true,
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },

    purpose: {
      type: String,
      required: true,
      index: true,
    },

    preset: {
      type: String,
      required: true,
    },

    provider: {
      type: String,
      default: "cloudinary",
    },

    status: {
      type: String,
      enum: [
        "uploading",
        "ready",
        "failed",
        "deleting",
        "deleted",
      ],
      default: "uploading",
      index: true,
    },

    variants: [mediaVariantSchema],

    originalFormat: String,
    originalSize: Number,

    metadata: {
      width: Number,
      height: Number,
      format: String,
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    error: String,
  },
  { timestamps: true }
);

// Useful for finding all media belonging to an entity
mediaGroupSchema.index({
  ownerType: 1,
  ownerId: 1,
  purpose: 1,
});

const MediaGroup = mongoose.model(
  "MediaGroup",
  mediaGroupSchema
);

export default MediaGroup;