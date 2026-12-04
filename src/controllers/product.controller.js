import Product from "../models/product.model.js";
import ImageService from "../services/image.service.js";

export const createProduct = async (req, res, next) => {
    let images = [];

    try {
        if (req.files?.length) {
            images = await ImageService.uploadMultiple(req.files, "product");
        }

        const product = await Product.create({
            ...req.body,
            images
        });

        res.status(201).json({
            success: true,
            message: "Product created successfully",
            product
        });
    } catch (error) {
        // Avoid orphaned Cloudinary images if DB creation fails
        await ImageService.deleteMultiple(images);

        next(error);
    } finally {
        await ImageService.cleanupFiles(req.files || []);
    }
};

// B. Update product with a single image
// This implementation uploads the new image, saves the MongoDB document, and only then deletes the old Cloudinary image.

export const updateProductImage = async (req, res, next) => {
    let newImage;

    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "New image is required"
            });
        }

        const oldImage = product.images?.[0];

        newImage = await ImageService.uploadOne(req.file, "product");

        product.images = [newImage];

        try {
            await product.save();
        } catch (error) {
            await ImageService.deleteOne(newImage);
            throw error;
        }

        // Old image deletion happens only after DB save
        if (oldImage) {
            const cleanup = await ImageService.deleteOne(oldImage);

            if (cleanup.failed.length) {
                console.error("Old image cleanup needs retry:", cleanup.failed);
            }
        }

        res.status(200).json({
            success: true,
            message: "Product image updated",
            product
        });
    } catch (error) {
        next(error);
    } finally {
        if (req.file) {
            await ImageService.cleanupFile(req.file.path);
        }
    }
};

// C. Append multiple images to an existing product

export const addProductImages = async (req, res, next) => {
    let newImages = [];

    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        if (!req.files?.length) {
            return res.status(400).json({
                success: false,
                message: "Please select images"
            });
        }

        newImages = await ImageService.uploadMultiple(req.files, "product");

        product.images.push(...newImages);

        try {
            await product.save();
        } catch (error) {
            await ImageService.deleteMultiple(newImages);
            throw error;
        }

        res.status(200).json({
            success: true,
            message: "Product images added",
            product
        });
    } catch (error) {
        next(error);
    } finally {
        await ImageService.cleanupFiles(req.files || []);
    }
};

// D. Delete a specific product image
// The client sends the image's MongoDB subdocument ID, not an arbitrary Cloudinary public ID.

export const deleteProductImage = async (req, res, next) => {
    try {
        const { id, imageId } = req.params;

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        const image = product.images.id(imageId);

        if (!image) {
            return res.status(404).json({
                success: false,
                message: "Image not found"
            });
        }

        // Preserve the image data before removing its subdocument
        const oldImage = image.toObject();

        product.images.pull(imageId);

        await product.save();

        // Delete cloud assets after database update
        const cleanup = await ImageService.deleteOne(oldImage);

        res.status(200).json({
            success: true,
            message: "Product image removed",
            cleanup,
            product
        });
    } catch (error) {
        next(error);
    }
};

// E. Delete all product images

export const deleteAllProductImages = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        const oldImages = product.images.map(image => image.toObject());

        product.images = [];

        await product.save();

        const cleanup = await ImageService.deleteMultiple(oldImages);

        res.status(200).json({
            success: true,
            message: "All product images removed",
            cleanup
        });
    } catch (error) {
        next(error);
    }
};

// F. Replace multiple product images

export const replaceProductImages = async (req, res, next) => {
    let newImages = [];

    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        if (!req.files?.length) {
            return res.status(400).json({
                success: false,
                message: "New images are required"
            });
        }

        const oldImages = product.images.map(image => image.toObject());

        newImages = await ImageService.uploadMultiple(req.files, "product");

        product.images = newImages;

        try {
            await product.save();
        } catch (error) {
            await ImageService.deleteMultiple(newImages);
            throw error;
        }

        const cleanup = await ImageService.deleteMultiple(oldImages);

        res.status(200).json({
            success: true,
            message: "Product images replaced",
            cleanup,
            product
        });
    } catch (error) {
        next(error);
    } finally {
        await ImageService.cleanupFiles(req.files || []);
    }
};

// Example MongoDB document:

{
    title: "Samsung Galaxy Display";
    images: [
        {
            group_id: "unique-group-id",
            preset: "product",

            public_id: "ecommerce/products/unique-group-id/original",
            secure_url: "https://res.cloudinary.com/...",

            width: 1200,
            height: 1200,
            format: "webp",

            variants: [
                {
                    name: "original",
                    public_id: "ecommerce/products/unique-group-id/original",
                    secure_url: "https://res.cloudinary.com/...",
                    width: 1200,
                    height: 1200,
                    format: "webp"
                },
                {
                    name: "card",
                    public_id: "ecommerce/products/unique-group-id/card",
                    secure_url: "https://res.cloudinary.com/...",
                    width: 600,
                    height: 600,
                    format: "webp"
                },
                {
                    name: "thumbnail",
                    public_id: "ecommerce/products/unique-group-id/thumbnail",
                    secure_url: "https://res.cloudinary.com/...",
                    width: 200,
                    height: 200,
                    format: "webp"
                }
            ]
        }
    ];
}












// Banner controller


import ImageService from "../services/image.service.js";
import Banner from "../models/banner.model.js";

export const createBanner = async (req, res, next) => {
  let image;

  try {
    image = await ImageService.uploadOne(req.file, "banner");

    const banner = await Banner.create({
      title: req.body.title,
      image,
    });

    res.status(201).json({
      success: true,
      banner,
    });
  } catch (error) {
    if (image) await ImageService.deleteOne(image);
    next(error);
  } finally {
    if (req.file) {
      await ImageService.cleanupFile(req.file.path);
    }
  }
};



// Promotional card controller

export const createPromotion = async (req, res, next) => {
  let image;

  try {
    image = await ImageService.uploadOne(
      req.file,
      "promotional"
    );

    const promotion = await Promotion.create({
      title: req.body.title,
      image,
    });

    res.status(201).json({
      success: true,
      promotion,
    });
  } catch (error) {
    if (image) await ImageService.deleteOne(image);
    next(error);
  } finally {
    if (req.file) {
      await ImageService.cleanupFile(req.file.path);
    }
  }
};



// Category controller
export const createCategory = async (req, res, next) => {
  let image;

  try {
    image = await ImageService.uploadOne(
      req.file,
      "category"
    );

    const category = await Category.create({
      name: req.body.name,
      image,
    });

    res.status(201).json({
      success: true,
      category,
    });
  } catch (error) {
    if (image) await ImageService.deleteOne(image);
    next(error);
  } finally {
    if (req.file) {
      await ImageService.cleanupFile(req.file.path);
    }
  }
};




// 14. Different image formats
// Your presets can use these formats:
// Format Recommended usage
// WebP General e-commerce images
// AVIF Smaller modern image delivery
// JPEG Compatibility and photographs
// PNG Transparent graphics
// For example, you can change:



// promotional: {
//   folder: "ecommerce/promotions",
//   format: "avif",
//   quality: 80,

//   variants: [
//     {
//       name: "desktop",
//       width: 1200,
//       height: 600,
//       fit: "cover",
//     },
//   ],
//    }








































