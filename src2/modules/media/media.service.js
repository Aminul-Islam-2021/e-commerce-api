// Central Media Service
// This is the heart of the architecture.
// It coordinates:
// Creating an upload record.
// Validating and processing the image.
// Uploading each variant to Cloudinary.
// Persisting every successful Cloudinary upload.
// Marking the media group as ready.
// Scheduling cleanup if an upload fails.
// Attaching media to business documents.
// Scheduling old image deletion after replacement.
// modules/media/media.service.js

import crypto from "crypto";
import fs from "fs/promises";

import MediaGroup from "./media.model.js";
import MediaCleanup from "./mediaCleanup.model.js";

import MediaProcessor from "./media.processor.js";
import MediaStorage from "./media.storage.js";

import { MEDIA_PRESETS } from "./media.presets.js";

class MediaService {
  // -----------------------------------
  // CREATE MEDIA GROUP
  // -----------------------------------

  static async upload({
    file,
    presetName,
    ownerType,
    ownerId = null,
    purpose,
    uploadedBy = null,
  }) {
    if (!file?.path) {
      throw new Error("Image file is required");
    }

    const preset = MEDIA_PRESETS[presetName];

    if (!preset) {
      throw new Error("Invalid media preset");
    }

    const groupId = crypto.randomUUID();

    const group = await MediaGroup.create({
      ownerType,
      ownerId,
      purpose,
      preset: presetName,
      uploadedBy,
      status: "uploading",
      variants: [],
    });

    const uploadedIds = [];

    try {
      // 1. Process image
      const processed = await MediaProcessor.process(
        file.path,
        preset
      );

      // 2. Store original metadata
      group.originalFormat = processed.original.format;
      group.originalSize = processed.original.size;

      group.metadata = {
        width: processed.original.width,
        height: processed.original.height,
        format: processed.original.format,
      };

      await group.save();

      // 3. Upload each variant
      for (const variant of processed.variants) {
        const publicId =
          `${preset.folder}/${groupId}/${variant.name}`;

        const uploaded = await MediaStorage.upload(
          variant.buffer,
          {
            public_id: publicId,
            format: preset.format,
            tags: ["managed-media", presetName],
          }
        );

        uploadedIds.push(uploaded.publicId);

        // 4. Persist each successful upload immediately
        group.variants.push({
          name: variant.name,
          publicId: uploaded.publicId,
          url: uploaded.url,
          width: uploaded.width,
          height: uploaded.height,
          format: uploaded.format,
          bytes: uploaded.bytes,
        });

        await group.save();
      }

      // 5. Mark group ready
      group.status = "ready";
      await group.save();

      return group;
    } catch (error) {
      group.status = "failed";
      group.error = error.message;

      try {
        await group.save();
      } catch (dbError) {
        console.error(
          "Unable to persist failed media group:",
          dbError.message
        );
      }

      // 6. Schedule deletion of uploaded variants
      if (uploadedIds.length) {
        try {
          await MediaCleanup.create({
            mediaGroupId: group._id,
            publicIds: uploadedIds,
            status: "pending",
          });
        } catch (cleanupError) {
          console.error(
            "CRITICAL: Unable to enqueue image cleanup:",
            uploadedIds,
            cleanupError.message
          );
        }
      }

      throw error;
    } finally {
      await this.cleanupTempFile(file.path);
    }
  }

  // -----------------------------------
  // UPLOAD MULTIPLE
  // -----------------------------------

  static async uploadMany({
    files = [],
    presetName,
    ownerType,
    ownerId = null,
    purpose,
    uploadedBy = null,
  }) {
    const groups = [];

    try {
      for (const file of files) {
        const group = await this.upload({
          file,
          presetName,
          ownerType,
          ownerId,
          purpose,
          uploadedBy,
        });

        groups.push(group);
      }

      return groups;
    } catch (error) {
      // Clean up groups successfully uploaded earlier
      for (const group of groups) {
        await this.scheduleDelete(group._id);
      }

      throw error;
    } finally {
      await this.cleanupTempFiles(files);
    }
  }

  // -----------------------------------
  // ATTACH TO BUSINESS DOCUMENT
  // -----------------------------------

  static async attach({
    groupIds,
    ownerType,
    ownerId,
  }) {
    const ids = [...new Set(groupIds.map(String))];

    if (!ids.length) return [];

    const groups = await MediaGroup.find({
      _id: { $in: ids },
      status: "ready",
    });

    if (groups.length !== ids.length) {
      throw new Error(
        "One or more media groups are missing or not ready"
      );
    }

    for (const group of groups) {
      if (
        group.ownerId &&
        (
          String(group.ownerId) !== String(ownerId) ||
          group.ownerType !== ownerType
        )
      ) {
        throw new Error(
          "Media group is already assigned to another owner"
        );
      }
    }

    await MediaGroup.updateMany(
      {
        _id: { $in: ids },
        status: "ready",
      },
      {
        $set: {
          ownerType,
          ownerId,
        },
      }
    );

    return groups;
  }

  // -----------------------------------
  // SCHEDULE GROUP DELETION
  // -----------------------------------

  static async scheduleDelete(groupId) {
    const group = await MediaGroup.findById(groupId);

    if (!group || group.status === "deleted") {
      return null;
    }

    const publicIds = group.variants.map(
      (variant) => variant.publicId
    );

    group.status = "deleting";
    await group.save();

    if (!publicIds.length) {
      group.status = "deleted";
      await group.save();

      return null;
    }

    // Idempotent cleanup scheduling
    const existing = await MediaCleanup.findOne({
      mediaGroupId: group._id,
      status: { $in: ["pending", "processing"] },
    });

    if (existing) return existing;

    return MediaCleanup.create({
      mediaGroupId: group._id,
      publicIds,
      status: "pending",
    });
  }

  // -----------------------------------
  // DELETE MANY GROUPS
  // -----------------------------------

  static async scheduleDeleteMany(groupIds = []) {
    const ids = [...new Set(groupIds.map(String))];

    const results = await Promise.allSettled(
      ids.map((id) => this.scheduleDelete(id))
    );

    return {
      scheduled: results.filter(
        (result) => result.status === "fulfilled"
      ).length,

      failed: results
        .filter((result) => result.status === "rejected")
        .map((result) => result.reason.message),
    };
  }

  // -----------------------------------
  // TEMPORARY FILE CLEANUP
  // -----------------------------------

  static async cleanupTempFile(filePath) {
    if (!filePath) return;

    try {
      await fs.unlink(filePath);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error(
          "Temp file cleanup error:",
          error.message
        );
      }
    }
  }

  static async cleanupTempFiles(files = []) {
    await Promise.allSettled(
      files.map((file) =>
        this.cleanupTempFile(file.path)
      )
    );
  }
}

export default MediaService;



// Important ownership rule: The ownerId represents the actual business document. A media group is not attached to a product until that product has been successfully created. This also makes it possible to support temporary media drafts.
// For production, protect attachment and ownership changes with authorization and an atomic conditional update. For multiple concurrent edits, use optimistic concurrency or a transaction where available.




