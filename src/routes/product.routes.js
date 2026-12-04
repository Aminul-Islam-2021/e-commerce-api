import express from "express";

import {
    createProduct,
    updateProductImage,
    addProductImages,
    deleteProductImage,
    deleteAllProductImages,
    replaceProductImages
} from "../controllers/product.controller.js";

import {
    uploadSingle,
    uploadMultiple
} from "../middleware/upload.middleware.js";

const router = express.Router();

// Create product
router.post("/", uploadMultiple("images", 10), createProduct);

// Replace one image
router.patch("/:id/image", uploadSingle("image"), updateProductImage);

// Add multiple images
router.patch("/:id/images/add", uploadMultiple("images", 10), addProductImages);

// Replace entire gallery
router.patch(
    "/:id/images/replace",
    uploadMultiple("images", 10),
    replaceProductImages
);

// Delete one image
router.delete("/:id/images/:imageId", deleteProductImage);

// Delete entire gallery
router.delete("/:id/images", deleteAllProductImages);

export default router;
