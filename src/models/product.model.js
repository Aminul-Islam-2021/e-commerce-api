import mongoose from "mongoose";

const imageVariantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    public_id: {
      type: String,
      required: true,
    },

    secure_url: {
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

const imageSchema = new mongoose.Schema({
  group_id: {
    type: String,
    required: true,
  },

  preset: {
    type: String,
    required: true,
  },

  public_id: {
    type: String,
    required: true,
  },

  secure_url: {
    type: String,
    required: true,
  },

  width: Number,
  height: Number,
  format: String,

  variants: [imageVariantSchema],
});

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

    images: [imageSchema],
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);

export default Product;