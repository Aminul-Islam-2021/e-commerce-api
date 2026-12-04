import mongoose from "mongoose";

import { MEDIA_PRESETS } from "./media.presets.js";

class MediaValidator {
  static validatePreset(presetName) {
    if (!MEDIA_PRESETS[presetName]) {
      throw new Error(`Invalid media preset: ${presetName}`);
    }

    return MEDIA_PRESETS[presetName];
  }

  static validateObjectId(id) {
    if (!mongoose.isValidObjectId(id)) {
      throw new Error("Invalid MongoDB ID");
    }

    return true;
  }

  static validateFiles(files = []) {
    if (!files.length) {
      throw new Error("At least one image is required");
    }

    for (const file of files) {
      if (!file?.path || !file?.size) {
        throw new Error("Invalid uploaded image");
      }
    }

    return true;
  }

  static validateOwnerType(ownerType) {
    const allowed = [
      "Product",
      "ProductVariant",
      "Banner",
      "Category",
      "Promotion",
      "Seller",
      "User",
    ];

    if (!allowed.includes(ownerType)) {
      throw new Error("Invalid media owner type");
    }

    return true;
  }

  static validatePurpose(purpose) {
    const allowed = [
      "gallery",
      "thumbnail",
      "banner",
      "logo",
      "cover",
      "avatar",
      "promotion",
      "variant",
    ];

    if (!allowed.includes(purpose)) {
      throw new Error("Invalid media purpose");
    }

    return true;
  }
}

export default MediaValidator;


// Important: These validators check structural input. Authorization must additionally verify that the authenticated user owns the target product, seller store or other resource. Never trust ownerType, ownerId or uploadedBy supplied directly by the client.





