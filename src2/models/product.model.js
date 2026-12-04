import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    mediaGroups: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "MediaGroup",
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Product", productSchema);








import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      unique: true,
    },

    description: String,

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    mediaGroups: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "MediaGroup",
      },
    ],

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Product", productSchema);