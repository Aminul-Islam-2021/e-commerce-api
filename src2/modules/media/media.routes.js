import express from "express";

import {
  uploadImages,
  uploadImage,
} from "../../middleware/upload.middleware.js";

import {
  createProduct,
  updateProductGallery,
  deleteProduct,
} from "../../controllers/product.controller.js";

import { protect } from "../../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.post(
  "/products",
  uploadImages,
  createProduct
);

router.patch(
  "/products/:id/gallery",
  uploadImages,
  updateProductGallery
);

router.delete(
  "/products/:id",
  deleteProduct
);

export default router;


import express from "express";

import {
  uploadMedia,
  uploadMultipleMedia,
  getMedia,
  getMyMedia,
  deleteMedia,
  deleteMultipleMedia,
} from "./media.controller.js";

import {
  uploadImage,
  uploadImages,
} from "../../middleware/upload.middleware.js";

import { protect } from "../../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

// Upload one
router.post(
  "/single",
  uploadImage,
  uploadMedia
);

// Upload multiple
router.post(
  "/multiple",
  uploadImages,
  uploadMultipleMedia
);

// Get my media
router.get(
  "/my-media",
  getMyMedia
);

// Get one media group
router.get(
  "/:id",
  getMedia
);

// Delete one unassigned media group
router.delete(
  "/:id",
  deleteMedia
);

// Delete multiple unassigned media groups
router.delete(
  "/",
  deleteMultipleMedia
);

export default router;
