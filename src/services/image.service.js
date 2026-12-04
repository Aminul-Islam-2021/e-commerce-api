import sharp from "sharp";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

import CloudinaryService from "./cloudinary.service.js";
import { IMAGE_PRESETS } from "./image.presets.js";

class ImageService {
    // ----------------------------------
    // Temporary file cleanup
    // ----------------------------------

    static async cleanupFile(filePath) {
        if (!filePath) return;

        try {
            await fs.unlink(filePath);
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error("Temporary cleanup failed:", error.message);
            }
        }
    }

    static async cleanupFiles(files = []) {
        await Promise.all(files.map(file => this.cleanupFile(file.path)));
    }

    // ----------------------------------
    // Validate image
    // ----------------------------------

    static async validateImage(filePath) {
        const metadata = await sharp(filePath, {
            failOn: "error",
            limitInputPixels: 40_000_000
        }).metadata();

        const allowedFormats = ["jpeg", "png", "webp", "avif", "tiff"];

        if (!allowedFormats.includes(metadata.format)) {
            throw new Error("Unsupported or invalid image format.");
        }

        if (!metadata.width || !metadata.height) {
            throw new Error("Invalid image dimensions.");
        }

        return metadata;
    }

    // ----------------------------------
    // Generate optimized buffer
    // ----------------------------------

    static async processImage(filePath, variant, preset) {
        let pipeline = sharp(filePath, {
            failOn: "error",
            limitInputPixels: 40_000_000
        })
            .rotate()
            .resize({
                width: variant.width,
                height: variant.height,
                fit: variant.fit || "inside",
                withoutEnlargement: true,
                background: { r: 255, g: 255, b: 255, alpha: 1 }
            });

        const quality = preset.quality || 85;

        switch (preset.format) {
            case "jpeg":
                pipeline = pipeline.jpeg({
                    quality,
                    mozjpeg: true
                });
                break;

            case "png":
                pipeline = pipeline.png({
                    compressionLevel: 9
                });
                break;

            case "avif":
                pipeline = pipeline.avif({
                    quality,
                    effort: 4
                });
                break;

            default:
                pipeline = pipeline.webp({
                    quality,
                    effort: 5
                });
        }

        return pipeline.toBuffer({ resolveWithObject: true });
    }

    // ----------------------------------
    // Upload one file with variants
    // ----------------------------------

    static async uploadOne(file, presetName = "product") {
        if (!file?.path) {
            throw new Error("Image file is required.");
        }

        const preset = IMAGE_PRESETS[presetName];

        if (!preset) {
            throw new Error(`Unknown image preset: ${presetName}`);
        }

        const uploadedAssets = [];

        try {
            await this.validateImage(file.path);

            const groupId = crypto.randomUUID();

            for (const variant of preset.variants) {
                const { data, info } = await this.processImage(
                    file.path,
                    variant,
                    preset
                );

                const publicId = `${preset.folder}/${groupId}/${variant.name}`;

                const uploaded = await CloudinaryService.uploadBuffer(data, {
                    public_id: publicId,
                    overwrite: false,
                    format: preset.format,
                    resource_type: "image",
                    tags: ["managed-image", presetName]
                });

                uploadedAssets.push({
                    name: variant.name,
                    public_id: uploaded.public_id,
                    secure_url: uploaded.secure_url,
                    width: info.width,
                    height: info.height,
                    format: uploaded.format,
                    bytes: uploaded.bytes
                });
            }

            const primary = uploadedAssets[0];

            return {
                group_id: groupId,
                preset: presetName,

                public_id: primary.public_id,
                secure_url: primary.secure_url,

                width: primary.width,
                height: primary.height,
                format: primary.format,

                variants: uploadedAssets
            };
        } catch (error) {
            // Roll back partially uploaded variants
            const ids = uploadedAssets.map(asset => asset.public_id);

            const rollback = await CloudinaryService.deleteMultiple(ids);

            if (rollback.failed.length) {
                console.error("Image rollback failures:", rollback.failed);
            }

            throw error;
        } finally {
            await this.cleanupFile(file.path);
        }
    }

    // ----------------------------------
    // Upload multiple files
    // ----------------------------------

    static async uploadMultiple(files = [], presetName = "product") {
        if (!files.length) {
            throw new Error("At least one image is required.");
        }

        const uploadedImages = [];

        try {
            for (const file of files) {
                const image = await this.uploadOne(file, presetName);

                uploadedImages.push(image);
            }

            return uploadedImages;
        } catch (error) {
            // Delete all successfully uploaded images
            await this.deleteMultiple(uploadedImages);

            throw error;
        } finally {
            await this.cleanupFiles(files);
        }
    }

    // ----------------------------------
    // Extract Cloudinary IDs
    // ----------------------------------

    static getPublicIds(images = []) {
        return images.flatMap(image => {
            if (!image) return [];

            // Supports the complete ImageService result
            const variants = image.variants || [];

            if (variants.length) {
                return variants.map(item => item.public_id);
            }

            // Also supports a simple Cloudinary image object
            return image.public_id ? [image.public_id] : [];
        });
    }

    // ----------------------------------
    // Delete one image group
    // ----------------------------------

    static async deleteOne(image) {
        const ids = this.getPublicIds([image]);

        return CloudinaryService.deleteMultiple(ids);
    }

    // ----------------------------------
    // Delete multiple image groups
    // ----------------------------------

    static async deleteMultiple(images = []) {
        const ids = this.getPublicIds(images);

        return CloudinaryService.deleteMultiple(ids);
    }

    // ----------------------------------
    // Replace one image
    // ----------------------------------

    static async replaceOne(newFile, oldImage, presetName = "product") {
        // Upload the replacement first.
        // Never delete the old image before this succeeds.
        const newImage = await this.uploadOne(newFile, presetName);

        try {
            await this.deleteOne(oldImage);
        } catch (error) {
            // Prevent an orphaned new image if old cleanup fails
            await this.deleteOne(newImage);

            throw new Error(`Replacement cleanup failed: ${error.message}`);
        }

        return newImage;
    }

    // ----------------------------------
    // Append new images to existing images
    // ----------------------------------

    static async appendImages(
        newFiles,
        existingImages = [],
        presetName = "product"
    ) {
        const newImages = await this.uploadMultiple(newFiles, presetName);

        return [...existingImages, ...newImages];
    }

    // ----------------------------------
    // Replace entire image collection
    // ----------------------------------

    static async replaceMultiple(
        newFiles,
        oldImages = [],
        presetName = "product"
    ) {
        // Upload everything before deleting existing assets
        const newImages = await this.uploadMultiple(newFiles, presetName);

        const deletion = await this.deleteMultiple(oldImages);

        return {
            images: newImages,
            cleanup: deletion
        };
    }
}

export default ImageService;
