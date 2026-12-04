// . media.controller.js
// src/modules/media/media.controller.js
// This controller provides centralized media APIs.
// We'll support:
// Upload one image.
// Upload multiple images.
// Get media details.
// Get all media uploaded by the authenticated user.
// Delete one media group.
// Delete multiple media groups.

import MediaGroup from "./media.model.js";
import MediaService from "./media.service.js";
import MediaValidator from "./media.validator.js";

import { extractMediaIds } from "./media.utils.js";

// --------------------------------
// UPLOAD SINGLE IMAGE
// --------------------------------

export const uploadMedia = async (req, res, next) => {
  try {
    MediaValidator.validatePreset(req.body.preset);

    MediaValidator.validateOwnerType(req.body.ownerType);
    MediaValidator.validatePurpose(req.body.purpose);

    const group = await MediaService.upload({
      file: req.file,
      presetName: req.body.preset,
      ownerType: req.body.ownerType,
      purpose: req.body.purpose,
      uploadedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Media uploaded successfully",
      media: group,
    });
  } catch (error) {
    next(error);
  } finally {
    if (req.file) {
      await MediaService.cleanupTempFile(req.file.path);
    }
  }
};

// --------------------------------
// UPLOAD MULTIPLE IMAGES
// --------------------------------

export const uploadMultipleMedia = async (
  req,
  res,
  next
) => {
  try {
    MediaValidator.validatePreset(req.body.preset);

    MediaValidator.validateOwnerType(req.body.ownerType);
    MediaValidator.validatePurpose(req.body.purpose);

    MediaValidator.validateFiles(req.files);

    const groups = await MediaService.uploadMany({
      files: req.files,
      presetName: req.body.preset,
      ownerType: req.body.ownerType,
      purpose: req.body.purpose,
      uploadedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Media uploaded successfully",
      count: groups.length,
      media: groups,
    });
  } catch (error) {
    next(error);
  } finally {
    await MediaService.cleanupTempFiles(req.files || []);
  }
};

// --------------------------------
// GET SINGLE MEDIA
// --------------------------------

export const getMedia = async (req, res, next) => {
  try {
    MediaValidator.validateObjectId(req.params.id);

    const media = await MediaGroup.findOne({
      _id: req.params.id,
      uploadedBy: req.user._id,
    });

    if (!media) {
      return res.status(404).json({
        success: false,
        message: "Media not found",
      });
    }

    res.status(200).json({
      success: true,
      media,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------
// GET MY MEDIA
// --------------------------------

export const getMyMedia = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      preset,
    } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(limit) || 20)
    );

    const filter = {
      uploadedBy: req.user._id,
    };

    if (status) filter.status = status;
    if (preset) filter.preset = preset;

    const [media, total] = await Promise.all([
      MediaGroup.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),

      MediaGroup.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      media,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------
// DELETE SINGLE MEDIA
// --------------------------------

export const deleteMedia = async (req, res, next) => {
  try {
    MediaValidator.validateObjectId(req.params.id);

    const media = await MediaGroup.findOne({
      _id: req.params.id,
      uploadedBy: req.user._id,
      status: "ready",
      ownerId: null,
    });

    if (!media) {
      return res.status(404).json({
        success: false,
        message: "Unassigned media not found",
      });
    }

    const cleanup = await MediaService.scheduleDelete(
      media._id
    );

    res.status(200).json({
      success: true,
      message: "Media deletion scheduled",
      cleanup,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------
// DELETE MULTIPLE MEDIA
// --------------------------------

export const deleteMultipleMedia = async (
  req,
  res,
  next
) => {
  try {
    const ids = extractMediaIds(req.body.mediaIds);

    if (!ids.length) {
      return res.status(400).json({
        success: false,
        message: "Media IDs are required",
      });
    }

    if (ids.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Maximum 50 media groups allowed",
      });
    }

    const media = await MediaGroup.find({
      _id: { $in: ids },
      uploadedBy: req.user._id,
      status: "ready",
      ownerId: null,
    }).select("_id");

    if (media.length !== ids.length) {
      return res.status(403).json({
        success: false,
        message: "Some media groups are unavailable",
      });
    }

    const cleanup = await MediaService.scheduleDeleteMany(
      media.map((item) => item._id)
    );

    res.status(200).json({
      success: true,
      message: "Media deletion scheduled",
      cleanup,
    });
  } catch (error) {
    next(error);
  }
};




// Design decision: These delete endpoints only delete unassigned media uploaded by the current user. Assigned media should be deleted through its owning business module, with an ownership check. This prevents a seller from deleting another seller's product images.



