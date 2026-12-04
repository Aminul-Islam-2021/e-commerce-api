// Cleanup service with automatic retries
// This is one of the most important parts of a production media system.
// Imagine:
// A seller replaces a product image.
// MongoDB successfully saves the new image.
// Cloudinary temporarily becomes unavailable.
// The old image cannot be deleted.
// You should not lose track of that old image.
// Instead, record a cleanup task and retry later.
// modules/media/media.cleanup.service.js

import MediaCleanup from "./mediaCleanup.model.js";
import MediaGroup from "./media.model.js";

import MediaStorage from "./media.storage.js";

class MediaCleanupService {
  static getRetryDelay(attempts) {
    // Exponential backoff, capped at 6 hours
    return Math.min(
      60_000 * Math.pow(2, attempts),
      6 * 60 * 60 * 1000
    );
  }

  static async processJob(job) {
    const failures = [];

    for (const publicId of job.publicIds) {
      try {
        await MediaStorage.delete(publicId);
      } catch (error) {
        failures.push({
          publicId,
          message: error.message,
        });
      }
    }

    const failedIds = failures.map(
      (failure) => failure.publicId
    );

    job.attempts += 1;
    job.lastError = failures
      .map((failure) => failure.message)
      .join("; ");

    if (failedIds.length === 0) {
      job.status = "completed";
      job.completedAt = new Date();
      job.publicIds = [];

      await job.save();

      if (job.mediaGroupId) {
        await MediaGroup.updateOne(
          {
            _id: job.mediaGroupId,
            status: "deleting",
          },
          {
            $set: { status: "deleted" },
            $unset: { error: 1 },
          }
        );
      }

      return;
    }

    // Retry only failed assets
    job.publicIds = failedIds;

    if (job.attempts >= job.maxAttempts) {
      job.status = "failed";
      job.lockedAt = null;
      await job.save();

      if (job.mediaGroupId) {
        await MediaGroup.updateOne(
          {
            _id: job.mediaGroupId,
            status: "deleting",
          },
          {
            $set: {
              error: "Cloudinary cleanup requires manual review",
            },
          }
        );
      }

      return;
    }

    job.status = "pending";
    job.lockedAt = null;

    job.nextRunAt = new Date(
      Date.now() +
      this.getRetryDelay(job.attempts)
    );

    await job.save();
  }

  static async runBatch(batchSize = 10) {
    const results = [];

    for (let i = 0; i < batchSize; i++) {
      // Atomic claim prevents two workers from taking the same job
      const job = await MediaCleanup.findOneAndUpdate(
        {
          status: "pending",
          nextRunAt: { $lte: new Date() },
        },
        {
          $set: {
            status: "processing",
            lockedAt: new Date(),
          },
        },
        {
          new: true,
          sort: { nextRunAt: 1 },
        }
      );

      if (!job) break;

      try {
        await this.processJob(job);
        results.push({
          id: job._id,
          success: true,
        });
      } catch (error) {
        console.error("Cleanup worker error:", error);

        // Recover the claimed task
        job.attempts += 1;
        job.lastError = error.message;

        if (job.attempts >= job.maxAttempts) {
          job.status = "failed";
        } else {
          job.status = "pending";
          job.nextRunAt = new Date(
            Date.now() +
            this.getRetryDelay(job.attempts)
          );
        }

        job.lockedAt = null;
        await job.save();

        results.push({
          id: job._id,
          success: false,
          error: error.message,
        });
      }
    }

    return results;
  }
}

export default MediaCleanupService;



// updated functions

import MediaGroup from "./media.model.js";
import MediaService from "./media.service.js";

export const recoverIncompleteMedia = async () => {
  const cutoff = new Date(Date.now() - 30 * 60 * 1000);

  const groups = await MediaGroup.find({
    status: { $in: ["uploading", "failed"] },
    updatedAt: { $lt: cutoff },
  }).select("_id");

  for (const group of groups) {
    try {
      await MediaService.scheduleDelete(group._id);
    } catch (error) {
      console.error(
        "Unable to recover media group:",
        group._id,
        error.message
      );
    }
  }

  return groups.length;
};




// Retrieve media in your frontend
// Your business models now only need to reference media groups.
// For example:

const product = await Product.findById(productId)
  .populate("mediaGroups");


// The frontend can select the appropriate variant:

const getMediaUrl = (media, variantName = "original") => {
  if (!media?.variants?.length) return null;

  const variant = media.variants.find(
    (item) => item.name === variantName
  );

  return variant?.url || media.variants[0].url;
};



// Usage

// Product detail
getMediaUrl(media, "original");

// Product listing card
getMediaUrl(media, "card");

// Small thumbnail
getMediaUrl(media, "thumbnail");

// Homepage desktop banner
getMediaUrl(media, "desktop");

// Homepage mobile banner
getMediaUrl(media, "mobile");



// Final recommendation: your business modules should look like this

// Product
{
  title: "Samsung Display";
  mediaGroups: ["groupId1", "groupId2"]
}

// Banner
{
  title: "Winter Campaign";
  mediaGroup: "groupId3"
}

// Category
{
  name: "Mobile Accessories";
  mediaGroup: "groupId4"
}

// Seller
{
  storeName: "Mobile Gadget Store";
  logo: "groupId5";
  cover: "groupId6"
}

// Promotion
{
  title: "Special Discount";
  mediaGroup: "groupId7"
}


