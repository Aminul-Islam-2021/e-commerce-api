import mongoose from "mongoose";

const mediaCleanupSchema = new mongoose.Schema(
  {
    resource: {
      type: String,
      enum: ["cloudinary"],
      default: "cloudinary",
    },

    publicIds: {
      type: [String],
      required: true,
    },

    mediaGroupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MediaGroup",
      default: null,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "processing",
        "completed",
        "failed",
      ],
      default: "pending",
      index: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },

    maxAttempts: {
      type: Number,
      default: 10,
    },

    nextRunAt: {
      type: Date,
      default: Date.now,
      index: true,
    },

    lockedAt: Date,

    lastError: String,

    completedAt: Date,
  },
  { timestamps: true }
);

mediaCleanupSchema.index({
  status: 1,
  nextRunAt: 1,
});

const MediaCleanup = mongoose.model(
  "MediaCleanup",
  mediaCleanupSchema
);

export default MediaCleanup;