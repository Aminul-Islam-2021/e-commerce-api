import Product from "../models/product.model.js";
import MediaService from "../modules/media/media.service.js";

export const createProduct = async (req, res, next) => {
  let groups = [];
  let product;

  try {
    groups = await MediaService.uploadMany({
      files: req.files || [],
      presetName: "product",
      ownerType: "Product",
      purpose: "gallery",
      uploadedBy: req.user._id,
    });

    product = await Product.create({
      title: req.body.title,
      price: req.body.price,
      mediaGroups: groups.map((group) => group._id),
    });

    await MediaService.attach({
      groupIds: groups.map((group) => group._id),
      ownerType: "Product",
      ownerId: product._id,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    if (product) {
      await Product.deleteOne({ _id: product._id });
    }

    await MediaService.scheduleDeleteMany(
      groups.map((group) => group._id)
    );

    next(error);
  } finally {
    await MediaService.cleanupTempFiles(req.files || []);
  }
};


// update 
export const updateProductGallery = async (
  req,
  res,
  next
) => {
  let newGroups = [];

  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const oldGroupIds = product.mediaGroups.map(
      (id) => id.toString()
    );

    newGroups = await MediaService.uploadMany({
      files: req.files || [],
      presetName: "product",
      ownerType: "Product",
      ownerId: product._id,
      purpose: "gallery",
      uploadedBy: req.user._id,
    });

    const newGroupIds = newGroups.map(
      (group) => group._id
    );

    product.mediaGroups = newGroupIds;

    try {
      await product.save();
    } catch (error) {
      await MediaService.scheduleDeleteMany(newGroupIds);
      throw error;
    }

    await MediaService.scheduleDeleteMany(oldGroupIds);

    res.status(200).json({
      success: true,
      message: "Product gallery updated",
      product,
    });
  } catch (error) {
    await MediaService.scheduleDeleteMany(
      newGroups.map((group) => group._id)
    );

    next(error);
  } finally {
    await MediaService.cleanupTempFiles(req.files || []);
  }
};



// Delete product and its media

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const groupIds = product.mediaGroups;

    // Delete the business document first
    await product.deleteOne();

    // Schedule background image deletion
    const cleanup = await MediaService.scheduleDeleteMany(
      groupIds
    );

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      cleanup,
    });
  } catch (error) {
    next(error);
  }
};


// Production note: For important data, don't permanently delete the business document before ensuring the cleanup task is durably recorded. A safer implementation uses a transaction to remove the product and insert an outbox cleanup event together, then a worker schedules the Cloudinary deletions. Alternatively, use soft deletion until cleanup is completed.











