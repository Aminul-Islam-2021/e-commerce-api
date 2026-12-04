import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },

    subtitle: String,

    mediaGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MediaGroup",
      required: true,
    },

    link: String,

    position: {
      type: String,
      enum: [
        "hero",
        "homepage",
        "sidebar",
        "category",
      ],
      default: "homepage",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    startDate: Date,

    endDate: Date,

    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Banner", bannerSchema);




