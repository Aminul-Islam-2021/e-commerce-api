import sharp from "sharp";
import fs from "fs/promises";

class MediaProcessor {
  static async process(filePath, preset) {
    const metadata = await sharp(filePath, {
      failOn: "error",
      limitInputPixels: 40_000_000,
    }).metadata();

    const allowedFormats = [
      "jpeg",
      "png",
      "webp",
      "avif",
      "tiff",
    ];

    if (!allowedFormats.includes(metadata.format)) {
      throw new Error("Unsupported image format");
    }

    if (!metadata.width || !metadata.height) {
      throw new Error("Invalid image dimensions");
    }

    const variants = [];

    for (const config of preset.variants) {
      let pipeline = sharp(filePath, {
        failOn: "error",
        limitInputPixels: 40_000_000,
      })
        .rotate()
        .resize({
          width: config.width,
          height: config.height,
          fit: config.fit || "inside",
          withoutEnlargement: true,
        });

      const quality = preset.quality || 85;

      if (preset.format === "avif") {
        pipeline = pipeline.avif({ quality });
      } else if (preset.format === "jpeg") {
        pipeline = pipeline.jpeg({
          quality,
          mozjpeg: true,
        });
      } else if (preset.format === "png") {
        pipeline = pipeline.png({
          compressionLevel: 9,
        });
      } else {
        pipeline = pipeline.webp({
          quality,
          effort: 5,
        });
      }

      const { data, info } = await pipeline.toBuffer({
        resolveWithObject: true,
      });

      variants.push({
        name: config.name,
        buffer: data,
        width: info.width,
        height: info.height,
        format: info.format,
        bytes: info.size,
      });
    }

    return {
      original: {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: (await fs.stat(filePath)).size,
      },

      variants,
    };
  }
}

export default MediaProcessor;